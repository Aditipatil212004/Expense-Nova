import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

// API base URL - Update this to your backend URL
// For local development: http://localhost:5000/api
// For production (Render): https://your-app.onrender.com/api
const API_BASE_URL = "https://expense-ai-1.onrender.com/api";

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 second timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
API.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      // Silent fail
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Handle 401 unauthorized - clear token and redirect to login
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem("token");
    }
    return Promise.reject(error);
  }
);

export default API;

// Export individual API methods for convenience
export const authAPI = {
  login: (data) => API.post("/auth/login", data),
  signup: (data) => API.post("/auth/signup", data),
};

export const expenseAPI = {
  getAll: () => API.get("/expenses"),
  add: (data) => API.post("/expenses", data),
  getSummary: () => API.get("/expenses/notifications/summary"),
  ingestNotification: (message) => API.post("/expenses/notifications/ingest", { message }),
};

export const budgetAPI = {
  getAll: () => API.get("/budgets"),
  add: (data) => API.post("/budgets", data),
  delete: (id) => API.delete(`/budgets/${id}`),
};
