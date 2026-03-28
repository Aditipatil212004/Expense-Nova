import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Plus, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { expenseAPI } from '../lib/api';
import { CATEGORY_COLORS, formatCurrency } from '../lib/constants';

const filters = [
  { key: 'all', label: 'All' },
  { key: 'debit', label: 'Expenses' },
  { key: 'credit', label: 'Income' },
];

export default function Transactions() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [filter, setFilter] = useState('all');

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

  const filteredExpenses = useMemo(() => {
    if (filter === 'all') return expenses;
    return expenses.filter(e => e.type === filter);
  }, [expenses, filter]);

  const groupedExpenses = useMemo(() => {
    const groups = {};
    filteredExpenses.forEach(expense => {
      const date = new Date(expense.createdAt);
      const key = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      if (!groups[key]) groups[key] = [];
      groups[key].push(expense);
    });

    return Object.entries(groups).map(([date, items]) => ({
      date,
      items,
      total: items.reduce((sum, e) => e.type === 'credit' ? sum + e.amount : sum - e.amount, 0),
    }));
  }, [filteredExpenses]);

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
        <h1 className="text-lg font-bold text-white font-[Outfit]">Transactions</h1>
        <button 
          onClick={() => navigate('/add')}
          className="w-10 h-10 rounded-full bg-[hsl(var(--primary))] flex items-center justify-center"
          data-testid="add-transaction-btn"
        >
          <Plus className="w-6 h-6 text-black" />
        </button>
      </div>

      <div className="px-5">
        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6">
          {filters.map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                filter === f.key 
                  ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]' 
                  : 'border-border bg-card text-muted-foreground'
              }`}
              data-testid={`filter-${f.key}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Transactions */}
        {filteredExpenses.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-white font-medium">No Transactions</p>
            <p className="text-muted-foreground text-sm mt-1">
              {filter === 'all' ? 'Add your first transaction' : `No ${filter === 'credit' ? 'income' : 'expense'} yet`}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedExpenses.map(group => (
              <div key={group.date}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-muted-foreground text-sm font-medium">{group.date}</span>
                  <span className={`text-sm font-bold ${group.total >= 0 ? 'text-[hsl(var(--primary))]' : 'text-[hsl(var(--destructive))]'}`}>
                    {group.total >= 0 ? '+' : ''}{formatCurrency(Math.abs(group.total))}
                  </span>
                </div>
                
                <div className="space-y-2">
                  {group.items.map(item => {
                    const isCredit = item.type === 'credit';
                    const color = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Others;
                    
                    return (
                      <div key={item._id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4">
                        <div 
                          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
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
                            {new Date(item.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
