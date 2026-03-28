#!/usr/bin/env python3
"""
Backend API Testing for AI Expense Tracker
Tests all authentication, expense, and budget endpoints
"""

import requests
import sys
import json
from datetime import datetime

class ExpenseTrackerAPITester:
    def __init__(self, base_url="https://expense-ai-43.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_required=True):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}")
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Request error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "api/health",
            200,
            auth_required=False
        )
        return success

    def test_signup(self):
        """Test user signup"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "email": f"test_user_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {timestamp}"
        }
        
        success, response = self.run_test(
            "User Signup",
            "POST",
            "api/auth/signup",
            200,
            data=test_user,
            auth_required=False
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response.get('user', {}).get('id')
            # Save test credentials
            with open('/app/memory/test_credentials.md', 'w') as f:
                f.write(f"# Test Credentials\n")
                f.write(f"Test User Email: {test_user['email']}\n")
                f.write(f"Test User Password: {test_user['password']}\n")
                f.write(f"User ID: {self.user_id}\n")
                f.write(f"Token: {self.token}\n")
            return True
        return False

    def test_login(self):
        """Test user login with existing credentials"""
        # Read credentials from file
        try:
            with open('/app/memory/test_credentials.md', 'r') as f:
                content = f.read()
                email_line = [line for line in content.split('\n') if 'Test User Email:' in line]
                password_line = [line for line in content.split('\n') if 'Test User Password:' in line]
                
                if email_line and password_line:
                    email = email_line[0].split(': ')[1]
                    password = password_line[0].split(': ')[1]
                    
                    login_data = {"email": email, "password": password}
                    success, response = self.run_test(
                        "User Login",
                        "POST",
                        "api/auth/login",
                        200,
                        data=login_data,
                        auth_required=False
                    )
                    
                    if success and 'token' in response:
                        self.token = response['token']
                        self.user_id = response.get('user', {}).get('id')
                        return True
        except:
            pass
        
        self.log_test("User Login", False, "No valid credentials found")
        return False

    def test_get_expenses(self):
        """Test getting user expenses"""
        success, response = self.run_test(
            "Get Expenses",
            "GET",
            "api/expenses",
            200
        )
        return success

    def test_add_expense(self):
        """Test adding an expense"""
        expense_data = {
            "amount": 250.50,
            "category": "Food",
            "merchant": "Test Restaurant",
            "type": "debit"
        }
        
        success, response = self.run_test(
            "Add Expense",
            "POST",
            "api/expenses",
            200,
            data=expense_data
        )
        return success, response

    def test_add_income(self):
        """Test adding income"""
        income_data = {
            "amount": 5000.00,
            "category": "Income",
            "merchant": "Test Salary",
            "type": "credit"
        }
        
        success, response = self.run_test(
            "Add Income",
            "POST",
            "api/expenses",
            200,
            data=income_data
        )
        return success, response

    def test_get_summary(self):
        """Test getting expense summary"""
        success, response = self.run_test(
            "Get Summary",
            "GET",
            "api/expenses/notifications/summary",
            200
        )
        
        if success:
            # Verify summary structure
            required_fields = ['totalCredited', 'totalDebited', 'spendingByCategory', 'transactionCount']
            for field in required_fields:
                if field not in response:
                    self.log_test("Summary Structure", False, f"Missing field: {field}")
                    return False
            self.log_test("Summary Structure", True)
        
        return success

    def test_notification_ingest(self):
        """Test SMS notification processing"""
        test_message = "Rs. 150.00 debited from your account at Swiggy on 15-Jan-2024"
        
        success, response = self.run_test(
            "Notification Ingest",
            "POST",
            "api/expenses/notifications/ingest",
            200,
            data={"message": test_message}
        )
        return success

    def test_get_budgets(self):
        """Test getting user budgets"""
        success, response = self.run_test(
            "Get Budgets",
            "GET",
            "api/budgets",
            200
        )
        return success

    def test_add_budget(self):
        """Test adding a budget"""
        budget_data = {
            "category": "Food",
            "limit": 2000.00
        }
        
        success, response = self.run_test(
            "Add Budget",
            "POST",
            "api/budgets",
            200,
            data=budget_data
        )
        return success, response

    def test_delete_budget(self, budget_id):
        """Test deleting a budget"""
        if not budget_id:
            self.log_test("Delete Budget", False, "No budget ID provided")
            return False
            
        success, response = self.run_test(
            "Delete Budget",
            "DELETE",
            f"api/budgets/{budget_id}",
            200
        )
        return success

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting AI Expense Tracker Backend Tests")
        print("=" * 50)
        
        # Health check
        if not self.test_health_check():
            print("❌ Health check failed - stopping tests")
            return False

        # Authentication tests
        if not self.test_signup():
            print("❌ Signup failed - stopping tests")
            return False

        if not self.test_login():
            print("❌ Login failed - stopping tests")
            return False

        # Expense tests
        self.test_get_expenses()
        
        expense_success, expense_response = self.test_add_expense()
        income_success, income_response = self.test_add_income()
        
        self.test_get_summary()
        self.test_notification_ingest()

        # Budget tests
        self.test_get_budgets()
        budget_success, budget_response = self.test_add_budget()
        
        # Test budget deletion if budget was created
        if budget_success and '_id' in budget_response:
            self.test_delete_budget(budget_response['_id'])

        # Print results
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed")
            return False

def main():
    """Main test execution"""
    tester = ExpenseTrackerAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            "timestamp": datetime.now().isoformat(),
            "total_tests": tester.tests_run,
            "passed_tests": tester.tests_passed,
            "success_rate": (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0,
            "results": tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())