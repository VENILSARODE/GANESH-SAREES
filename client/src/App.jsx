import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import api from './services/api';

// Context Providers
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { StoreProvider } from './context/StoreContext';

// Layouts
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AdminLayout from './components/admin/AdminLayout';
import POSLayout from './components/pos/POSLayout';

import ErrorBoundary from './components/common/ErrorBoundary';
import ScrollToTop from './components/common/ScrollToTop';

// Customer Pages
import Home from './pages/customer/Home';
import Shop from './pages/customer/Shop';
import ProductDetail from './pages/customer/ProductDetail';
import CartPage from './pages/customer/CartPage';
import WishlistPage from './pages/customer/WishlistPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import OrderConfirmation from './pages/customer/OrderConfirmation';
import CustomerOrders from './pages/customer/CustomerOrders';
import CustomerProfile from './pages/customer/CustomerProfile';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import POSLogin from './pages/pos/POSLogin';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProducts from './pages/admin/AdminProducts';
import AdminCategories from './pages/admin/AdminCategories';
import AdminCollections from './pages/admin/AdminCollections';
import AdminInventory from './pages/admin/AdminInventory';
import AdminOrders from './pages/admin/AdminOrders';
import AdminCoupons from './pages/admin/AdminCoupons';
import AdminBanners from './pages/admin/AdminBanners';
import AdminMedia from './pages/admin/AdminMedia';
import AdminUsers from './pages/admin/AdminUsers';
import AdminInventoryHistory from './pages/admin/AdminInventoryHistory';
import AdminActivityLogs from './pages/admin/AdminActivityLogs';
import AdminSettings from './pages/admin/AdminSettings';
import AdminSalesAnalytics from './pages/admin/AdminSalesAnalytics';

// POS Console Pages
import POSDashboard from './pages/pos/POSDashboard';
import OfflineBilling from './pages/admin/OfflineBilling';
import SalesHistory from './pages/admin/SalesHistory';
import Customers from './pages/admin/Customers';
import Reports from './pages/admin/Reports';
import DailyClosing from './pages/admin/DailyClosing';
import POSGstTax from './pages/pos/POSGstTax';

// Route Protection wrappers
const CustomerProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null; // wait for context to resolve token
  if (!user) {
    return <Navigate to={`/login?redirect=${location.pathname.substring(1)}`} replace />;
  }
  return children;
};

const AdminProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }
  return <AdminLayout>{children}</AdminLayout>;
};

const POSProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user || !['admin', 'pos_manager', 'cashier'].includes(user.role)) {
    return <Navigate to="/pos/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/pos/billing" replace />;
  }
  return <POSLayout>{children}</POSLayout>;
};

// Main Layout control: Hides customer Navbar/Footer on admin and POS console routes
const MainAppLayout = () => {
  const location = useLocation();
  const isStaffRoute = location.pathname.startsWith('/admin') || location.pathname.startsWith('/pos');

  useEffect(() => {
    // Silent background wake-up ping to deployed Render backend instance on mount
    api.get('/health').catch(() => {});
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      <ScrollToTop />
      {!isStaffRoute && <Navbar />}
      
      <div className="flex-grow">
        <Routes>
          {/* Customer Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:key" element={<ErrorBoundary><ProductDetail /></ErrorBoundary>} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/pos/login" element={<POSLogin />} />

          {/* Customer Protected Routes */}
          <Route path="/checkout" element={
            <CustomerProtectedRoute>
              <CheckoutPage />
            </CustomerProtectedRoute>
          } />
          <Route path="/order-confirmation" element={
            <CustomerProtectedRoute>
              <OrderConfirmation />
            </CustomerProtectedRoute>
          } />
          <Route path="/orders" element={
            <CustomerProtectedRoute>
              <CustomerOrders />
            </CustomerProtectedRoute>
          } />
          <Route path="/profile" element={
            <CustomerProtectedRoute>
              <CustomerProfile />
            </CustomerProtectedRoute>
          } />

          {/* Admin Protected Routes */}
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={
            <AdminProtectedRoute>
              <AdminDashboard />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/products" element={
            <AdminProtectedRoute>
              <AdminProducts />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/categories" element={
            <AdminProtectedRoute>
              <AdminCategories />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/collections" element={
            <AdminProtectedRoute>
              <AdminCollections />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/inventory" element={<Navigate to="/admin/products" replace />} />
          <Route path="/admin/orders" element={
            <AdminProtectedRoute>
              <AdminOrders />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/coupons" element={
            <AdminProtectedRoute>
              <AdminCoupons />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/banners" element={
            <AdminProtectedRoute>
              <AdminBanners />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/media" element={
            <AdminProtectedRoute>
              <AdminMedia />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/users" element={
            <AdminProtectedRoute>
              <AdminUsers />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/activity-logs" element={
            <AdminProtectedRoute>
              <AdminActivityLogs />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/inventory-history" element={
            <AdminProtectedRoute>
              <AdminInventoryHistory />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/settings" element={
            <AdminProtectedRoute>
              <AdminSettings />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/sales" element={
            <AdminProtectedRoute>
              <AdminSalesAnalytics />
            </AdminProtectedRoute>
          } />
          <Route path="/admin/sales-analytics" element={
            <AdminProtectedRoute>
              <AdminSalesAnalytics />
            </AdminProtectedRoute>
          } />

          {/* Old admin POS redirects for retrocompatibility */}
          <Route path="/admin/pos" element={<Navigate to="/pos/billing" replace />} />
          <Route path="/admin/sales-history" element={<Navigate to="/pos/sales" replace />} />
          <Route path="/admin/customers" element={<Navigate to="/pos/customers" replace />} />
          <Route path="/admin/reports" element={<Navigate to="/pos/reports" replace />} />
          <Route path="/admin/closing" element={<Navigate to="/pos/billing" replace />} />

          {/* POS Console Protected Routes */}
          <Route path="/pos" element={<Navigate to="/pos/billing" replace />} />
          <Route path="/pos/billing" element={
            <POSProtectedRoute>
              <OfflineBilling />
            </POSProtectedRoute>
          } />
          <Route path="/pos/sales" element={
            <POSProtectedRoute>
              <SalesHistory />
            </POSProtectedRoute>
          } />
          <Route path="/pos/dashboard" element={
            <POSProtectedRoute>
              <POSDashboard />
            </POSProtectedRoute>
          } />
          <Route path="/pos/customers" element={
            <POSProtectedRoute>
              <Customers />
            </POSProtectedRoute>
          } />
          <Route path="/pos/gst" element={
            <POSProtectedRoute>
              <POSGstTax />
            </POSProtectedRoute>
          } />
          <Route path="/pos/tax" element={<Navigate to="/pos/gst" replace />} />
          <Route path="/pos/reports" element={
            <POSProtectedRoute>
              <Reports />
            </POSProtectedRoute>
          } />
          <Route path="/pos/closing" element={<Navigate to="/pos/billing" replace />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      {!isStaffRoute && <Footer />}
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <StoreProvider>
          <ToastProvider>
            <CartProvider>
              <WishlistProvider>
                <MainAppLayout />
              </WishlistProvider>
            </CartProvider>
          </ToastProvider>
        </StoreProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
