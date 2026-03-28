import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ChevronLeft, ArrowUpCircle, ArrowDownCircle,
  Utensils, Car, ShoppingBag, Receipt, Gamepad2, Circle, Wallet
} from 'lucide-react';
import { toast } from 'sonner';
import { expenseAPI } from '../lib/api';
import { CATEGORY_COLORS } from '../lib/constants';

const categories = [
  { name: 'Food', icon: Utensils },
  { name: 'Travel', icon: Car },
  { name: 'Shopping', icon: ShoppingBag },
  { name: 'Bills', icon: Receipt },
  { name: 'Entertainment', icon: Gamepad2 },
  { name: 'Others', icon: Circle },
];

const paymentMethods = ['UPI', 'Credit Card', 'Debit Card', 'Cash', 'Net Banking'];

export default function AddTransaction() {
  const navigate = useNavigate();
  const [type, setType] = useState('debit');
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [category, setCategory] = useState('Food');
  const [method, setMethod] = useState('UPI');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!amount || Number(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setLoading(true);
    try {
      await expenseAPI.add({
        amount: Number(amount),
        category: type === 'credit' ? 'Income' : category,
        merchant: merchant || 'Manual',
        type,
      });
      toast.success(`${type === 'credit' ? 'Income' : 'Expense'} added successfully!`);
      navigate('/');
    } catch (err) {
      toast.error('Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mobile-wrapper overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-14 pb-4">
        <button 
          onClick={() => navigate('/')}
          className="w-10 h-10 rounded-full bg-card flex items-center justify-center"
          data-testid="back-btn"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>
        <h1 className="text-lg font-bold text-white font-[Outfit]">Add Transaction</h1>
        <div className="w-10" />
      </div>

      <div className="px-5 pb-12">
        {/* Type Toggle */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          {[
            { value: 'debit', label: 'Expense', icon: ArrowUpCircle, color: 'hsl(var(--destructive))' },
            { value: 'credit', label: 'Income', icon: ArrowDownCircle, color: 'hsl(var(--primary))' },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setType(item.value)}
              className={`flex items-center justify-center gap-2 py-4 rounded-2xl border transition-all ${
                type === item.value 
                  ? 'border-current bg-current/10' 
                  : 'border-border bg-card'
              }`}
              style={{ borderColor: type === item.value ? item.color : undefined }}
              data-testid={`type-${item.value}`}
            >
              <item.icon 
                className="w-6 h-6" 
                style={{ color: type === item.value ? item.color : '#6b7280' }}
              />
              <span 
                className="font-semibold"
                style={{ color: type === item.value ? item.color : '#6b7280' }}
              >
                {item.label}
              </span>
            </button>
          ))}
        </div>

        {/* Amount Input */}
        <div className="flex items-center justify-center mb-8">
          <span className="text-white text-5xl font-light mr-2">₹</span>
          <input
            type="number"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="bg-transparent text-white text-6xl font-bold w-40 text-center outline-none font-[Outfit] tracking-tight"
            data-testid="amount-input"
          />
        </div>

        {/* Merchant */}
        <div className="mb-6">
          <label className="text-muted-foreground text-sm font-medium mb-3 block">Merchant / Note</label>
          <input
            type="text"
            placeholder="e.g., Swiggy, Amazon, Salary..."
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            className="w-full bg-card border border-border rounded-xl px-4 py-4 text-white placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            data-testid="merchant-input"
          />
        </div>

        {/* Category (for expenses only) */}
        {type === 'debit' && (
          <div className="mb-6">
            <label className="text-muted-foreground text-sm font-medium mb-3 block">Category</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const isSelected = category === cat.name;
                const color = CATEGORY_COLORS[cat.name];
                
                return (
                  <button
                    key={cat.name}
                    onClick={() => setCategory(cat.name)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-full border transition-all ${
                      isSelected ? 'border-current bg-current/10' : 'border-border bg-card'
                    }`}
                    style={{ 
                      borderColor: isSelected ? color : undefined,
                      color: isSelected ? color : '#6b7280',
                    }}
                    data-testid={`category-${cat.name.toLowerCase()}`}
                  >
                    <cat.icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Payment Method */}
        <div className="mb-8">
          <label className="text-muted-foreground text-sm font-medium mb-3 block">Payment Method</label>
          <div className="flex flex-wrap gap-2">
            {paymentMethods.map((m) => (
              <button
                key={m}
                onClick={() => setMethod(m)}
                className={`px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                  method === m 
                    ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/10 text-[hsl(var(--accent))]' 
                    : 'border-border bg-card text-muted-foreground'
                }`}
                data-testid={`method-${m.toLowerCase().replace(' ', '-')}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className={`w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${
            type === 'credit'
              ? 'bg-gradient-to-r from-[hsl(var(--primary))] to-emerald-600 text-black'
              : 'bg-gradient-to-r from-[hsl(var(--destructive))] to-red-700 text-white'
          }`}
          data-testid="submit-transaction"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              {type === 'credit' ? <ArrowDownCircle className="w-5 h-5" /> : <ArrowUpCircle className="w-5 h-5" />}
              Add {type === 'credit' ? 'Income' : 'Expense'}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
