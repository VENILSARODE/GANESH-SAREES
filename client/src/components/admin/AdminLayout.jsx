import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  LayoutDashboard,
  TrendingUp,
  Tags,
  FolderHeart,
  Boxes,
  ClipboardList,
  TicketPercent,
  Sliders,
  Image,
  UserPlus,
  Settings,
  ReceiptText,
  Home,
  LogOut,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  ExternalLink,
  ScrollText,
  Sparkles
} from 'lucide-react';
import AIAssistantModal from '../ai/AIAssistantModal';

const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 420;
const DEFAULT_SIDEBAR_WIDTH = 260;
const COLLAPSED_SIDEBAR_WIDTH = 80;

const AdminLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  // Desktop sidebar width with localStorage persistence
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('agy_admin_sidebar_width');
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
      return localStorage.getItem('agy_admin_sidebar_collapsed') === 'true';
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

  // Mobile off-canvas drawer open/close state
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);

    const handleOpenAi = () => setShowAiModal(true);
    window.addEventListener('open_ai_assistant', handleOpenAi);
    return () => window.removeEventListener('open_ai_assistant', handleOpenAi);
  }, [location.pathname]);

  // Handle Resize Mouse Events
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsResizing(true);
    isResizingRef.current = true;
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingRef.current) return;
      const newWidth = Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, e.clientX));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      if (isResizingRef.current) {
        isResizingRef.current = false;
        setIsResizing(false);
        try {
          localStorage.setItem('agy_admin_sidebar_width', sidebarWidthRef.current.toString());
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

  const handleToggleSidebar = () => {
    if (window.innerWidth < 768) {
      setMobileOpen(prev => !prev);
    } else {
      setIsCollapsed(prev => {
        const nextState = !prev;
        try {
          localStorage.setItem('agy_admin_sidebar_collapsed', String(nextState));
        } catch (e) {
          // ignore
        }
        return nextState;
      });
    }
  };

  const handleLogout = () => {
    logout();
    toast.showToast('Logged out successfully', 'success');
    navigate('/');
  };

  // Main Navigation Items
  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Sales Analytics', path: '/admin/sales', icon: TrendingUp },
    { name: 'Products & Inventory', path: '/admin/products', icon: Boxes },
    { name: 'Categories', path: '/admin/categories', icon: Tags },
    { name: 'Collections', path: '/admin/collections', icon: FolderHeart },
    { name: 'Orders', path: '/admin/orders', icon: ClipboardList },
    { name: 'Coupons', path: '/admin/coupons', icon: TicketPercent },
    { name: 'Banners', path: '/admin/banners', icon: Sliders },
    { name: 'Media Manager', path: '/admin/media', icon: Image },
    { name: 'Activity Log', path: '/admin/activity-logs', icon: ScrollText },
    { name: 'Staff Directory', path: '/admin/users', icon: UserPlus },
    { name: 'Store Settings', path: '/admin/settings', icon: Settings }
  ];

  // Helper to map pathname to friendly page title
  const getPageTitle = (pathname) => {
    if (pathname.includes('/admin/dashboard')) return 'Dashboard';
    if (pathname.includes('/admin/sales')) return 'Sales Analytics';
    if (pathname.includes('/admin/products')) return 'Products & Inventory';
    if (pathname.includes('/admin/activity-logs')) return 'Activity Log';
    if (pathname.includes('/admin/categories')) return 'Categories';
    if (pathname.includes('/admin/collections')) return 'Collections';
    if (pathname.includes('/admin/orders')) return 'Orders';
    if (pathname.includes('/admin/coupons')) return 'Coupons';
    if (pathname.includes('/admin/banners')) return 'Banners';
    if (pathname.includes('/admin/media')) return 'Media Manager';
    if (pathname.includes('/admin/users')) return 'Staff Directory';
    if (pathname.includes('/admin/settings')) return 'Store Settings';
    if (pathname.includes('/admin/inventory-history')) return 'Inventory History';
    
    const clean = pathname.replace('/admin/', '').replace(/-/g, ' ');
    return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : 'Admin Panel';
  };

  return (
    <div className="h-screen h-[100dvh] w-screen overflow-hidden bg-gray-50 flex flex-col md:flex-row relative">
      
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
          <div className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="Admin Logo" className="w-8 h-8 filter brightness-150" />
            <div className="flex flex-col">
              <span className="font-playfair text-sm font-bold tracking-wider text-saree-gold">GANESH SAREES</span>
              <span className="text-[9px] text-gray-400 uppercase tracking-widest -mt-0.5 font-semibold">Store Control</span>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition focus:outline-none cursor-pointer"
            aria-label="Close Sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Mobile Identity */}
        <div className="px-4 py-2.5 bg-black/25 flex items-center gap-2 text-xs border-b border-gray-800 text-gray-300">
          <UserCheck size={14} className="text-saree-gold flex-shrink-0" />
          <span className="truncate">Hello, <strong className="text-white">{user?.name || 'Admin'}</strong></span>
        </div>

        {/* Mobile Navigation List */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path === '/admin/sales' && location.pathname.startsWith('/admin/sales'));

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

        {/* Mobile Footer Controls */}
        <div className="flex-shrink-0 p-3 border-t border-gray-800 space-y-1.5 bg-black/15">
          <Link
            to="/pos/billing"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded text-xs font-semibold text-gray-300 hover:text-saree-gold hover:bg-white/5 transition"
          >
            <ReceiptText size={16} className="text-saree-gold flex-shrink-0" />
            <span>POS Console</span>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded text-xs text-gray-300 hover:text-white hover:bg-white/5 transition"
          >
            <Home size={16} className="text-gray-400 flex-shrink-0" />
            <span>Customer Store</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded text-xs text-gray-300 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
          >
            <LogOut size={16} className="text-gray-400 flex-shrink-0" />
            <span>Logout</span>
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
              <Link to="/admin/dashboard" className="flex items-center gap-2.5 min-w-0">
                <img src="/logo.svg" alt="Admin Logo" className="w-8 h-8 filter brightness-150 flex-shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="font-playfair text-sm font-bold tracking-wider text-saree-gold truncate">
                    GANESH SAREES
                  </span>
                  <span className="text-[9px] text-gray-400 uppercase tracking-widest -mt-0.5 font-semibold">
                    Store Control
                  </span>
                </div>
              </Link>
              <button
                onClick={handleToggleSidebar}
                className="p-1.5 rounded-lg text-gray-400 hover:text-saree-gold hover:bg-white/10 transition focus:outline-none flex-shrink-0 cursor-pointer"
                title="Collapse Sidebar"
                aria-label="Collapse Sidebar"
              >
                <ChevronLeft size={18} />
              </button>
            </>
          ) : (
            <div className="w-full flex items-center justify-between">
              <img src="/logo.svg" alt="Admin Logo" className="w-7 h-7 filter brightness-150" />
              <button
                onClick={handleToggleSidebar}
                className="p-1.5 rounded-lg text-gray-400 hover:text-saree-gold hover:bg-white/10 transition focus:outline-none cursor-pointer"
                title="Expand Sidebar"
                aria-label="Expand Sidebar"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Desktop Admin Identity Widget */}
        <div className={`py-2 bg-black/25 flex flex-col border-b border-gray-800 text-xs text-gray-300 overflow-hidden ${
          isCollapsed ? 'items-center px-1' : 'px-3.5 gap-1'
        }`}>
          <div className={`flex items-center gap-2 ${isCollapsed ? 'justify-center' : ''}`} title={isCollapsed ? `Admin: ${user?.name || 'Admin'}` : undefined}>
            <UserCheck size={14} className="text-saree-gold flex-shrink-0" />
            {!isCollapsed && (
              <span className="truncate">
                Hello, <strong className="text-white">{user?.name || 'Admin'}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Desktop Independent Navigation Scroll */}
        <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto overflow-x-hidden scrollbar-thin">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path === '/admin/sales' && location.pathname.startsWith('/admin/sales'));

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
          <Link
            to="/pos/billing"
            title="POS Console"
            className={`flex items-center gap-2.5 py-2 rounded text-xs font-semibold text-gray-300 hover:text-saree-gold hover:bg-white/5 transition ${
              isCollapsed ? 'justify-center px-2' : 'px-3.5'
            }`}
          >
            <ReceiptText size={16} className="text-saree-gold flex-shrink-0" />
            {!isCollapsed && <span className="truncate">POS Console</span>}
          </Link>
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
            title="Logout"
            className={`w-full flex items-center gap-2.5 py-2 rounded text-xs text-gray-300 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer ${
              isCollapsed ? 'justify-center px-2' : 'px-3.5'
            }`}
          >
            <LogOut size={16} className="text-gray-400 flex-shrink-0" />
            {!isCollapsed && <span className="truncate">Logout</span>}
          </button>
        </div>

        {/* Desktop Right Edge Resize Handle (Only when expanded) */}
        {!isCollapsed && (
          <div
            onMouseDown={handleMouseDown}
            className={`absolute top-0 right-0 w-1.5 h-full cursor-col-resize z-40 transition-colors duration-150 group hover:bg-saree-gold/80 ${
              isResizing ? 'bg-saree-gold w-2' : 'bg-transparent'
            }`}
            title="Drag to resize Admin sidebar"
          >
            <div className={`absolute top-1/2 right-0 -translate-y-1/2 w-1 h-8 rounded-l bg-gray-500/40 group-hover:bg-saree-gold transition-colors ${
              isResizing ? 'bg-saree-gold' : ''
            }`} />
          </div>
        )}
      </aside>

      {/* ========================================================================= */}
      {/* 4. MAIN APPLICATION CONTENT AREA                                          */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 h-screen h-[100dvh] overflow-hidden">
        
        {/* Top Header (Sidebar Toggle + Page Title on Left, Actions on Right) */}
        <header className="h-16 flex-shrink-0 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={handleToggleSidebar}
              className="p-2 -ml-1.5 text-gray-700 hover:text-saree-maroon rounded-lg hover:bg-saree-goldLight/20 transition focus:outline-none flex items-center justify-center cursor-pointer"
              title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              aria-label="Toggle Sidebar Navigation"
            >
              <Menu size={20} className="text-saree-charcoal hover:text-saree-maroon transition" />
            </button>
            <h1 className="font-playfair font-bold text-base sm:text-lg text-saree-charcoal tracking-wide flex items-center gap-2">
              {getPageTitle(location.pathname)}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAiModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-saree-maroon text-saree-gold hover:bg-saree-gold hover:text-saree-charcoal rounded-lg text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 border border-saree-gold/30"
              title="Open Business AI Assistant"
            >
              <Sparkles size={14} className="animate-pulse text-saree-gold" />
              <span>AI Assistant</span>
            </button>
            <Link
              to="/pos/billing"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-saree-gold/15 text-saree-charcoal hover:bg-saree-gold hover:text-white border border-saree-gold/40 rounded-lg text-xs font-bold transition shadow-2xs"
            >
              <ReceiptText size={14} className="text-saree-maroon" />
              <span>POS Billing</span>
            </Link>
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-gray-600 hover:text-saree-maroon font-medium py-1 px-2.5 rounded border border-gray-200 hover:border-saree-maroon/30 transition"
              title="Open customer website in new tab"
            >
              <span>Live Store</span>
              <ExternalLink size={12} />
            </Link>
          </div>
        </header>

        {/* Dynamic Scrollable Page Content */}
        <main className="flex-1 overflow-y-auto bg-[#FBF9F5] p-4 sm:p-6 lg:p-8 scrollbar-thin">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* Floating AI Business Assistant Button */}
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

export default AdminLayout;

