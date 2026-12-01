import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatTime } from '../../utils/dateHelper';
import {
  TrendingUp,
  Globe,
  ReceiptText,
  ShoppingBag,
  Download,
  Calendar,
  Search,
  Filter,
  CheckCircle,
  Clock,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

// Helper for channel-aware customer info resolution
const getCustomerDisplay = (order) => {
  if (!order) return { name: 'Walk-in Customer', contact: '', isGuest: false };

  const isOnline = order.source === 'online' || (!order.source && !order.cashier && !order.orderNumber?.startsWith('GS-OFF-') && !order.orderNumber?.startsWith('GS-POS-') && !order.orderNumber?.match(/^\d{6}-\d{5}$/));

  if (isOnline) {
    const name = order.user?.name || (order.customerName && order.customerName !== 'Walk-in Customer' ? order.customerName : null);
    const email = order.user?.email || order.customerEmail || '';
    const phone = order.user?.phone || order.customerPhone || '';

    if (name) {
      return {
        name,
        contact: email || phone || '',
        isGuest: false
      };
    }
    return {
      name: 'Guest Customer',
      contact: email || phone || '',
      isGuest: true
    };
  } else {
    // Offline POS Walk-in Sale
    const name = order.customerName && order.customerName !== 'Walk-in Customer'
      ? order.customerName
      : (order.user?.name || 'Walk-in Customer');
    const phone = order.customerPhone || order.user?.phone || '';

    return {
      name,
      contact: phone,
      isGuest: false
    };
  }
};

const AdminSalesAnalytics = () => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Date Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activePreset, setActivePreset] = useState('all');

  const fetchSalesData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await api.get(`/pos/reports?${params.toString()}`);
      if (res.data.success) {
        setStats(res.data.stats);
      }
    } catch (err) {
      toast.showToast('Failed to load sales analytics data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchFilteredOrders = async () => {
    setOrdersLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('source', 'online'); // ONLY online website orders
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      params.append('limit', '15');

      const res = await api.get(`/pos/sales?${params.toString()}`);
      if (res.data.success) {
        setRecentOrders(res.data.sales);
      }
    } catch (err) {
      console.error('Failed to load filtered orders', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    fetchSalesData();
  }, [startDate, endDate]);

  useEffect(() => {
    fetchFilteredOrders();
  }, [startDate, endDate]);

  const handleQuickPreset = (preset) => {
    setActivePreset(preset);
    const today = new Date();
    let start = '';
    let end = today.toISOString().split('T')[0];

    if (preset === 'today') {
      start = today.toISOString().split('T')[0];
    } else if (preset === 'yesterday') {
      const yes = new Date();
      yes.setDate(today.getDate() - 1);
      start = yes.toISOString().split('T')[0];
      end = yes.toISOString().split('T')[0];
    } else if (preset === 'week') {
      const week = new Date();
      week.setDate(today.getDate() - 7);
      start = week.toISOString().split('T')[0];
    } else if (preset === 'month') {
      const month = new Date();
      month.setDate(today.getDate() - 30);
      start = month.toISOString().split('T')[0];
    } else if (preset === 'thisMonth') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      start = firstDay.toISOString().split('T')[0];
    } else {
      start = '';
      end = '';
    }

    setStartDate(start);
    setEndDate(end);
  };

  const online = stats?.online || { revenue: 0, count: 0, itemsSold: 0, avgOrderValue: 0 };

  if (loading && !stats) return <Loader size="large" color="gold" />;

  return (
    <div className="space-y-6">
      
      {/* 1. HEADER & DATE RANGE FILTER */}
      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800 flex items-center gap-2.5">
            <TrendingUp className="text-saree-maroon" /> Sales Analytics
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Real-time analytics and orders generated strictly through the online customer website.
          </p>
        </div>

        {/* Date Filter Controls */}
        <div className="flex flex-wrap gap-1.5 items-center bg-white p-2 rounded-lg border border-gray-200 shadow-xs">
          <button
            type="button"
            onClick={() => handleQuickPreset('today')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
              activePreset === 'today' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => handleQuickPreset('yesterday')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
              activePreset === 'yesterday' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Yesterday
          </button>
          <button
            type="button"
            onClick={() => handleQuickPreset('week')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
              activePreset === 'week' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            7 Days
          </button>
          <button
            type="button"
            onClick={() => handleQuickPreset('month')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
              activePreset === 'month' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            30 Days
          </button>
          <button
            type="button"
            onClick={() => handleQuickPreset('thisMonth')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
              activePreset === 'thisMonth' ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => handleQuickPreset('all')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
              activePreset === 'all' && !startDate ? 'bg-saree-maroon text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            All Time
          </button>

          <div className="h-4 w-px bg-gray-300 mx-1 hidden sm:block" />

          {/* Custom Date Pickers */}
          <input
            type="date"
            className="bg-[#FFFDF9] border border-saree-goldLight rounded p-1 text-xs focus:outline-none"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setActivePreset('custom'); }}
          />
          <span className="text-[10px] text-gray-400">to</span>
          <input
            type="date"
            className="bg-[#FFFDF9] border border-saree-goldLight rounded p-1 text-xs focus:outline-none"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setActivePreset('custom'); }}
          />
        </div>
      </div>

      {/* 2. ONLINE STORE SALES METRICS CARDS */}
      <div className="space-y-6 animate-fade-in">
        <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-lg text-xs text-blue-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe size={18} className="text-blue-600 flex-shrink-0" />
            <span>Showing <strong>ONLY</strong> sales and orders generated through the customer website. POS/Counter transactions are excluded.</span>
          </div>
          <Link to="/admin/orders" className="text-blue-700 font-bold hover:underline flex items-center gap-1 flex-shrink-0">
            <span>View All Orders</span>
            <ChevronRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Total Online Sales */}
          <div className="bg-white border-l-4 border-blue-500 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Online Sales</span>
              <h3 className="text-2xl font-bold text-blue-700">₹{online.revenue.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-500">Website e-commerce revenue</p>
            </div>
            <span className="p-3 bg-blue-50 text-blue-600 rounded-full"><Globe size={22} /></span>
          </div>

          {/* Online Orders */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Online Orders</span>
              <h3 className="text-2xl font-bold text-gray-800">{online.count}</h3>
              <p className="text-[10px] text-gray-500">Completed website orders</p>
            </div>
            <span className="p-3 bg-blue-50 text-blue-600 rounded-full"><ReceiptText size={22} /></span>
          </div>

          {/* Items Sold */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Items Sold</span>
              <h3 className="text-2xl font-bold text-gray-800">{online.itemsSold} Units</h3>
              <p className="text-[10px] text-gray-500">Sarees ordered online</p>
            </div>
            <span className="p-3 bg-saree-gold/10 text-saree-gold rounded-full"><ShoppingBag size={22} /></span>
          </div>

          {/* Average Online Order Value */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Average Order Value</span>
              <h3 className="text-2xl font-bold text-blue-700">₹{online.avgOrderValue.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-500">Avg ticket size per online cart</p>
            </div>
            <span className="p-3 bg-blue-50 text-blue-600 rounded-full"><TrendingUp size={22} /></span>
          </div>
        </div>
      </div>

      {/* 3. RECENT ONLINE STORE ORDERS TABLE */}
      <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-sm font-bold text-saree-maroon uppercase tracking-wider">
            Online Store Orders Log
          </h3>
          <span className="text-xs text-gray-400 font-semibold">
            Showing latest {recentOrders.length} records
          </span>
        </div>

        {ordersLoading ? (
          <div className="py-12 flex justify-center"><Loader size="medium" /></div>
        ) : recentOrders.length === 0 ? (
          <p className="text-xs text-gray-400 italic text-center py-12">No online orders recorded in this selection.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-gray-50 text-[10px] text-saree-maroon uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-5 py-3.5 border-b">Date / Time</th>
                  <th className="px-5 py-3.5 border-b">Order No</th>
                  <th className="px-5 py-3.5 border-b">Customer Details</th>
                  <th className="px-5 py-3.5 border-b">Payment</th>
                  <th className="px-5 py-3.5 border-b">Status</th>
                  <th className="px-5 py-3.5 border-b text-right">Grand Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {recentOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-gray-50/50">
                    <td className="px-5 py-3 text-gray-500 whitespace-nowrap">
                      {formatDate(order.createdAt)}{' '}
                      <span className="text-[10px] text-gray-400 block">
                        {formatTime(order.createdAt)}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-bold text-gray-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-5 py-3">
                      {(() => {
                        const cust = getCustomerDisplay(order);
                        return (
                          <div>
                            <p className={`font-semibold ${cust.isGuest ? 'text-gray-500 italic' : 'text-gray-800'}`}>
                              {cust.name}
                            </p>
                            {cust.contact && (
                              <p className="text-[10px] text-gray-400 mt-0.5">{cust.contact}</p>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-semibold text-gray-700">{order.paymentMethod}</span>
                      <span className={`block text-[9px] font-bold ${order.paymentStatus === 'Paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full ${
                        order.orderStatus === 'Completed' || order.orderStatus === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : order.orderStatus === 'Cancelled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-bold text-saree-maroon text-sm whitespace-nowrap">
                      ₹{order.totalAmount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminSalesAnalytics;
