import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wallet, Mail, Lock, ArrowRight, Eye, EyeOff, Smartphone, PieChart, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { authAPI } from '../lib/api';

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter email and password');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.login({ email, password });
      onLogin(res.data.token);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mobile-wrapper flex flex-col justify-center px-6 py-12">
      {/* Logo */}
      <div className="flex flex-col items-center mb-10">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[hsl(var(--primary))] to-emerald-600 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
          <Wallet className="w-10 h-10 text-black" />
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight font-[Outfit]">ExpenseAI</h1>
        <p className="text-muted-foreground text-sm mt-1">Smart Finance Tracker</p>
      </div>

      {/* Form */}
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white font-[Outfit]">Welcome Back</h2>
          <p className="text-muted-foreground mt-1">Sign in to continue tracking</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-card border border-border rounded-xl pl-12 pr-4 py-4 text-white placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              data-testid="email-input"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-card border border-border rounded-xl pl-12 pr-12 py-4 text-white placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              data-testid="password-input"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-[hsl(var(--primary))] to-emerald-600 text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50"
            data-testid="login-btn"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                Sign In
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-muted-foreground">
          Don't have an account?{' '}
          <Link to="/signup" className="text-[hsl(var(--primary))] font-semibold hover:underline" data-testid="signup-link">
            Create Account
          </Link>
        </p>
      </div>

      {/* Features */}
      <div className="flex items-center justify-center gap-6 mt-12 flex-wrap">
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          <Smartphone className="w-4 h-4 text-[hsl(var(--primary))]" />
          <span>SMS Auto-Track</span>
        </div>
        <div className="w-1 h-1 rounded-full bg-muted-foreground" />
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          <PieChart className="w-4 h-4 text-[hsl(var(--accent))]" />
          <span>Smart Insights</span>
        </div>
        <div className="w-1 h-1 rounded-full bg-muted-foreground" />
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          <Shield className="w-4 h-4 text-[hsl(var(--primary))]" />
          <span>Secure</span>
        </div>
      </div>
    </div>
  );
}
