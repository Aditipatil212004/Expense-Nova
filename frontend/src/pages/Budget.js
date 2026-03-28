import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { expenseAPI, budgetAPI } from '../lib/api';
import { CATEGORY_COLORS, formatCurrency } from '../lib/constants';

const categories = ['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Others'];

export default function Budget() {
  const navigate = useNavigate();
  const [budgets, setBudgets] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newCategory, setNewCategory] = useState('Food');
  const [newLimit, setNewLimit] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [budgetRes, expenseRes] = await Promise.all([
        budgetAPI.getAll(),
        expenseAPI.getAll(),
      ]);
      setBudgets(budgetRes.data || []);
      setExpenses(expenseRes.data || []);
    } catch (err) {
      // Silent fail
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getSpent = (category) => {
    return expenses
      .filter((e) => e.category === category && e.type !== 'credit')
      .reduce((sum, e) => sum + e.amount, 0);
  };

  const totalSpent = expenses.filter(e => e.type !== 'credit').reduce((sum, e) => sum + e.amount, 0);
  const totalBudget = budgets.reduce((sum, b) => sum + b.limit, 0);
  const totalRemaining = totalBudget - totalSpent;

  const handleAddBudget = async () => {
    if (!newLimit || Number(newLimit) <= 0) {
      toast.error('Please enter a valid budget limit');
      return;
    }
    if (budgets.some(b => b.category === newCategory)) {
      toast.error('Budget for this category already exists');
      return;
    }

    setLoading(true);
    try {
      const res = await budgetAPI.add({ category: newCategory, limit: Number(newLimit) });
      setBudgets([...budgets, res.data]);
      setShowModal(false);
      setNewCategory('Food');
      setNewLimit('');
      toast.success('Budget added!');
    } catch (err) {
      toast.error('Failed to add budget');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBudget = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await budgetAPI.delete(id);
      setBudgets(budgets.filter(b => b._id !== id));
      toast.success('Budget deleted');
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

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
        <h1 className="text-lg font-bold text-white font-[Outfit]">Budget</h1>
        <button 
          onClick={() => setShowModal(true)}
          className="w-10 h-10 rounded-full bg-[hsl(var(--primary))] flex items-center justify-center"
          data-testid="add-budget-btn"
        >
          <Plus className="w-6 h-6 text-black" />
        </button>
      </div>

      <div className="px-5">
        {/* Summary */}
        <div className="bg-card border border-border rounded-2xl p-5 mb-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-muted-foreground text-[10px] uppercase tracking-wider mb-1">TOTAL</p>
              <p className="text-white font-bold text-lg">{formatCurrency(totalBudget)}</p>
            </div>
            <div className="border-x border-border">
              <p className="text-muted-foreground text-[10px] uppercase tracking-wider mb-1">SPENT</p>
              <p className="text-[hsl(var(--destructive))] font-bold text-lg">{formatCurrency(totalSpent)}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-[10px] uppercase tracking-wider mb-1">LEFT</p>
              <p className={`font-bold text-lg ${totalRemaining >= 0 ? 'text-[hsl(var(--primary))]' : 'text-[hsl(var(--destructive))]'}`}>
                {formatCurrency(Math.abs(totalRemaining))}
              </p>
            </div>
          </div>
          
          <div className="mt-4">
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all ${totalSpent > totalBudget ? 'bg-[hsl(var(--destructive))]' : 'bg-[hsl(var(--primary))]'}`}
                style={{ width: `${Math.min((totalSpent / totalBudget) * 100 || 0, 100)}%` }}
              />
            </div>
            <p className="text-muted-foreground text-xs text-right mt-1">
              {totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0}% used
            </p>
          </div>
        </div>

        {/* Budget List */}
        {budgets.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-white font-medium">No Budgets Set</p>
            <p className="text-muted-foreground text-sm mt-1">Create a budget to track your spending</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 px-5 py-2 rounded-full border border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))] text-sm font-medium flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Budget
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {budgets.map((budget) => {
              const spent = getSpent(budget.category);
              const percent = budget.limit ? (spent / budget.limit) * 100 : 0;
              const exceeded = spent > budget.limit;
              const color = CATEGORY_COLORS[budget.category] || CATEGORY_COLORS.Others;

              return (
                <div key={budget._id} className="bg-card border border-border rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-white font-semibold">{budget.category}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteBudget(budget._id)}
                      className="text-[hsl(var(--destructive))] hover:opacity-70"
                      data-testid={`delete-budget-${budget.category.toLowerCase()}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-baseline gap-1 mb-3">
                    <span className="text-white text-2xl font-bold">{formatCurrency(spent)}</span>
                    <span className="text-muted-foreground text-sm">/ {formatCurrency(budget.limit)}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all"
                        style={{ 
                          width: `${Math.min(percent, 100)}%`,
                          backgroundColor: exceeded ? 'hsl(var(--destructive))' : color,
                        }}
                      />
                    </div>
                    <span className={`text-xs font-semibold ${exceeded ? 'text-[hsl(var(--destructive))]' : 'text-muted-foreground'}`}>
                      {Math.round(percent)}%
                    </span>
                  </div>

                  {exceeded && (
                    <div className="flex items-center gap-2 mt-3 px-3 py-2 rounded-lg bg-[hsl(var(--destructive))]/10">
                      <AlertTriangle className="w-4 h-4 text-[hsl(var(--destructive))]" />
                      <span className="text-[hsl(var(--destructive))] text-xs font-medium">
                        Exceeded by {formatCurrency(spent - budget.limit)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end justify-center" onClick={() => setShowModal(false)}>
          <div className="bg-card border-t border-border rounded-t-3xl w-full max-w-md p-6 animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-white text-xl font-bold font-[Outfit]">New Budget</h2>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground">
                ✕
              </button>
            </div>

            <div className="mb-4">
              <label className="text-muted-foreground text-sm font-medium mb-3 block">Category</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const isSelected = newCategory === cat;
                  const color = CATEGORY_COLORS[cat];
                  return (
                    <button
                      key={cat}
                      onClick={() => setNewCategory(cat)}
                      className={`px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                        isSelected ? 'border-current bg-current/10' : 'border-border bg-muted'
                      }`}
                      style={{ 
                        borderColor: isSelected ? color : undefined,
                        color: isSelected ? color : '#6b7280',
                      }}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-6">
              <label className="text-muted-foreground text-sm font-medium mb-3 block">Budget Limit</label>
              <input
                type="number"
                placeholder="Enter amount"
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
                className="w-full bg-muted border border-border rounded-xl px-4 py-4 text-white placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                data-testid="budget-limit-input"
              />
            </div>

            <button
              onClick={handleAddBudget}
              disabled={loading}
              className="w-full bg-gradient-to-r from-[hsl(var(--primary))] to-emerald-600 text-black font-bold py-4 rounded-xl disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Budget'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
