import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, TrendingUp, TrendingDown, Calculator, Receipt, Lightbulb, AlertCircle, Info } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { expenseAPI } from '../lib/api';
import { CATEGORY_COLORS, formatCurrency } from '../lib/constants';

export default function Insights() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await expenseAPI.getAll();
        setExpenses(res.data || []);
      } catch (err) {
        // Silent fail
      }
    };
    fetchData();
  }, []);

  const categoryData = useMemo(() => {
    const map = {};
    expenses.filter(e => e.type !== 'credit').forEach(e => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value, color: CATEGORY_COLORS[name] || CATEGORY_COLORS.Others }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const monthlyData = useMemo(() => {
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

  const insights = useMemo(() => {
    const debits = expenses.filter(e => e.type !== 'credit');
    const credits = expenses.filter(e => e.type === 'credit');
    
    const totalSpent = debits.reduce((sum, e) => sum + e.amount, 0);
    const totalIncome = credits.reduce((sum, e) => sum + e.amount, 0);
    const avgTransaction = debits.length > 0 ? totalSpent / debits.length : 0;
    const topCategory = categoryData.length > 0 ? categoryData[0] : null;
    const topCategoryPercent = topCategory && totalSpent > 0 ? Math.round((topCategory.value / totalSpent) * 100) : 0;

    return { totalSpent, totalIncome, avgTransaction, topCategory, topCategoryPercent, transactionCount: debits.length };
  }, [expenses, categoryData]);

  return (
    <div className="mobile-wrapper overflow-y-auto pb-12">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-14 pb-4">
        <button 
          onClick={() => navigate('/')}
          className="w-10 h-10 rounded-full bg-card flex items-center justify-center"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>
        <h1 className="text-lg font-bold text-white font-[Outfit]">Insights</h1>
        <div className="w-10" />
      </div>

      <div className="px-5">
        {expenses.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Receipt className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-white font-medium">No Data Yet</p>
            <p className="text-muted-foreground text-sm mt-1">Add transactions to see insights</p>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-card border border-border rounded-2xl p-4">
                <TrendingUp className="w-6 h-6 text-[hsl(var(--primary))] mb-2" />
                <p className="text-muted-foreground text-xs">Total Income</p>
                <p className="text-[hsl(var(--primary))] font-bold text-lg mt-1">{formatCurrency(insights.totalIncome)}</p>
              </div>
              <div className="bg-card border border-border rounded-2xl p-4">
                <TrendingDown className="w-6 h-6 text-[hsl(var(--destructive))] mb-2" />
                <p className="text-muted-foreground text-xs">Total Spent</p>
                <p className="text-[hsl(var(--destructive))] font-bold text-lg mt-1">{formatCurrency(insights.totalSpent)}</p>
              </div>
              <div className="bg-card border border-border rounded-2xl p-4">
                <Calculator className="w-6 h-6 text-[hsl(var(--accent))] mb-2" />
                <p className="text-muted-foreground text-xs">Avg Transaction</p>
                <p className="text-[hsl(var(--accent))] font-bold text-lg mt-1">{formatCurrency(Math.round(insights.avgTransaction))}</p>
              </div>
              <div className="bg-card border border-border rounded-2xl p-4">
                <Receipt className="w-6 h-6 text-[hsl(var(--warning))] mb-2" />
                <p className="text-muted-foreground text-xs">Transactions</p>
                <p className="text-[hsl(var(--warning))] font-bold text-lg mt-1">{insights.transactionCount}</p>
              </div>
            </div>

            {/* Top Category Insight */}
            {insights.topCategory && (
              <div className="bg-[hsl(var(--warning))]/10 border border-[hsl(var(--warning))]/30 rounded-2xl p-4 mb-6 flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-[hsl(var(--warning))]/20 flex items-center justify-center flex-shrink-0">
                  <Lightbulb className="w-6 h-6 text-[hsl(var(--warning))]" />
                </div>
                <div>
                  <p className="text-[hsl(var(--warning))] text-sm font-semibold">Top Spending Category</p>
                  <p className="text-muted-foreground text-sm mt-1">
                    You spend most on <span className="font-bold" style={{ color: insights.topCategory.color }}>{insights.topCategory.name}</span> ({insights.topCategoryPercent}% of expenses)
                  </p>
                </div>
              </div>
            )}

            {/* Pie Chart */}
            {categoryData.length > 0 && (
              <div className="mb-6">
                <h3 className="text-white font-bold mb-4 font-[Outfit]">Expense Breakdown</h3>
                <div className="bg-card border border-border rounded-2xl p-4">
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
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

                  <div className="space-y-2 mt-4">
                    {categoryData.map((item) => {
                      const percent = insights.totalSpent > 0 ? Math.round((item.value / insights.totalSpent) * 100) : 0;
                      return (
                        <div key={item.name} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                          <div className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                            <span className="text-white text-sm">{item.name}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-white text-sm font-medium">{formatCurrency(item.value)}</span>
                            <span className="text-muted-foreground text-xs ml-2">{percent}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Bar Chart */}
            {monthlyData.some(d => d.amount > 0) && (
              <div className="mb-6">
                <h3 className="text-white font-bold mb-4 font-[Outfit]">Monthly Spending</h3>
                <div className="bg-card border border-border rounded-2xl p-4">
                  <ResponsiveContainer width="100%" height={150}>
                    <BarChart data={monthlyData}>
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

            {/* Tips */}
            <div className="mb-6">
              <h3 className="text-white font-bold mb-4 font-[Outfit]">Smart Tips</h3>
              <div className="space-y-3">
                {insights.topCategory && insights.topCategoryPercent > 40 && (
                  <div className="bg-card border border-[hsl(var(--warning))]/30 rounded-2xl p-4 flex gap-3">
                    <AlertCircle className="w-5 h-5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                    <p className="text-muted-foreground text-sm">
                      {insights.topCategory.name} accounts for {insights.topCategoryPercent}% of your spending. Consider setting a budget limit.
                    </p>
                  </div>
                )}
                {insights.totalIncome > 0 && insights.totalSpent > insights.totalIncome && (
                  <div className="bg-card border border-[hsl(var(--destructive))]/30 rounded-2xl p-4 flex gap-3">
                    <AlertCircle className="w-5 h-5 text-[hsl(var(--destructive))] flex-shrink-0 mt-0.5" />
                    <p className="text-muted-foreground text-sm">
                      You're spending more than your income. Review your expenses to stay on track.
                    </p>
                  </div>
                )}
                {insights.avgTransaction > 500 && (
                  <div className="bg-card border border-border rounded-2xl p-4 flex gap-3">
                    <Info className="w-5 h-5 text-[hsl(var(--accent))] flex-shrink-0 mt-0.5" />
                    <p className="text-muted-foreground text-sm">
                      Your average transaction is {formatCurrency(Math.round(insights.avgTransaction))}. Small daily savings add up!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
