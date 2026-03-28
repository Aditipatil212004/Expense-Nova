# ExpenseAI - PRD (Product Requirements Document)

## Original Problem Statement
Build a production-ready mobile application using React Native (Expo) with a Node.js + Express backend (for Render deployment) and MongoDB Atlas. The app should automatically read bank SMS messages, extract transaction details, and categorize them using rule-based logic.

## User Choices
- Platform: React Native mobile app (with web preview for demonstration)
- Categorization: Rule-based matching only (no AI integration)
- Backend: Keep Node.js backend code for external Render deployment
- Design: Unique modern dark fintech look with pie chart for expense breakdown
- Data: Real-time data, no hardcoded/sample data

## Architecture

### Tech Stack
- **Mobile App**: React Native (Expo SDK 54)
- **Web Preview**: React.js with Recharts for charts
- **Backend**: FastAPI (Python) for Emergent preview / Node.js + Express for production
- **Database**: MongoDB
- **Authentication**: JWT tokens

### Core Features Implemented
1. ✅ User Authentication (Signup/Login with JWT)
2. ✅ Dashboard with Net Balance, Credited, Debited totals
3. ✅ Pie Chart for expense category breakdown
4. ✅ Monthly spending bar chart
5. ✅ Add Transaction (Income/Expense with categories)
6. ✅ Budget Tracking with progress bars
7. ✅ Insights page with smart tips
8. ✅ Transactions list with filters
9. ✅ Real-time polling (5-second intervals)
10. ✅ Rule-based SMS categorization (backend)

## User Personas
1. **Budget-conscious Individual**: Tracks daily expenses, sets category budgets
2. **Freelancer/Self-employed**: Monitors income vs expenses, needs insights
3. **Young Professional**: Wants modern UI, quick entry, mobile-first

## Core Requirements (Static)
- Dark theme fintech UI
- Mobile-first responsive design
- JWT authentication
- Real-time data updates
- Category-based expense tracking
- Budget limits per category

## What's Been Implemented (March 2026)

### Web Preview (Emergent Platform)
- `/app/frontend/src/pages/` - All page components
- `/app/backend/server.py` - FastAPI backend with all endpoints
- Full authentication flow
- Dashboard with charts
- Add transaction flow
- Budget management
- Insights with tips

### React Native Mobile App
- `/app/expense-ai-main/frontend/` - Complete Expo app
- All screens with modern dark UI
- Navigation setup
- API services configured
- EAS build configuration ready

## API Endpoints
- POST /api/auth/signup - Create account
- POST /api/auth/login - Login
- GET /api/expenses - Get all transactions
- POST /api/expenses - Add transaction
- POST /api/expenses/notifications/ingest - Process SMS notification
- GET /api/expenses/notifications/summary - Get totals
- GET /api/budgets - Get budgets
- POST /api/budgets - Create budget
- DELETE /api/budgets/:id - Delete budget

## Prioritized Backlog

### P0 (Critical - Done)
- ✅ Auth system
- ✅ Dashboard
- ✅ Add transaction
- ✅ View transactions
- ✅ Budget tracking
- ✅ Insights

### P1 (Important)
- [ ] SMS reading integration (Android native)
- [ ] Push notifications for budget alerts
- [ ] Offline support with local storage sync
- [ ] Monthly reports PDF export

### P2 (Nice to Have)
- [ ] Multiple currency support
- [ ] Bill reminders
- [ ] Receipt scanning
- [ ] Family budget sharing
- [ ] Dark/Light theme toggle

## Next Tasks
1. Configure Render deployment for Node.js backend
2. Set up MongoDB Atlas connection
3. Build APK using EAS (`eas build -p android`)
4. Implement Android SMS permission and reading
5. Add push notifications for alerts

## Test Credentials
- Email: test_user_180258@example.com
- Password: TestPass123!
