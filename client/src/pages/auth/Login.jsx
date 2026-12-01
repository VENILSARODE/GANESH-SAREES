import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const { user, login, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (['pos_manager', 'cashier'].includes(user.role)) {
        navigate('/pos');
      } else {
        navigate(redirect ? `/${redirect}` : '/');
      }
    }
  }, [user, navigate, redirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.showToast('Please fill all credentials fields', 'warning');
      return;
    }
    const res = await login(email, password);
    if (res.success) {
      toast.showToast('Logged in successfully!', 'success');
      if (res.user.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (['pos_manager', 'cashier'].includes(res.user.role)) {
        navigate('/pos');
      } else {
        navigate(redirect ? `/${redirect}` : '/');
      }
    } else {
      toast.showToast(res.message, 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto my-16 px-4">
      <div className="bg-white border border-saree-goldLight/20 p-8 rounded-lg shadow-md space-y-6">
        
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <img src="/logo.svg" alt="Ganesh Sarees" className="w-16 h-16 mx-auto" />
          <h2 className="text-2xl font-bold font-playfair text-saree-charcoal">
            Login to Ganesh Sarees
          </h2>
          <p className="text-xs text-gray-500">
            Access your customer account or store console.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address</label>
            <input
              type="email"
              placeholder="e.g. customer@test.com"
              className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-3 text-sm focus:outline-none focus:border-saree-gold"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-3 pr-10 text-sm focus:outline-none focus:border-saree-gold"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-saree-charcoal focus:outline-none"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded shadow transition duration-300 disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Sign In'}
          </button>
        </form>

        {/* Switch prompt */}
        <div className="text-center text-xs text-gray-500 pt-2 border-t border-gray-100">
          Don't have an account?{' '}
          <Link to={redirect ? `/register?redirect=${redirect}` : '/register'} className="text-saree-maroon font-semibold underline hover:text-saree-gold">
            Register Here
          </Link>
        </div>

      </div>
    </div>
  );
};

export default Login;
