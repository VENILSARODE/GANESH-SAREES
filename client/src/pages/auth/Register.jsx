import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Loader from '../../components/common/Loader';
import { Eye, EyeOff } from 'lucide-react';

const Register = () => {
  const { user, register, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate(redirect ? `/${redirect}` : '/');
      }
    }
  }, [user, navigate, redirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. Full Name Validation
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.showToast('Please enter your full name', 'warning');
      return;
    }
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      toast.showToast('Full name must be between 2 and 50 characters', 'warning');
      return;
    }

    // 2. Email Validation
    const trimmedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      toast.showToast('Please enter a valid email address', 'warning');
      return;
    }

    // 3. Indian Phone Number Validation
    const trimmedPhone = phone.trim().replace(/\D/g, '');
    if (!trimmedPhone || trimmedPhone.length !== 10) {
      toast.showToast('Please enter a valid 10-digit Indian phone number', 'warning');
      return;
    }

    // 4. Password Security Validation (8-20 chars, upper, lower, digit, special)
    if (!password) {
      toast.showToast('Please enter a password', 'warning');
      return;
    }
    if (password.length < 8) {
      toast.showToast('Password must be at least 8 characters long', 'warning');
      return;
    }
    if (password.length > 20) {
      toast.showToast('Password cannot exceed 20 characters', 'warning');
      return;
    }
    if (!/[A-Z]/.test(password)) {
      toast.showToast('Password must contain at least one uppercase letter (A-Z)', 'warning');
      return;
    }
    if (!/[a-z]/.test(password)) {
      toast.showToast('Password must contain at least one lowercase letter (a-z)', 'warning');
      return;
    }
    if (!/[0-9]/.test(password)) {
      toast.showToast('Password must contain at least one number (0-9)', 'warning');
      return;
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      toast.showToast('Password must contain at least one special character (!@#$%^&*)', 'warning');
      return;
    }

    // 5. Confirm Password Match
    if (password !== confirmPassword) {
      toast.showToast('Password and Confirm Password do not match', 'warning');
      return;
    }

    const payload = {
      name: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      password,
      role: 'customer'
    };

    const res = await register(payload);
    if (res.success) {
      toast.showToast('Registration successful! Welcome.', 'success');
      navigate(redirect ? `/${redirect}` : '/');
    } else {
      toast.showToast(res.message, 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 px-4">
      <div className="bg-white border border-saree-goldLight/20 p-8 rounded-lg shadow-md space-y-6">
        
        {/* Header branding */}
        <div className="text-center space-y-2">
          <img src="/logo.svg" alt="Ganesh Sarees" className="w-16 h-16 mx-auto" />
          <h2 className="text-2xl font-bold font-playfair text-saree-charcoal">
            Create an Account
          </h2>
          <p className="text-xs text-gray-500">
            Sign up to track your saree orders and manage addresses.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Prianka Sharma"
              className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-3 text-sm focus:outline-none focus:border-saree-gold"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address *</label>
            <input
              type="email"
              placeholder="e.g. prianka@test.com"
              className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-3 text-sm focus:outline-none focus:border-saree-gold"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Phone Number *</label>
            <input
              type="tel"
              placeholder="e.g. 9876543210"
              maxLength={10}
              className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-3 text-sm focus:outline-none focus:border-saree-gold"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Password * (8-20 chars, Upper, Lower, Number, Symbol)</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="e.g. Sarees@2026"
                maxLength={20}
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

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Confirm Password *</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter password"
                maxLength={20}
                className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-3 pr-10 text-sm focus:outline-none focus:border-saree-gold"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-saree-charcoal focus:outline-none"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>



          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded shadow transition duration-300 disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        {/* Switch prompt */}
        <div className="text-center text-xs text-gray-500 pt-2 border-t border-gray-100">
          Already have an account?{' '}
          <Link to={redirect ? `/login?redirect=${redirect}` : '/login'} className="text-saree-maroon font-semibold underline hover:text-saree-gold">
            Login Here
          </Link>
        </div>

      </div>
    </div>
  );
};

export default Register;
