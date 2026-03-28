# ExpenseAI - Smart Finance Tracker

A modern React Native (Expo) mobile app that automatically tracks expenses from SMS messages with AI-powered categorization.

![ExpenseAI](https://img.shields.io/badge/React%20Native-Expo-blue) ![Node.js](https://img.shields.io/badge/Backend-Node.js-green) ![MongoDB](https://img.shields.io/badge/Database-MongoDB-brightgreen)

## Features

- **Real-time SMS Parsing** (Android) - Automatically reads bank SMS and extracts transactions
- **Smart Categorization** - Rule-based categorization into Food, Travel, Shopping, Bills, Entertainment
- **Beautiful Dark UI** - Modern fintech design with gradients and animations
- **Dashboard** - Net balance, credited/debited totals, pie chart breakdown
- **Monthly Trends** - Bar chart showing spending patterns
- **Budget Tracking** - Set budgets per category with progress indicators
- **Insights** - Smart tips and spending analysis
- **Real-time Sync** - Polling updates every 5 seconds
- **JWT Authentication** - Secure user accounts

## Tech Stack

### Frontend
- React Native (Expo SDK 54)
- React Navigation 7
- react-native-chart-kit
- expo-linear-gradient
- AsyncStorage

### Backend
- Node.js + Express.js
- MongoDB Atlas + Mongoose
- JWT Authentication
- bcryptjs

## Project Structure

```
expense-ai/
├── frontend/                 # React Native Expo app
│   ├── App.js               # Main entry point
│   ├── screens/             # All screen components
│   │   ├── DashboardScreen.js
│   │   ├── AddExpenseScreen.js
│   │   ├── BudgetScreen.js
│   │   ├── InsightsScreen.js
│   │   ├── TransactionsScreen.js
│   │   ├── LoginScreen.js
│   │   └── SignupScreen.js
│   ├── navigation/          # Navigation setup
│   ├── components/          # Reusable components
│   ├── services/            # API services
│   └── constants/           # Theme & colors
│
└── backend/                  # Node.js Express API
    ├── server.js            # Entry point
    ├── config/              # Database config
    ├── controllers/         # Route handlers
    ├── models/              # Mongoose schemas
    ├── routes/              # API routes
    └── middleware/          # Auth middleware
```

## Setup Instructions

### Prerequisites
- Node.js 18+
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- MongoDB Atlas account (or local MongoDB)

### Backend Setup

1. Navigate to backend folder:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
MONGO_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/expense-ai?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-key
PORT=5000
```

4. Start the server:
```bash
npm start
# or for development
npx nodemon server.js
```

### Frontend Setup

1. Navigate to frontend folder:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
# or
yarn install
```

3. Update API URL in `services/api.js`:
```javascript
const API_BASE_URL = "http://localhost:5000/api"; // Local
// or
const API_BASE_URL = "https://your-app.onrender.com/api"; // Production
```

4. Start Expo:
```bash
npx expo start
```

5. Scan QR code with Expo Go app (Android/iOS)

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login

### Expenses
- `GET /api/expenses` - Get all transactions
- `POST /api/expenses` - Add manual transaction
- `POST /api/expenses/notifications/ingest` - Process SMS notification
- `GET /api/expenses/notifications/summary` - Get totals

### Budgets
- `GET /api/budgets` - Get all budgets
- `POST /api/budgets` - Create budget
- `DELETE /api/budgets/:id` - Delete budget

## SMS Integration (Android Only)

For automatic SMS reading, you need to:

1. Add SMS permissions in `app.json`:
```json
"android": {
  "permissions": ["READ_SMS", "RECEIVE_SMS"]
}
```

2. Install expo-sms or react-native-get-sms-android

3. Create a background service to listen for incoming SMS

4. Parse SMS and call the ingest endpoint:
```javascript
await API.post("/expenses/notifications/ingest", { 
  message: "Rs.500 debited from A/C XX1234 to AMAZON on 28-03-25" 
});
```

## Building for Play Store

### Using EAS Build

1. Install EAS CLI:
```bash
npm install -g eas-cli
```

2. Login to Expo:
```bash
eas login
```

3. Configure build:
```bash
eas build:configure
```

4. Build APK (for testing):
```bash
eas build -p android --profile preview
```

5. Build AAB (for Play Store):
```bash
eas build -p android --profile production
```

### Manual Build (without EAS)

1. Eject from Expo:
```bash
npx expo prebuild
```

2. Build with Android Studio or Gradle

## Deployment

### Backend (Render)

1. Push code to GitHub
2. Create new Web Service on Render
3. Connect repository
4. Set environment variables
5. Deploy

### Database (MongoDB Atlas)

1. Create free cluster
2. Add IP whitelist (0.0.0.0/0 for Render)
3. Create database user
4. Get connection string

## Screenshots

| Login | Dashboard | Add Transaction |
|-------|-----------|-----------------|
| Dark theme login with gradient button | Balance card, pie chart, recent transactions | Category selection with toggle for income/expense |

| Budget | Insights | Transactions |
|--------|----------|--------------|
| Category budgets with progress bars | Spending breakdown and tips | Grouped by date with filters |

## Color Palette

- Background: `#050505` (Deep black)
- Card: `#111117` (Dark gray)
- Credit/Income: `#00E599` (Signal green)
- Debit/Expense: `#FF3B30` (Red)
- Accent: `#3B82F6` (Blue)
- Warning: `#F59E0B` (Orange)

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open Pull Request

## License

MIT License - feel free to use for personal or commercial projects.

---

Built with ❤️ using React Native & Node.js
