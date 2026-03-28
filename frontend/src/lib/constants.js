// Theme constants
export const COLORS = {
  background: '#050505',
  backgroundLight: '#0a0a0f',
  card: '#111117',
  cardLight: '#18181f',
  white: '#ffffff',
  textPrimary: '#ffffff',
  textSecondary: '#9ca3af',
  textMuted: '#6b7280',
  credit: '#00E599',
  debit: '#FF3B30',
  warning: '#F59E0B',
  accent: '#3B82F6',
  purple: '#8B5CF6',
  border: '#222230',
  borderLight: '#333344',
};

export const CATEGORY_COLORS = {
  Food: '#FF6B6B',
  Travel: '#4ECDC4',
  Shopping: '#9B59B6',
  Bills: '#3498DB',
  Entertainment: '#F39C12',
  Income: '#00E599',
  Others: '#95A5A6',
};

export const CATEGORY_ICONS = {
  Food: 'utensils',
  Travel: 'car',
  Shopping: 'shopping-bag',
  Bills: 'receipt',
  Entertainment: 'gamepad-2',
  Income: 'wallet',
  Others: 'circle',
};

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount).replace('₹', '₹');
};

export const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
};
