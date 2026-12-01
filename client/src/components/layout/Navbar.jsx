import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { ShoppingBag, Heart, User, LogOut, Search, Menu, X, ShieldAlert, ChevronRight } from 'lucide-react';
import api from '../../services/api';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const { wishlist } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  
  // Search suggestion states
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    const fetchSuggestions = async () => {
      const q = searchQuery.trim();
      if (q.length < 2) {
        setSuggestions([]);
        return;
      }
      setLoadingSuggestions(true);
      try {
        const res = await api.get(`/products?isActive=true&search=${encodeURIComponent(q)}&limit=5`);
        if (res.data.success && res.data.products) {
          const prods = res.data.products;
          const recs = [];
          
          prods.forEach(p => {
            if (p.category?.name && p.category.name.toLowerCase().includes(q.toLowerCase())) {
              recs.push({ type: 'category', text: p.category.name, value: p.category.slug });
            }
          });
          
          prods.forEach(p => {
            if (p.fabric && p.fabric.toLowerCase().includes(q.toLowerCase())) {
              recs.push({ type: 'fabric', text: `${p.fabric} Sarees`, value: p.fabric });
            }
          });

          prods.forEach(p => {
            if (p.name && p.name.toLowerCase().includes(q.toLowerCase())) {
              recs.push({ type: 'product', text: p.name, value: p.name });
            }
          });

          const uniqueRecs = [];
          const seen = new Set();
          recs.forEach(r => {
            const key = r.text.toLowerCase().trim();
            if (!seen.has(key)) {
              seen.add(key);
              uniqueRecs.push(r);
            }
          });

          setSuggestions(uniqueRecs.slice(0, 5));
        }
      } catch (err) {
        console.error('Error fetching search suggestions', err);
      } finally {
        setLoadingSuggestions(false);
      }
    };

    const delayDebounce = setTimeout(() => {
      fetchSuggestions();
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleSuggestionClick = (suggestion) => {
    setSearchQuery('');
    setSuggestions([]);
    setSearchOverlayOpen(false);
    setMobileMenuOpen(false);
    
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }

    if (suggestion.type === 'category') {
      navigate(`/shop?category=${encodeURIComponent(suggestion.value)}`);
    } else if (suggestion.type === 'fabric') {
      navigate(`/shop?fabric=${encodeURIComponent(suggestion.value)}`);
    } else {
      navigate(`/shop?search=${encodeURIComponent(suggestion.value)}`);
    }
  };

  // Clear search input and suggestions on route navigation
  useEffect(() => {
    setSearchQuery('');
    setSuggestions([]);
    setSearchOverlayOpen(false);
  }, [location.pathname, location.search]);

  // Load recent searches from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('recentSearches');
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Prevent background scrolling when drawer or overlay is open
  useEffect(() => {
    if (mobileMenuOpen || searchOverlayOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen, searchOverlayOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const query = searchQuery.trim();
      // Save search query to recent searches
      const updated = [query, ...recentSearches.filter(s => s !== query)].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem('recentSearches', JSON.stringify(updated));

      setSearchQuery('');
      setSuggestions([]);
      setSearchOverlayOpen(false);
      setMobileMenuOpen(false);

      // Dismiss mobile keyboard
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }

      navigate(`/shop?search=${encodeURIComponent(query)}`);
    }
  };

  const handleRecentSearchClick = (query) => {
    setSearchQuery('');
    setSuggestions([]);
    setSearchOverlayOpen(false);
    setMobileMenuOpen(false);
    navigate(`/shop?search=${encodeURIComponent(query)}`);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  };

  const handleLogoutClick = () => {
    logout();
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate('/');
  };

  const cartCount = cart?.items?.reduce((acc, item) => acc + item.quantity, 0) || 0;
  const wishlistCount = wishlist?.products?.length || 0;

  return (
    <nav className="sticky top-0 z-50 bg-[#FFFDF9] border-b border-saree-goldLight shadow-sm">
      {/* Top Banner (Promo) */}
      <div className="bg-saree-maroon text-white text-[10px] sm:text-xs py-2 px-4 text-center font-medium tracking-wide">
        ✨ FREE SHIPPING ON ORDERS ABOVE ₹1500 | USE CODE <span className="text-saree-gold font-bold">WELCOME10</span> FOR 10% OFF ✨
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-12 md:flex md:justify-between md:items-center h-16 md:h-20 w-full">
          
          {/* Mobile Menu Icon (Left) */}
          <div className="col-span-2 flex justify-start md:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="text-gray-700 hover:text-saree-maroon p-1.5 focus:outline-none"
              aria-label="Open mobile menu"
            >
              <Menu size={24} />
            </button>
          </div>

          {/* Logo & Brand Name */}
          <div className="col-span-6 flex justify-center md:block md:static md:w-auto md:mr-8 lg:mr-12 flex-shrink-0">
            <Link to="/" className="flex items-center gap-1.5 sm:gap-3 group">
              <img src="/logo.svg" alt="Ganesh Sarees Logo" className="w-8 h-8 sm:w-12 sm:h-12 transition-transform duration-300 group-hover:scale-105" />
              <div className="flex flex-col">
                <span className="font-playfair text-[13px] sm:text-xl lg:text-2xl font-bold tracking-wider text-saree-maroon group-hover:text-saree-gold transition-colors leading-tight">
                  GANESH SAREES
                </span>
                <span className="hidden sm:inline text-[8px] uppercase tracking-[0.25em] text-saree-gold font-medium">
                  Pure Silk & Elegance
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-6 lg:space-x-8">
            <Link 
              to="/" 
              className={`font-medium text-sm lg:text-base tracking-wide hover:text-saree-maroon transition-colors ${location.pathname === '/' ? 'text-saree-maroon border-b-2 border-saree-gold' : 'text-gray-700'}`}
            >
              Home
            </Link>
            <Link 
              to="/shop" 
              className={`font-medium text-sm lg:text-base tracking-wide hover:text-saree-maroon transition-colors ${location.pathname === '/shop' ? 'text-saree-maroon border-b-2 border-saree-gold' : 'text-gray-700'}`}
            >
              Shop All
            </Link>
            <Link 
              to="/shop?collection=wedding-collection" 
              className="font-medium text-sm lg:text-base tracking-wide text-saree-pink hover:text-saree-maroon transition-colors"
            >
              Wedding Store
            </Link>
            <Link 
              to="/shop?category=silk-sarees" 
              className="font-medium text-sm lg:text-base tracking-wide text-gray-700 hover:text-saree-maroon transition-colors"
            >
              Pure Silk
            </Link>
          </div>

          {/* Search bar (Desktop) */}
          <div className="hidden lg:flex items-center flex-1 max-w-xs mx-8 relative">
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <input
                type="text"
                placeholder="Search Sarees..."
                className="w-full bg-[#FFFDF9] text-sm border border-saree-goldLight rounded-full py-2 pl-4 pr-10 focus:outline-none focus:border-saree-gold focus:ring-1 focus:ring-saree-gold"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-saree-maroon">
                <Search size={18} />
              </button>
            </form>

            {/* Desktop Suggestions Dropdown */}
            {suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-[#FFFDF9] border border-saree-goldLight/30 rounded-lg shadow-lg py-2 z-50 overflow-hidden divide-y divide-gray-50">
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSuggestionClick(s)}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-saree-cream/10 text-gray-700 hover:text-saree-maroon flex items-center gap-2 transition-colors"
                  >
                    <Search size={12} className="text-gray-400" />
                    <span className="truncate">{s.text}</span>
                    <span className="text-[8px] font-bold uppercase tracking-wider text-saree-gold ml-auto">{s.type}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action Icons (Right) */}
          <div className="col-span-4 flex items-center justify-end gap-1.5 sm:gap-4 md:flex md:static md:w-auto">
            {/* Search Trigger for Mobile/Tablet */}
            <button
              onClick={() => setSearchOverlayOpen(true)}
              className="text-gray-700 hover:text-saree-maroon p-1.5 transition-colors focus:outline-none"
              aria-label="Open search overlay"
            >
              <Search size={22} />
            </button>

            {/* Wishlist */}
            <Link to="/wishlist" className="relative text-gray-700 hover:text-saree-maroon p-1.5 transition-transform hover:scale-105">
              <Heart size={22} />
              {wishlistCount > 0 && (
                <span className="absolute top-0 right-0 bg-saree-pink text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart */}
            <Link to="/cart" className="relative text-gray-700 hover:text-saree-maroon p-1.5 transition-transform hover:scale-105">
              <ShoppingBag size={22} />
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 bg-saree-maroon text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* User Account / Profile Dropdown (Desktop) */}
            <div className="relative hidden md:block">
              {user ? (
                <div>
                  <button 
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-1 text-gray-700 hover:text-saree-maroon focus:outline-none p-1"
                  >
                    <User size={22} />
                    <span className="hidden lg:inline text-xs font-semibold max-w-[70px] truncate">{user.name.split(' ')[0]}</span>
                  </button>

                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-[#FFFDF9] border border-saree-goldLight/30 rounded shadow-lg py-1 z-50">
                      {user.role === 'admin' && (
                        <Link 
                          to="/admin/dashboard" 
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-saree-maroon font-bold hover:bg-gray-50 border-b border-gray-100"
                        >
                          <ShieldAlert size={16} /> Admin Dashboard
                        </Link>
                      )}
                      <Link 
                        to="/profile" 
                        onClick={() => setProfileDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        My Profile
                      </Link>
                      <Link 
                        to="/orders" 
                        onClick={() => setProfileDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        My Orders
                      </Link>
                      <button 
                        onClick={handleLogoutClick}
                        className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 border-t border-gray-100"
                      >
                        <LogOut size={16} /> Logout
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link to="/login" className="flex items-center gap-1 text-gray-700 hover:text-saree-maroon text-xs font-bold border border-saree-maroon/20 rounded-full px-3 py-1.5 hover:bg-saree-maroon/5 transition-colors">
                  <User size={16} />
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE MENUS SLIDE-OUT DRAWER */}
      <div 
        className={`fixed inset-0 z-50 transition-opacity duration-300 md:hidden ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Backdrop */}
        <div 
          className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        />
        
        {/* Drawer Panel */}
        <div 
          className={`absolute top-0 left-0 bottom-0 w-[280px] max-w-[85vw] bg-[#FFFDF9] shadow-xl flex flex-col transition-transform duration-300 transform ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Header */}
          <div className="p-4 border-b border-saree-goldLight/20 flex justify-between items-center bg-saree-maroon text-white">
            <div className="flex items-center gap-2">
              <img src="/logo.svg" alt="" className="w-8 h-8 filter brightness-150" />
              <span className="font-playfair font-bold text-sm uppercase tracking-wider text-saree-gold">Ganesh Sarees</span>
            </div>
            <button 
              onClick={() => setMobileMenuOpen(false)}
              className="text-white hover:text-saree-gold focus:outline-none"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          {/* Links List */}
          <div className="flex-1 overflow-y-auto py-4 divide-y divide-gray-100">
            <div className="px-2 space-y-1 pb-4">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-saree-cream/10 rounded">
                <span>Home</span>
                <ChevronRight size={14} className="text-gray-400" />
              </Link>
              <Link to="/shop" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-saree-cream/10 rounded">
                <span>Shop All</span>
                <ChevronRight size={14} className="text-gray-400" />
              </Link>
              <Link to="/shop?newArrival=true" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-saree-cream/10 rounded">
                <span>New Arrivals</span>
                <ChevronRight size={14} className="text-gray-400" />
              </Link>
              <Link to="/shop?bestSeller=true" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-saree-cream/10 rounded">
                <span>Best Sellers</span>
                <ChevronRight size={14} className="text-gray-400" />
              </Link>
            </div>

            <div className="px-2 py-4 space-y-1">
              <p className="px-4 text-[10px] font-bold text-saree-gold uppercase tracking-wider mb-2">Shop Heritage</p>
              <Link to="/shop?collection=wedding-collection" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2 text-sm font-semibold text-saree-pink hover:bg-saree-cream/10 rounded">
                <span>Wedding Store</span>
                <ChevronRight size={14} className="text-saree-pink/50" />
              </Link>
              <Link to="/shop?category=silk-sarees" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-saree-cream/10 rounded">
                <span>Pure Silk Sarees</span>
                <ChevronRight size={14} className="text-gray-400" />
              </Link>
              <Link to="/shop?category=organza-sarees" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-saree-cream/10 rounded">
                <span>Organza Sarees</span>
                <ChevronRight size={14} className="text-gray-400" />
              </Link>
            </div>

            <div className="px-2 py-4 space-y-1">
              <p className="px-4 text-[10px] font-bold text-saree-gold uppercase tracking-wider mb-2">My Account</p>
              {user ? (
                <>
                  {user.role === 'admin' && (
                    <Link to="/admin/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2 text-sm font-semibold text-saree-maroon hover:bg-saree-cream/10 rounded">
                      <span className="flex items-center gap-1.5"><ShieldAlert size={14} /> Admin Portal</span>
                      <ChevronRight size={14} className="text-saree-maroon/50" />
                    </Link>
                  )}
                  <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-saree-cream/10 rounded">
                    <span>My Profile</span>
                    <ChevronRight size={14} className="text-gray-400" />
                  </Link>
                  <Link to="/orders" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-saree-cream/10 rounded">
                    <span>My Orders</span>
                    <ChevronRight size={14} className="text-gray-400" />
                  </Link>
                  <button
                    onClick={handleLogoutClick}
                    className="w-full text-left flex justify-between items-center px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-red-50 rounded mt-2"
                  >
                    <span>Logout</span>
                    <LogOut size={14} className="text-gray-400" />
                  </button>
                </>
              ) : (
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex justify-between items-center px-4 py-2.5 text-sm font-bold text-saree-maroon hover:bg-saree-maroon/5 rounded border border-saree-maroon/10 mt-1">
                  <span>Login / Register</span>
                  <ChevronRight size={14} className="text-saree-maroon" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE FULL-WIDTH SEARCH OVERLAY */}
      <div 
        className={`fixed inset-0 z-50 bg-[#FFFDF9] transition-transform duration-300 transform ${
          searchOverlayOpen ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        {/* Header bar */}
        <div className="flex items-center h-16 px-4 border-b border-saree-goldLight/20 bg-white">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center relative">
            <Search size={18} className="text-gray-400 mr-2" />
            <input
              type="text"
              autoFocus={searchOverlayOpen}
              placeholder="Search Banarasi, Kanjivaram, cotton..."
              className="w-full bg-transparent text-sm py-2 pr-8 focus:outline-none text-gray-800"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </form>
          <button
            onClick={() => {
              setSearchOverlayOpen(false);
              setSearchQuery('');
            }}
            className="text-gray-600 hover:text-saree-maroon font-semibold text-xs uppercase tracking-wider ml-4 py-2 px-1 focus:outline-none"
          >
            Cancel
          </button>
        </div>

        {/* Search Helper Body */}
        <div className="p-6 max-w-lg mx-auto space-y-6 overflow-y-auto h-[calc(100vh-64px)]">
          
          {/* Real-time recommendations/suggestions list */}
          {searchQuery.trim().length >= 2 ? (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Suggestions</h4>
              {loadingSuggestions && suggestions.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-gray-400 py-2">
                  <svg className="animate-spin h-4 w-4 text-saree-gold" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Searching recommendations...</span>
                </div>
              ) : suggestions.length === 0 ? (
                <p className="text-xs text-gray-400 italic py-2">No matching recommendations found.</p>
              ) : (
                <div className="flex flex-col border border-gray-150 rounded-lg bg-white overflow-hidden divide-y divide-gray-50 shadow-sm">
                  {suggestions.map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(s)}
                      className="w-full text-left px-4 py-3 text-xs hover:bg-saree-cream/10 text-gray-700 hover:text-saree-maroon flex items-center gap-2 transition-colors"
                    >
                      <Search size={14} className="text-gray-400" />
                      <span className="truncate">{s.text}</span>
                      <span className="text-[8px] font-bold uppercase tracking-wider text-saree-gold bg-saree-goldLight/20 px-1.5 py-0.5 rounded ml-auto">{s.type}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Recent Searches</h4>
                    <button 
                      onClick={clearRecentSearches}
                      className="text-[10px] text-saree-maroon hover:underline font-bold"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleRecentSearchClick(s)}
                        className="bg-gray-150 hover:bg-gray-200 text-gray-700 text-xs px-3 py-1.5 rounded-full transition"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Suggestions */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Suggested Searches</h4>
                <div className="flex flex-col text-xs font-semibold text-gray-700 divide-y divide-gray-100">
                  <button onClick={() => handleRecentSearchClick('Banarasi')} className="text-left py-3 flex justify-between items-center hover:text-saree-maroon">
                    <span>Banarasi Silk Sarees</span>
                    <ChevronRight size={14} className="text-gray-300" />
                  </button>
                  <button onClick={() => handleRecentSearchClick('Kanjivaram')} className="text-left py-3 flex justify-between items-center hover:text-saree-maroon">
                    <span>Kanjivaram Temple Border</span>
                    <ChevronRight size={14} className="text-gray-300" />
                  </button>
                  <button onClick={() => handleRecentSearchClick('cotton')} className="text-left py-3 flex justify-between items-center hover:text-saree-maroon">
                    <span>Soft Handloom Cotton</span>
                    <ChevronRight size={14} className="text-gray-300" />
                  </button>
                  <button onClick={() => handleRecentSearchClick('Wedding')} className="text-left py-3 flex justify-between items-center hover:text-saree-maroon">
                    <span>Bridal Wedding Collection</span>
                    <ChevronRight size={14} className="text-gray-300" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

    </nav>
  );
};

export default Navbar;
