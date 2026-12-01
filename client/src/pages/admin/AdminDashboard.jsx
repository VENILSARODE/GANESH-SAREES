import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/dateHelper';
import { Link } from 'react-router-dom';
import { DollarSign, ClipboardList, Shirt, Users, AlertTriangle, ArrowUpRight } from 'lucide-react';

const AdminDashboard = () => {
  const toast = useToast();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await api.get('/dashboard/metrics');
        if (res.data.success) {
          setMetrics(res.data.metrics);
        }
      } catch (err) {
        toast.showToast('Failed to load dashboard metrics', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading) return <Loader size="large" color="gold" />;
  if (!metrics) return <div className="text-center py-10 font-bold text-gray-500">Failed to render dashboard analytics.</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-playfair text-gray-800">Dashboard Metrics</h1>
        <p className="text-xs text-gray-500 mt-1">Real-time performance metrics and inventory status.</p>
      </div>

      {/* 1. Metrics Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Combined Revenue with Source Breakdown */}
        <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Combined Total Revenue</span>
            <span className="text-2xl font-bold text-saree-maroon mt-1 block">₹{metrics.totalRevenue.toLocaleString('en-IN')}</span>
            <div className="flex items-center gap-2 mt-1 text-[10px]">
              <span className="text-blue-600 font-semibold">Online: ₹{(metrics.onlineRevenue || 0).toLocaleString('en-IN')}</span>
              <span className="text-gray-300">|</span>
              <span className="text-emerald-600 font-semibold">Walk-in: ₹{(metrics.offlineRevenue || 0).toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div className="p-3 bg-saree-maroon/10 text-saree-maroon rounded-full flex-shrink-0">
            <DollarSign size={24} />
          </div>
        </div>

        {/* Combined Orders */}
        <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Total Orders (Combined)</span>
            <span className="text-2xl font-bold text-gray-800 mt-1 block">{metrics.totalOrders}</span>
            <div className="flex items-center gap-2 mt-1 text-[10px]">
              <span className="text-blue-600 font-semibold">Online: {metrics.onlineOrdersCount || 0}</span>
              <span className="text-gray-300">|</span>
              <span className="text-emerald-600 font-semibold">Walk-in: {metrics.offlineOrdersCount || 0}</span>
            </div>
          </div>
          <div className="p-3 bg-blue-50 text-blue-500 rounded-full flex-shrink-0">
            <ClipboardList size={24} />
          </div>
        </div>

        {/* Products */}
        <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Products Count</span>
            <span className="text-2xl font-bold text-gray-800 mt-1 block">{metrics.totalProducts}</span>
          </div>
          <div className="p-3 bg-saree-goldLight/30 text-saree-gold rounded-full">
            <Shirt size={24} />
          </div>
        </div>

        {/* Customers */}
        <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Total Customers</span>
            <span className="text-2xl font-bold text-gray-800 mt-1 block">{metrics.totalCustomers}</span>
          </div>
          <div className="p-3 bg-green-50 text-green-500 rounded-full">
            <Users size={24} />
          </div>
        </div>

      </div>

      {/* 2. Warnings row */}
      {(metrics.lowStockCount > 0 || metrics.outOfStockCount > 0) && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded flex items-start gap-3">
          <AlertTriangle className="text-amber-500 flex-shrink-0 mt-0.5" size={20} />
          <div className="text-xs text-amber-800 space-y-1">
            <p className="font-bold">Inventory Warnings Detected!</p>
            <p>You have <span className="font-bold">{metrics.outOfStockCount} items completely out of stock</span> and <span className="font-bold">{metrics.lowStockCount} items running low on stock</span>.</p>
            <Link to="/admin/inventory" className="underline font-semibold flex items-center gap-0.5 mt-1 hover:text-amber-950">
              Update Stock Quantities <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {/* 3. Tables: Recent Orders & Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Recent Orders List */}
        <div className="bg-white border border-gray-100 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-gray-100 pb-3">
            <h3 className="font-playfair text-base font-bold text-gray-800">Recent Orders</h3>
            <Link to="/admin/orders" className="text-xs font-semibold text-saree-maroon hover:underline">View All</Link>
          </div>

          <div className="space-y-4">
            {metrics.recentOrders.length === 0 ? (
              <p className="text-xs text-gray-400 italic text-center py-6">No orders placed yet.</p>
            ) : (
              metrics.recentOrders.map(ord => (
                <div key={ord._id} className="flex justify-between items-center text-xs border-b border-gray-50 pb-3 last:border-b-0 last:pb-0">
                  <div>
                    <p className="font-bold text-gray-800">{ord.orderNumber}</p>
                    <p className="text-gray-400 mt-0.5">{ord.user?.name || 'Guest'} &bull; {formatDate(ord.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-saree-maroon">₹{ord.totalAmount.toLocaleString('en-IN')}</p>
                    <span className="text-[9px] uppercase font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded mt-1 inline-block">
                      {ord.orderStatus}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Best Selling Products */}
        <div className="bg-white border border-gray-100 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-gray-100 pb-3">
            <h3 className="font-playfair text-base font-bold text-gray-800">Best Sellers (Top 5)</h3>
          </div>

          <div className="space-y-4">
            {metrics.bestSellers.length === 0 ? (
              <p className="text-xs text-gray-400 italic text-center py-6">No sales recorded yet.</p>
            ) : (
              metrics.bestSellers.map(best => (
                <div key={best._id} className="flex items-center gap-3 border-b border-gray-50 pb-3 last:border-b-0 last:pb-0 text-xs">
                  <img
                    src={best.coverImage}
                    alt=""
                    className="w-10 h-14 object-cover rounded bg-gray-50 flex-shrink-0"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=100&q=80';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-800 truncate">{best.name}</h4>
                    <p className="text-gray-400 mt-0.5">SKU: {best.sku} &bull; Sold: <span className="font-bold text-gray-800">{best.quantitySold} units</span></p>
                  </div>
                  <span className="font-bold text-saree-emerald text-right">₹{best.totalSalesValue.toLocaleString('en-IN')}</span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

export default AdminDashboard;
