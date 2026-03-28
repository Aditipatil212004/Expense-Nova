from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timezone
from bson import ObjectId
import os
import bcrypt
import jwt
from pymongo import MongoClient

app = FastAPI(title="ExpenseAI API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "expense_ai")
client = MongoClient(MONGO_URL)
db = client[DB_NAME]

JWT_SECRET = os.environ.get("JWT_SECRET", "expense_ai_secret_key_2024")

# Category keywords for rule-based classification
CATEGORY_KEYWORDS = {
    "Food": ["swiggy", "zomato", "restaurant", "cafe", "food", "dining", "pizza", "dominos", "mcdonalds", "kfc"],
    "Travel": ["uber", "ola", "irctc", "metro", "flight", "hotel", "petrol", "fuel", "travel", "rapido"],
    "Shopping": ["amazon", "flipkart", "myntra", "shopping", "store", "mart", "ajio", "meesho"],
    "Bills": ["electricity", "water", "broadband", "recharge", "bill", "emi", "insurance", "jio", "airtel"],
    "Entertainment": ["netflix", "spotify", "movie", "bookmyshow", "gaming", "entertainment", "hotstar", "prime"],
}

CREDIT_KEYWORDS = ["credited", "deposit", "received", "refund", "salary", "cashback", "cr"]
DEBIT_KEYWORDS = ["debited", "spent", "paid", "purchase", "withdrawn", "sent", "dr"]


# Models
class UserCreate(BaseModel):
    email: str
    password: str
    name: Optional[str] = None


class UserLogin(BaseModel):
    email: str
    password: str


class ExpenseCreate(BaseModel):
    amount: float
    category: str = "Others"
    merchant: Optional[str] = "Manual"
    type: str = "debit"


class NotificationIngest(BaseModel):
    message: str


class BudgetCreate(BaseModel):
    category: str
    limit: float


class ExpenseResponse(BaseModel):
    id: str = Field(alias="_id")
    amount: float
    category: str
    merchant: str
    type: str
    userId: str
    createdAt: str
    
    class Config:
        populate_by_name = True


# Helper functions
def serialize_doc(doc):
    if doc is None:
        return None
    doc["_id"] = str(doc["_id"])
    if "createdAt" in doc and isinstance(doc["createdAt"], datetime):
        doc["createdAt"] = doc["createdAt"].isoformat()
    if "updatedAt" in doc and isinstance(doc["updatedAt"], datetime):
        doc["updatedAt"] = doc["updatedAt"].isoformat()
    return doc


def get_current_user(request: Request):
    auth_header = request.headers.get("Authorization")
    if not auth_header:
        raise HTTPException(status_code=401, detail="No authorization header")
    
    token = auth_header.replace("Bearer ", "") if auth_header.startswith("Bearer ") else auth_header
    
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def detect_type(message: str) -> str:
    normalized = message.lower()
    if any(word in normalized for word in CREDIT_KEYWORDS):
        return "credit"
    if any(word in normalized for word in DEBIT_KEYWORDS):
        return "debit"
    return "debit"


def extract_amount(message: str) -> Optional[float]:
    import re
    match = re.search(r"(?:rs\.?|inr|₹)\s?([\d,]+(?:\.\d{1,2})?)", message, re.IGNORECASE)
    if not match:
        return None
    try:
        return float(match.group(1).replace(",", ""))
    except:
        return None


def detect_category(message: str, tx_type: str) -> str:
    if tx_type == "credit":
        return "Income"
    normalized = message.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(word in normalized for word in keywords):
            return category
    return "Others"


def extract_merchant(message: str) -> str:
    import re
    match = re.search(r"(?:at|to)\s+([a-zA-Z0-9&.\-\s]{2,40})", message, re.IGNORECASE)
    if match:
        return match.group(1).strip().split("\n")[0][:30]
    return "Unknown"


# Routes
@app.get("/api/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}


# Auth Routes
@app.post("/api/auth/signup")
def signup(user: UserCreate):
    existing = db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    hashed = bcrypt.hashpw(user.password.encode(), bcrypt.gensalt())
    user_doc = {
        "email": user.email,
        "password": hashed.decode(),
        "name": user.name,
        "createdAt": datetime.now(timezone.utc),
    }
    result = db.users.insert_one(user_doc)
    
    token = jwt.encode(
        {"id": str(result.inserted_id), "email": user.email},
        JWT_SECRET,
        algorithm="HS256"
    )
    
    return {"token": token, "user": {"id": str(result.inserted_id), "email": user.email}}


@app.post("/api/auth/login")
def login(user: UserLogin):
    db_user = db.users.find_one({"email": user.email})
    if not db_user:
        raise HTTPException(status_code=400, detail="User not found")
    
    if not bcrypt.checkpw(user.password.encode(), db_user["password"].encode()):
        raise HTTPException(status_code=400, detail="Wrong password")
    
    token = jwt.encode(
        {"id": str(db_user["_id"]), "email": db_user["email"]},
        JWT_SECRET,
        algorithm="HS256"
    )
    
    return {"token": token, "user": {"id": str(db_user["_id"]), "email": db_user["email"]}}


# Expense Routes
@app.get("/api/expenses")
def get_expenses(request: Request):
    user = get_current_user(request)
    expenses = list(db.expenses.find({"userId": user["id"]}).sort("createdAt", -1))
    return [serialize_doc(e) for e in expenses]


@app.post("/api/expenses")
def add_expense(expense: ExpenseCreate, request: Request):
    user = get_current_user(request)
    
    expense_doc = {
        "amount": expense.amount,
        "category": expense.category,
        "merchant": expense.merchant or "Manual",
        "type": expense.type,
        "userId": user["id"],
        "source": "manual",
        "createdAt": datetime.now(timezone.utc),
    }
    result = db.expenses.insert_one(expense_doc)
    expense_doc["_id"] = str(result.inserted_id)
    expense_doc["createdAt"] = expense_doc["createdAt"].isoformat()
    
    return expense_doc


@app.post("/api/expenses/notifications/ingest")
def ingest_notification(data: NotificationIngest, request: Request):
    user = get_current_user(request)
    message = data.message
    
    amount = extract_amount(message)
    if not amount:
        raise HTTPException(status_code=400, detail="Unable to detect amount from notification")
    
    tx_type = detect_type(message)
    category = detect_category(message, tx_type)
    merchant = extract_merchant(message)
    
    expense_doc = {
        "amount": amount,
        "category": category,
        "merchant": merchant,
        "type": tx_type,
        "userId": user["id"],
        "source": "notification",
        "sourceText": message,
        "createdAt": datetime.now(timezone.utc),
    }
    result = db.expenses.insert_one(expense_doc)
    expense_doc["_id"] = str(result.inserted_id)
    expense_doc["createdAt"] = expense_doc["createdAt"].isoformat()
    
    return {"message": "Notification processed", "transaction": expense_doc}


@app.get("/api/expenses/notifications/summary")
def get_summary(request: Request):
    user = get_current_user(request)
    expenses = list(db.expenses.find({"userId": user["id"]}))
    
    total_credited = sum(e["amount"] for e in expenses if e.get("type") == "credit")
    total_debited = sum(e["amount"] for e in expenses if e.get("type") != "credit")
    
    spending_by_category = {}
    for e in expenses:
        if e.get("type") != "credit":
            cat = e.get("category", "Others")
            spending_by_category[cat] = spending_by_category.get(cat, 0) + e["amount"]
    
    return {
        "totalCredited": total_credited,
        "totalDebited": total_debited,
        "spendingByCategory": spending_by_category,
        "transactionCount": len(expenses),
    }


# Budget Routes
@app.get("/api/budgets")
def get_budgets(request: Request):
    user = get_current_user(request)
    budgets = list(db.budgets.find({"userId": user["id"]}))
    return [serialize_doc(b) for b in budgets]


@app.post("/api/budgets")
def add_budget(budget: BudgetCreate, request: Request):
    user = get_current_user(request)
    
    budget_doc = {
        "category": budget.category,
        "limit": budget.limit,
        "userId": user["id"],
        "createdAt": datetime.now(timezone.utc),
    }
    result = db.budgets.insert_one(budget_doc)
    budget_doc["_id"] = str(result.inserted_id)
    budget_doc["createdAt"] = budget_doc["createdAt"].isoformat()
    
    return budget_doc


@app.delete("/api/budgets/{budget_id}")
def delete_budget(budget_id: str, request: Request):
    user = get_current_user(request)
    
    try:
        result = db.budgets.delete_one({"_id": ObjectId(budget_id), "userId": user["id"]})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Budget not found")
        return {"message": "Budget deleted"}
    except:
        raise HTTPException(status_code=400, detail="Invalid budget ID")
