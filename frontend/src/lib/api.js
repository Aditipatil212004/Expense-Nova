import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || '';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/api/auth/login', data),
  signup: (data) => api.post('/api/auth/signup', data),
};

export const expenseAPI = {
  getAll: () => api.get('/api/expenses'),
  add: (data) => api.post('/api/expenses', data),
  getSummary: () => api.get('/api/expenses/notifications/summary'),
  ingestNotification: (message) => api.post('/api/expenses/notifications/ingest', { message }),
};

export const budgetAPI = {
  getAll: () => api.get('/api/budgets'),
  add: (data) => api.post('/api/budgets', data),
  delete: (id) => api.delete(`/api/budgets/${id}`),
};

export default api;
