import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ReceiptText,
  History,
  Users,
  BarChart3,
  LayoutDashboard,
  LogOut,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Home,
  ExternalLink,
  Percent,
  Sparkles
} from 'lucide-react';
import AIAssistantModal from '../ai/AIAssistantModal';

const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 420;
const DEFAULT_SIDEBAR_WIDTH = 260;
const COLLAPSED_SIDEBAR_WIDTH = 80;

const POSLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  // Desktop sidebar width with localStorage persistence
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('agy_pos_sidebar_width');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= MIN_SIDEBAR_WIDTH && parsed <= MAX_SIDEBAR_WIDTH) {
          return parsed;
        }
      }
    } catch (e) {
      // ignore
    }
    return DEFAULT_SIDEBAR_WIDTH;
  });

  // Desktop sidebar collapse state with localStorage persistence
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('agy_pos_sidebar_collapsed') === 'true';
    } catch (e) {
      return false;
    }
  });

  // Resizing state
  const [isResizing, setIsResizing] = useState(false);
  const isResizingRef = useRef(false);
  const sidebarWidthRef = useRef(sidebarWidth);

  // Keep refs in sync
  sidebarWidthRef.current = sidebarWidth;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  // Resizing mouse down handler
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsResizing(true);
    isResizingRef.current = true;
  }, []);

  // Window mousemove and mouseup listeners for 60fps fluid resizing
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingRef.current) return;
      const newWidth = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, e.clientX));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      if (isResizingRef.current) {
        isResizingRef.current = false;
        setIsResizing(false);
        try {
          localStorage.setItem('agy_pos_sidebar_width', String(sidebarWidthRef.current));
        } catch (e) {
          // ignore
        }
      }
    };

    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing]);

  const handleToggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('agy_pos_sidebar_collapsed', String(next));
      } catch (e) {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const handleOpenAi = () => {
      setShowAiModal(true);
    };

    window.addEventListener('open_ai_assistant', handleOpenAi);
    return () => {
      window.removeEventListener('open_ai_assistant', handleOpenAi);
    };
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    toast.showToast('Logged out of POS session', 'info');
    navigate('/pos/login');
  };

  // POS Navigation Items
  const menuItems = [
    { name: 'New Bill', path: '/pos/billing', icon: ReceiptText },
    { name: 'Sales History', path: '/pos/sales', icon: History },
    { name: 'Dashboard', path: '/pos/dashboard', icon: LayoutDashboard },
    { name: 'Customers', path: '/pos/customers', icon: Users },
    { name: 'GST & Tax', path: '/pos/gst', icon: Percent },
    { name: 'Financial Analytics', path: '/pos/reports', icon: BarChart3 },
  ];

  return (
    <div className="h-screen h-[100dvh] w-screen overflow-hidden bg-gray-100 flex flex-col md:flex-row relative">
      
      {/* ========================================================================= */}
      {/* 1. MOBILE BACKDROP OVERLAY                                                */}
      {/* ========================================================================= */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ========================================================================= */}
      {/* 2. MOBILE OFF-CANVAS DRAWER SIDEBAR (< md)                                */}
      {/* ========================================================================= */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-saree-charcoal text-white flex flex-col border-r border-saree-gold/30 transform transition-transform duration-300 ease-in-out md:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Mobile Header */}
        <div className="h-16 flex-shrink-0 border-b border-gray-800 flex items-center justify-between px-4">
          <Link to="/pos/billing" className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="POS Logo" className="w-8 h-8 filter brightness-150" />
            <div className="flex flex-col">
              <span className="font-playfair text-sm font-bold tracking-wider text-saree-gold">GS COUNTER POS</span>
              <span className="text-[9px] text-gray-400 uppercase tracking-widest -mt-0.5 font-semibold">POS Terminal</span>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition focus:outline-none"
            aria-label="Close Sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Mobile Identity */}
        <div className="px-4 py-3 bg-black/25 flex items-center justify-between border-b border-gray-800 text-xs text-gray-300">
          <div className="flex items-center gap-2 min-w-0">
            <UserCheck size={14} className="text-saree-gold flex-shrink-0" />
            <span className="truncate">
              Staff: <strong className="text-white">{user?.name}</strong>
              <span className="ml-1.5 px-1.5 py-0.2 bg-saree-gold/20 text-saree-gold border border-saree-gold/30 text-[9px] font-bold rounded uppercase">
                {user?.role === 'pos_manager' ? 'Manager' : user?.role}
              </span>
            </span>
          </div>
          <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-medium flex-shrink-0 ml-2">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
            Online
          </span>
        </div>

        {/* Mobile Navigation List */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded text-xs font-medium transition ${
                  isActive
                    ? 'bg-saree-maroon text-white font-bold border-l-4 border-saree-gold shadow-xs'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-saree-gold' : 'text-gray-400'} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Mobile Footer */}
        <div className="flex-shrink-0 p-3 border-t border-gray-800 space-y-1 bg-black/15">
          {user?.role === 'admin' && (
            <Link
              to="/admin/dashboard"
              className="flex items-center gap-2.5 px-3.5 py-2 rounded text-xs text-gray-300 hover:text-white hover:bg-white/5 transition"
            >
              <LayoutDashboard size={16} className="text-gray-400" />
              <span>Admin Panel</span>
            </Link>
          )}
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded text-xs text-gray-300 hover:text-white hover:bg-white/5 transition"
          >
            <Home size={16} className="text-gray-400" />
            <span>Customer Store</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded text-xs text-gray-300 hover:text-red-400 hover:bg-red-500/10 transition"
          >
            <LogOut size={16} className="text-gray-400" />
            <span>Exit POS Terminal</span>
          </button>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 3. DESKTOP COLLAPSIBLE & RESIZABLE FIXED SIDEBAR (>= md)                  */}
      {/* ========================================================================= */}
      <aside
        style={{
          width: isCollapsed ? `${COLLAPSED_SIDEBAR_WIDTH}px` : `${sidebarWidth}px`,
          minWidth: isCollapsed ? `${COLLAPSED_SIDEBAR_WIDTH}px` : `${sidebarWidth}px`
        }}
        className={`hidden md:flex flex-col h-screen h-[100dvh] flex-shrink-0 bg-saree-charcoal text-white border-r border-saree-gold/30 select-none z-30 relative ${
          isResizing ? 'transition-none duration-0' : 'transition-[width,min-width] duration-300 ease-in-out'
        }`}
      >
        {/* Desktop Header */}
        <div className="h-16 flex-shrink-0 border-b border-gray-800 flex items-center justify-between px-3.5 relative overflow-hidden">
          {!isCollapsed ? (
            <>
              <Link to="/pos/billing" className="flex items-center gap-2.5 min-w-0">
                <img src="/logo.svg" alt="POS Logo" className="w-8 h-8 filter brightness-150 flex-shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="font-playfair text-sm font-bold tracking-wider text-saree-gold truncate">
                    GS COUNTER POS
                  </span>
                  <span className="text-[9px] text-gray-400 uppercase tracking-widest -mt-0.5 font-semibold">
                    POS Terminal
                  </span>
                </div>
              </Link>
              <button
                onClick={handleToggleCollapse}
                className="p-1.5 rounded-lg text-gray-400 hover:text-saree-gold hover:bg-white/10 transition focus:outline-none flex-shrink-0"
                title="Collapse Sidebar"
                aria-label="Collapse Sidebar"
              >
                <ChevronLeft size={18} />
              </button>
            </>
          ) : (
            <div className="w-full flex items-center justify-between">
              <img src="/logo.svg" alt="POS Logo" className="w-7 h-7 filter brightness-150" />
              <button
                onClick={handleToggleCollapse}
                className="p-1.5 rounded-lg text-gray-400 hover:text-saree-gold hover:bg-white/10 transition focus:outline-none"
                title="Expand Sidebar"
                aria-label="Expand Sidebar"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Desktop Admin/Staff Identity */}
        <div className={`py-2.5 bg-black/25 flex flex-col border-b border-gray-800 text-xs text-gray-300 overflow-hidden ${
          isCollapsed ? 'items-center px-1' : 'px-3.5 gap-1'
        }`}>
          <div className={`flex items-center gap-2 ${isCollapsed ? 'justify-center' : ''}`}>
            <UserCheck size={14} className="text-saree-gold flex-shrink-0" />
            {!isCollapsed && (
              <div className="flex items-center justify-between w-full min-w-0">
                <span className="truncate">
                  Staff: <strong className="text-white">{user?.name}</strong>
                </span>
                <span className="flex items-center gap-1 text-[9px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.2 rounded font-medium ml-1 flex-shrink-0">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  Active
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Independent Navigation Scroll */}
        <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto overflow-x-hidden scrollbar-thin">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.name}
                to={item.path}
                title={item.name}
                className={`flex items-center gap-3 py-2.5 rounded text-xs font-medium transition ${
                  isCollapsed ? 'justify-center px-2' : 'px-3.5'
                } ${
                  isActive
                    ? 'bg-saree-maroon text-white font-bold border-l-4 border-saree-gold shadow-xs'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-saree-gold flex-shrink-0' : 'text-gray-400 flex-shrink-0'} />
                {!isCollapsed && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Footer Controls */}
        <div className="flex-shrink-0 p-2.5 border-t border-gray-800 space-y-1 bg-black/15 overflow-hidden">
          {user?.role === 'admin' && (
            <Link
              to="/admin/dashboard"
              title="Store Admin Panel"
              className={`flex items-center gap-2.5 py-2 rounded text-xs text-gray-300 hover:text-white hover:bg-white/5 transition ${
                isCollapsed ? 'justify-center px-2' : 'px-3.5'
              }`}
            >
              <LayoutDashboard size={16} className="text-gray-400 flex-shrink-0" />
              {!isCollapsed && <span className="truncate">Store Admin Panel</span>}
            </Link>
          )}
          <Link
            to="/"
            title="Customer Store"
            className={`flex items-center gap-2.5 py-2 rounded text-xs text-gray-300 hover:text-white hover:bg-white/5 transition ${
              isCollapsed ? 'justify-center px-2' : 'px-3.5'
            }`}
          >
            <Home size={16} className="text-gray-400 flex-shrink-0" />
            {!isCollapsed && <span className="truncate">Customer Store</span>}
          </Link>
          <button
            onClick={handleLogout}
            title="Exit POS Terminal"
            className={`w-full flex items-center gap-2.5 py-2 rounded text-xs text-gray-300 hover:text-red-400 hover:bg-red-500/10 transition ${
              isCollapsed ? 'justify-center px-2' : 'px-3.5'
            }`}
          >
            <LogOut size={16} className="text-gray-400 flex-shrink-0" />
            {!isCollapsed && <span className="truncate">Exit POS Terminal</span>}
          </button>
        </div>

        {/* Desktop Right Edge Resize Handle */}
        {!isCollapsed && (
          <div
            onMouseDown={handleMouseDown}
            className={`absolute top-0 right-0 w-1.5 h-full cursor-col-resize z-40 transition-colors duration-150 group hover:bg-saree-gold/80 ${
              isResizing ? 'bg-saree-gold w-2' : 'bg-transparent'
            }`}
            title="Drag to resize POS sidebar"
          >
            <div className={`absolute top-1/2 right-0 -translate-y-1/2 w-1 h-8 rounded-l bg-gray-500/40 group-hover:bg-saree-gold transition-colors ${
              isResizing ? 'bg-saree-gold' : ''
            }`} />
          </div>
        )}
      </aside>

      {/* ========================================================================= */}
      {/* 4. MAIN POS CONTENT AREA (INDEPENDENT VERTICAL SCROLL)                     */}
      {/* ========================================================================= */}
      <main className="flex-1 h-screen h-[100dvh] overflow-y-auto min-w-0 bg-gray-100 flex flex-col">
        
        {/* Sticky Top Header Bar with Left Toggle Button */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-gray-200 px-4 md:px-8 flex items-center justify-between shadow-xs flex-shrink-0">
          <div className="flex items-center">
            {/* Sidebar Toggle Button on Left */}
            <button
              onClick={() => {
                if (window.innerWidth < 768) {
                  setMobileOpen(true);
                } else {
                  handleToggleCollapse();
                }
              }}
              className="p-2 rounded-lg text-gray-600 hover:text-saree-maroon hover:bg-gray-100 transition focus:outline-none flex items-center justify-center border border-transparent hover:border-gray-200"
              title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              aria-label="Toggle Sidebar"
            >
              <Menu size={20} />
            </button>
          </div>

          {/* Quick Header Actions on Right */}
          <div className="flex items-center gap-3">
            {user?.role === 'admin' && (
              <Link
                to="/admin/dashboard"
                className="flex items-center gap-1.5 text-xs font-semibold text-saree-maroon hover:text-saree-goldDark transition bg-saree-cream/40 px-3 py-1.5 rounded border border-saree-goldLight/30"
                title="Go to Admin Panel"
              >
                <span>Admin Panel</span>
                <ExternalLink size={12} />
              </Link>
            )}

            <button
              onClick={() => setShowAiModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-saree-maroon text-saree-gold hover:bg-saree-gold hover:text-saree-charcoal rounded-lg text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 border border-saree-gold/30"
              title="Open Business AI Assistant"
            >
              <Sparkles size={14} className="animate-pulse text-saree-gold" />
              <span>AI Assistant</span>
            </button>

            <div className="h-6 w-px bg-gray-200 hidden sm:block" />

            <div className="flex items-center gap-2 text-xs text-gray-600">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-gray-800">{user?.name} (POS)</span>
            </div>
          </div>
        </header>

        {/* Content Body Container */}
        <div className={`flex-1 w-full mx-auto ${
          location.pathname === '/pos/billing'
            ? 'p-2 sm:p-3 max-w-[1920px] pb-8'
            : 'p-4 sm:p-6 md:p-8 max-w-7xl space-y-6'
        }`}>
          {children}
        </div>
      </main>

      {/* Floating AI Assistant Button */}
      <button
        onClick={() => setShowAiModal(true)}
        className="fixed bottom-6 right-6 z-40 bg-saree-maroon hover:bg-saree-gold text-saree-gold hover:text-saree-charcoal p-3.5 rounded-full shadow-2xl transition-all duration-300 flex items-center justify-center border-2 border-saree-gold/50 cursor-pointer active:scale-90 hover:scale-110 group"
        title="Ask Ganesh Sarees Business AI"
      >
        <Sparkles size={22} className="animate-pulse" />
        <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 whitespace-nowrap text-xs font-bold pl-0 group-hover:pl-2">
          Business AI
        </span>
      </button>

      {/* AI Assistant Modal */}
      <AIAssistantModal isOpen={showAiModal} onClose={() => setShowAiModal(false)} />

    </div>
  );
};

export default POSLayout;
