import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ShieldAlert, LogIn, Lock, Mail } from 'lucide-react';

const POSLogin = () => {
  const { user, login, logout, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If user is already logged in as staff, redirect to POS home
  useEffect(() => {
    if (user) {
      if (['admin', 'pos_manager', 'cashier'].includes(user.role)) {
        navigate('/pos');
      } else {
        // Customer accounts are not allowed POS access
        logout();
        toast.showToast('Access denied. Public customer profiles cannot enter the POS Console.', 'error');
      }
    }
  }, [user, navigate, logout, toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.showToast('Please enter both email and password credentials.', 'warning');
      return;
    }

    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);

    if (res.success) {
      const role = res.user.role;
      if (['admin', 'pos_manager', 'cashier'].includes(role)) {
        toast.showToast(`Logged in successfully as ${role.toUpperCase()}`, 'success');
        navigate('/pos');
      } else {
        // Log out immediately if the role is customer
        logout();
        toast.showToast('Public customer accounts are restricted from accessing the counter POS console.', 'error');
      }
    } else {
      toast.showToast(res.message || 'Login failed. Please check credentials.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-saree-charcoal via-gray-950 to-black">
      <div className="w-full max-w-md bg-gray-900 border border-saree-gold/20 p-8 rounded-2xl shadow-2xl space-y-8 backdrop-blur-md">
        
        {/* Branding Logo & Header */}
        <div className="text-center space-y-3">
          <div className="w-20 h-20 mx-auto rounded-full bg-saree-gold/10 border border-saree-gold/30 flex items-center justify-center shadow-lg shadow-saree-gold/5 animate-pulse">
            <img src="/logo.svg" alt="Ganesh Sarees" className="w-12 h-12 filter brightness-125" />
          </div>
          <div className="space-y-1">
            <h2 className="text-3xl font-bold font-playfair text-white tracking-wide">
              GANESH SAREES
            </h2>
            <span className="inline-block px-3 py-1 bg-saree-gold/10 text-[10px] text-saree-gold font-bold uppercase tracking-widest rounded-full border border-saree-gold/20">
              Offline POS Console
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Please enter your counter cashier or store manager login credentials.
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-gray-300 uppercase tracking-wider">
              Staff Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                <Mail size={16} />
              </span>
              <input
                type="email"
                placeholder="e.g. cashier@ganeshsarees.com"
                className="w-full bg-black/40 border border-gray-700 text-white rounded-lg pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-saree-gold focus:ring-1 focus:ring-saree-gold/30 placeholder-gray-500 transition-all"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-gray-300 uppercase tracking-wider">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                <Lock size={16} />
              </span>
              <input
                type="password"
                placeholder="••••••••••••"
                className="w-full bg-black/40 border border-gray-700 text-white rounded-lg pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-saree-gold focus:ring-1 focus:ring-saree-gold/30 placeholder-gray-500 transition-all"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-4 bg-gradient-to-r from-saree-gold via-saree-gold/90 to-saree-goldDark hover:from-saree-goldDark hover:to-saree-gold text-saree-charcoal font-bold py-3 px-4 rounded-lg shadow-xl shadow-saree-gold/10 hover:shadow-saree-gold/20 flex items-center justify-center gap-2 tracking-wide text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <span className="w-5 h-5 border-2 border-saree-charcoal border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <LogIn size={16} /> ENTER POS CONSOLE
              </>
            )}
          </button>
        </form>

        {/* Security Alert Footer */}
        <div className="bg-black/30 border border-gray-800 rounded-lg p-3.5 flex gap-3 text-[11px] text-gray-400">
          <ShieldAlert size={18} className="text-saree-gold/80 flex-shrink-0 mt-0.5" />
          <p>
            Authorized access only. All actions and sessions initiated within this console are tracked, recorded, and audited under cashier shift logs.
          </p>
        </div>
      </div>
    </div>
  );
};

export default POSLogin;
