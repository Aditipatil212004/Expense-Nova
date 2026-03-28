import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LogOut, PlusCircle, Wallet, BarChart3, List, Bell,
  ArrowUpCircle, ArrowDownCircle, TrendingUp, TrendingDown
} from 'lucide-react';
import { toast } from 'sonner';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { expenseAPI } from '../lib/api';
import { CATEGORY_COLORS, getGreeting, formatCurrency } from '../lib/constants';

const POLLING_INTERVAL = 5000;

export default function Dashboard({ onLogout }) {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ totalCredited: 0, totalDebited: 0 });
  const [notification, setNotification] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const latestIdRef = React.useRef(null);

  const fetchData = useCallback(async (checkNew = false) => {
    try {
      const [expRes, sumRes] = await Promise.all([
        expenseAPI.getAll(),
        expenseAPI.getSummary(),
      ]);
      
      const fetched = expRes.data || [];
      
      if (checkNew && fetched.length > 0) {
        const newest = fetched[0];
        if (latestIdRef.current && newest._id !== latestIdRef.current) {
          const typeText = newest.type === 'credit' ? 'Received' : 'Spent';
          setNotification(`${typeText} ${formatCurrency(newest.amount)} - ${newest.category}`);
          toast.success(`New ${newest.type}: ${formatCurrency(newest.amount)}`);
          setTimeout(() => setNotification(''), 3000);
        }
        latestIdRef.current = newest._id;
      } else if (fetched.length > 0) {
        latestIdRef.current = fetched[0]._id;
      }

      setExpenses(fetched);
      setSummary(sumRes.data || { totalCredited: 0, totalDebited: 0 });
    } catch (err) {
      // Silent fail
    }
  }, []);

  useEffect(() => {
    fetchData(false);
    const interval = setInterval(() => fetchData(true), POLLING_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData(false);
    setRefreshing(false);
  };

  const totalBalance = summary.totalCredited - summary.totalDebited;

  // Pie chart data
  const pieData = useMemo(() => {
    const categoryMap = {};
    expenses.filter(e => e.type !== 'credit').forEach(e => {
      categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
    });
    return Object.entries(categoryMap).map(([name, value]) => ({
      name,
      value,
      color: CATEGORY_COLORS[name] || CATEGORY_COLORS.Others,
    }));
  }, [expenses]);

  // Bar chart data
  const barData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const data = [];
    
    for (let i = 5; i >= 0; i--) {
      const monthIdx = (currentMonth - i + 12) % 12;
      const monthExpenses = expenses.filter(e => {
        const date = new Date(e.createdAt);
        return date.getMonth() === monthIdx && e.type !== 'credit';
      });
      data.push({
        name: months[monthIdx],
        amount: monthExpenses.reduce((sum, e) => sum + e.amount, 0),
      });
    }
    return data;
  }, [expenses]);

  return (
    <div className="mobile-wrapper pb-24 overflow-y-auto">
      {/* Notification Banner */}
      {notification && (
        <div className="absolute top-4 left-4 right-4 z-50 notification-banner">
          <div className="bg-card border border-[hsl(var(--primary))]/40 rounded-xl px-4 py-3 flex items-center gap-3">
            <Bell className="w-5 h-5 text-[hsl(var(--primary))]" />
            <span className="text-white text-sm font-medium">{notification}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-14 pb-4">
        <div>
          <p className="text-muted-foreground text-xs uppercase tracking-wider">Good {getGreeting()}</p>
          <h1 className="text-2xl font-bold text-white font-[Outfit] mt-1">Welcome back</h1>
        </div>
        <button 
          onClick={onLogout}
          className="w-11 h-11 rounded-full bg-card flex items-center justify-center hover:bg-muted transition-colors"
          data-testid="logout-btn"
        >
          <LogOut className="w-5 h-5 text-[hsl(var(--destructive))]" />
        </button>
      </div>

      {/* Balance Card */}
      <div className="mx-5 p-6 rounded-3xl bg-card border border-border">
        <p className="text-muted-foreground text-xs uppercase tracking-[0.15em] mb-2">NET BALANCE</p>
        <h2 className={`text-4xl font-bold font-[Outfit] tracking-tight balance-amount ${totalBalance >= 0 ? 'text-[hsl(var(--primary))]' : 'text-[hsl(var(--destructive))]'}`}>
          {formatCurrency(Math.abs(totalBalance))}
        </h2>

        <div className="flex items-center mt-6 gap-6">
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 rounded bg-[hsl(var(--primary))]" />
            <div>
              <p className="text-muted-foreground text-[10px] uppercase tracking-wider">CREDITED</p>
              <p className="text-[hsl(var(--primary))] font-bold text-lg">+{formatCurrency(summary.totalCredited)}</p>
            </div>
          </div>
          <div className="w-px h-10 bg-border" />
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 rounded bg-[hsl(var(--destructive))]" />
            <div>
              <p className="text-muted-foreground text-[10px] uppercase tracking-wider">DEBITED</p>
              <p className="text-[hsl(var(--destructive))] font-bold text-lg">-{formatCurrency(summary.totalDebited)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex justify-between px-5 mt-6">
        {[
          { icon: PlusCircle, label: 'Add', color: 'hsl(var(--primary))', path: '/add' },
          { icon: Wallet, label: 'Budget', color: 'hsl(var(--accent))', path: '/budget' },
          { icon: BarChart3, label: 'Insights', color: 'hsl(var(--warning))', path: '/insights' },
          { icon: List, label: 'All', color: '#8B5CF6', path: '/transactions' },
        ].map((action) => (
          <button
            key={action.label}
            onClick={() => navigate(action.path)}
            className="flex flex-col items-center gap-2"
            data-testid={`action-${action.label.toLowerCase()}`}
          >
            <div 
              className="w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: `${action.color}20` }}
            >
              <action.icon className="w-6 h-6" style={{ color: action.color }} />
            </div>
            <span className="text-muted-foreground text-xs font-medium">{action.label}</span>
          </button>
        ))}
      </div>

      {/* Expense Breakdown */}
      {pieData.length > 0 && (
        <div className="mx-5 mt-8">
          <h3 className="text-white font-bold text-lg mb-4 font-[Outfit]">Expense Breakdown</h3>
          <div className="bg-card border border-border rounded-2xl p-4">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-popover border border-border rounded-lg px-3 py-2">
                          <p className="text-white text-sm font-medium">{payload[0].name}</p>
                          <p className="text-muted-foreground text-xs">{formatCurrency(payload[0].value)}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 justify-center mt-2">
              {pieData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-muted-foreground text-xs">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Monthly Trend */}
      {barData.some(d => d.amount > 0) && (
        <div className="mx-5 mt-8">
          <h3 className="text-white font-bold text-lg mb-4 font-[Outfit]">Monthly Spending</h3>
          <div className="bg-card border border-border rounded-2xl p-4">
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={barData}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} />
                <YAxis hide />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-popover border border-border rounded-lg px-3 py-2">
                          <p className="text-white text-sm">{formatCurrency(payload[0].value)}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="mx-5 mt-8 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-bold text-lg font-[Outfit]">Recent Transactions</h3>
          <button 
            onClick={() => navigate('/transactions')}
            className="text-[hsl(var(--primary))] text-sm font-semibold hover:underline"
          >
            See All
          </button>
        </div>

        {expenses.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <List className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground font-medium">No transactions yet</p>
            <p className="text-muted-foreground text-sm mt-1">Add your first expense or income</p>
          </div>
        ) : (
          <div className="space-y-3">
            {expenses.slice(0, 5).map((item) => {
              const isCredit = item.type === 'credit';
              const color = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Others;
              
              return (
                <div key={item._id} className="flex items-center gap-4 py-3 border-b border-border last:border-0">
                  <div 
                    className="w-11 h-11 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${color}20` }}
                  >
                    {isCredit ? (
                      <ArrowDownCircle className="w-5 h-5" style={{ color }} />
                    ) : (
                      <ArrowUpCircle className="w-5 h-5" style={{ color }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">{item.category}</p>
                    <p className="text-muted-foreground text-xs truncate">{item.merchant || 'Manual entry'}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${isCredit ? 'text-[hsl(var(--primary))]' : 'text-[hsl(var(--destructive))]'}`}>
                      {isCredit ? '+' : '-'}{formatCurrency(item.amount)}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
