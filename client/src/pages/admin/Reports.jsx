import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import {
  BarChart3,
  TrendingUp,
  ShoppingBag,
  Landmark,
  ArrowUpRight,
  Store,
  Globe,
  Layers,
  ReceiptText,
  CreditCard,
  Banknote,
  Smartphone,
  Tag
} from 'lucide-react';

const Reports = () => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [payments, setPayments] = useState(null);
  const [bestSellers, setBestSellers] = useState([]);
  const [manualSales, setManualSales] = useState(null);

  // Active Tab: 'walkin' (default requested) | 'online' | 'all'
  const [activeTab, setActiveTab] = useState('walkin');

  // Date Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activePreset, setActivePreset] = useState('all');

  const fetchReportsData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await api.get(`/pos/reports?${params.toString()}`);
      if (res.data.success) {
        setStats(res.data.stats);
        setPayments(res.data.paymentsBreakdown);
        setBestSellers(res.data.bestSellers);
        setManualSales(res.data.manualSales);
      }
    } catch (err) {
      toast.showToast('Failed to load sales report metrics', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsData();
  }, [startDate, endDate]);

  const formatDateLocal = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleQuickPreset = (preset) => {
    setActivePreset(preset);
    const today = new Date();
    let start = '';
    let end = formatDateLocal(today);

    if (preset === 'today') {
      start = formatDateLocal(today);
    } else if (preset === 'yesterday') {
      const yes = new Date();
      yes.setDate(today.getDate() - 1);
      start = formatDateLocal(yes);
      end = formatDateLocal(yes);
    } else if (preset === 'week') {
      const week = new Date();
      week.setDate(today.getDate() - 7);
      start = formatDateLocal(week);
    } else if (preset === 'month') {
      const month = new Date();
      month.setDate(today.getDate() - 30);
      start = formatDateLocal(month);
    } else if (preset === 'thisMonth') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      start = formatDateLocal(firstDay);
    } else {
      start = '';
      end = '';
    }

    setStartDate(start);
    setEndDate(end);
  };

  if (loading && !stats) return <Loader size="large" color="gold" />;

  const online = stats?.online || { revenue: 0, count: 0, itemsSold: 0, avgOrderValue: 0 };
  const offline = stats?.offline || { revenue: 0, count: 0, itemsSold: 0, avgBillValue: 0 };
  const combined = stats?.combined || { revenue: 0, count: 0, itemsSold: 0, avgValue: 0 };

  return (
    <div className="space-y-6">
      
      {/* 1. HEADER & DATE CONTROLS */}
      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-playfair text-gray-800 flex items-center gap-2.5">
            <BarChart3 className="text-saree-maroon" /> POS Financial Analytics
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Track Walk-in Counter Sales, Online Website Sales, and Combined Revenue.
          </p>
        </div>

        {/* Date Filter Bar */}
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

          {/* Custom Date Inputs */}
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

      {/* 2. SALES TABS (1. WALK-IN SALES (POS) / 2. ONLINE STORE SALES / 3. ALL SALES (COMBINED)) */}
      <div className="flex border-b border-gray-200 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('walkin')}
          className={`flex items-center gap-2 px-5 py-3 font-bold text-xs uppercase tracking-wider rounded-t-lg transition border-t-2 border-x-2 ${
            activeTab === 'walkin'
              ? 'bg-white border-emerald-500 text-emerald-800 shadow-xs'
              : 'bg-gray-100 border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-200/60'
          }`}
        >
          <Store size={16} className={activeTab === 'walkin' ? 'text-emerald-600' : 'text-gray-400'} />
          <span>Walk-in Sales (POS)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('online')}
          className={`flex items-center gap-2 px-5 py-3 font-bold text-xs uppercase tracking-wider rounded-t-lg transition border-t-2 border-x-2 ${
            activeTab === 'online'
              ? 'bg-white border-blue-500 text-blue-800 shadow-xs'
              : 'bg-gray-100 border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-200/60'
          }`}
        >
          <Globe size={16} className={activeTab === 'online' ? 'text-blue-600' : 'text-gray-400'} />
          <span>Online Store Sales</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`flex items-center gap-2 px-5 py-3 font-bold text-xs uppercase tracking-wider rounded-t-lg transition border-t-2 border-x-2 ${
            activeTab === 'all'
              ? 'bg-white border-saree-gold text-saree-maroon shadow-xs'
              : 'bg-gray-100 border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-200/60'
          }`}
        >
          <Layers size={16} className={activeTab === 'all' ? 'text-saree-gold' : 'text-gray-400'} />
          <span>All Sales (Combined)</span>
        </button>
      </div>

      {/* 3. METRIC CARDS BASED ON ACTIVE TAB */}
      {activeTab === 'all' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-fade-in">
          {/* Total Sales */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Store Sales</span>
              <h3 className="text-2xl font-bold text-saree-maroon">₹{combined.revenue.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-500">Combined Online + Walk-in</p>
            </div>
            <span className="p-3 bg-saree-maroon/10 text-saree-maroon rounded-full"><TrendingUp size={22} /></span>
          </div>

          {/* Online Sales Share */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Online Sales</span>
              <h3 className="text-2xl font-bold text-blue-600">₹{online.revenue.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-500">{online.count} orders ({online.itemsSold} units)</p>
            </div>
            <span className="p-3 bg-blue-50 text-blue-600 rounded-full"><Globe size={22} /></span>
          </div>

          {/* Offline Sales Share */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Walk-in Sales</span>
              <h3 className="text-2xl font-bold text-emerald-600">₹{offline.revenue.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-500">{offline.count} bills ({offline.itemsSold} units)</p>
            </div>
            <span className="p-3 bg-emerald-50 text-emerald-600 rounded-full"><Store size={22} /></span>
          </div>

          {/* Total Transactions & Avg */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Orders / Bills</span>
              <h3 className="text-2xl font-bold text-gray-800">{combined.count}</h3>
              <p className="text-[10px] text-gray-500">Avg Value: ₹{combined.avgValue.toLocaleString()}</p>
            </div>
            <span className="p-3 bg-saree-gold/10 text-saree-gold rounded-full"><ReceiptText size={22} /></span>
          </div>
        </div>
      )}

      {activeTab === 'walkin' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-fade-in">
          {/* Walk-in Total Sales */}
          <div className="bg-white border-l-4 border-emerald-500 p-5 rounded-lg shadow-sm bg-white flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Walk-in Sales</span>
              <h3 className="text-2xl font-bold text-emerald-700">₹{offline.revenue.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-500">POS physical counter only</p>
            </div>
            <span className="p-3 bg-emerald-50 text-emerald-600 rounded-full"><Store size={22} /></span>
          </div>

          {/* Walk-in Bills */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Number of Walk-in Bills</span>
              <h3 className="text-2xl font-bold text-gray-800">{offline.count}</h3>
              <p className="text-[10px] text-gray-500">Counter receipts generated</p>
            </div>
            <span className="p-3 bg-emerald-50 text-emerald-600 rounded-full"><ReceiptText size={22} /></span>
          </div>

          {/* Walk-in Items Sold */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Items Sold</span>
              <h3 className="text-2xl font-bold text-gray-800">{offline.itemsSold} Units</h3>
              <p className="text-[10px] text-gray-500">Sarees sold at store</p>
            </div>
            <span className="p-3 bg-saree-gold/10 text-saree-gold rounded-full"><ShoppingBag size={22} /></span>
          </div>

          {/* Average Bill Value */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Average Bill Value</span>
              <h3 className="text-2xl font-bold text-emerald-700">₹{offline.avgBillValue.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-500">Per walk-in counter bill</p>
            </div>
            <span className="p-3 bg-emerald-50 text-emerald-600 rounded-full"><TrendingUp size={22} /></span>
          </div>
        </div>
      )}

      {activeTab === 'online' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-fade-in">
          {/* Online Total Sales */}
          <div className="bg-white border-l-4 border-blue-500 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Total Online Sales</span>
              <h3 className="text-2xl font-bold text-blue-700">₹{online.revenue.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-500">Customer website orders only</p>
            </div>
            <span className="p-3 bg-blue-50 text-blue-600 rounded-full"><Globe size={22} /></span>
          </div>

          {/* Online Orders */}
          <div className="bg-white border border-gray-100 p-5 rounded-lg shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Online Orders</span>
              <h3 className="text-2xl font-bold text-gray-800">{online.count}</h3>
              <p className="text-[10px] text-gray-500">Digital orders placed</p>
            </div>
            <span className="p-3 bg-blue-50 text-blue-600 rounded-full"><ReceiptText size={22} /></span>
          </div>

          {/* Online Items Sold */}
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
              <p className="text-[10px] text-gray-500">Per website order</p>
            </div>
            <span className="p-3 bg-blue-50 text-blue-600 rounded-full"><TrendingUp size={22} /></span>
          </div>
        </div>
      )}

      {/* 4. SOURCE BREAKDOWN & PAYMENT METHODS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Sales Source Breakdown Card */}
        <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-saree-maroon uppercase tracking-wider border-b pb-3 flex items-center gap-2">
            <Layers size={16} /> Sales Source Breakdown
          </h3>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
              <span className="text-[10px] font-bold uppercase text-blue-700 block">Online</span>
              <span className="text-base font-bold text-blue-900 block mt-1">₹{online.revenue.toLocaleString()}</span>
              <span className="text-[9px] text-blue-600 block mt-0.5">{online.count} orders</span>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">Walk-in</span>
              <span className="text-base font-bold text-emerald-900 block mt-1">₹{offline.revenue.toLocaleString()}</span>
              <span className="text-[9px] text-emerald-600 block mt-0.5">{offline.count} bills</span>
            </div>
            <div className="p-3 rounded-lg bg-saree-cream/30 border border-saree-goldLight/40">
              <span className="text-[10px] font-bold uppercase text-saree-maroon block">Combined</span>
              <span className="text-base font-bold text-gray-900 block mt-1">₹{combined.revenue.toLocaleString()}</span>
              <span className="text-[9px] text-gray-500 block mt-0.5">{combined.count} total</span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {/* Online Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-gray-700 flex items-center gap-1.5">
                  <Globe size={14} className="text-blue-500" /> Online Customer Website
                </span>
                <span className="text-gray-900">
                  ₹{online.revenue.toLocaleString()} ({combined.revenue > 0 ? Math.round((online.revenue / combined.revenue) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-blue-500 h-full transition-all duration-500"
                  style={{ width: `${combined.revenue > 0 ? (online.revenue / combined.revenue) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Offline Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-gray-700 flex items-center gap-1.5">
                  <Store size={14} className="text-emerald-500" /> Walk-in Physical POS
                </span>
                <span className="text-gray-900">
                  ₹{offline.revenue.toLocaleString()} ({combined.revenue > 0 ? Math.round((offline.revenue / combined.revenue) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${combined.revenue > 0 ? (offline.revenue / combined.revenue) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Payment Methods Breakdown (Strictly follows selected sales tab & date range) */}
        <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b pb-3">
            <h3 className="text-sm font-bold text-saree-maroon uppercase tracking-wider flex items-center gap-2">
              <Landmark size={16} /> Payment Methods Distribution
            </h3>
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
              activeTab === 'walkin'
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : activeTab === 'online'
                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                : 'bg-gray-100 text-gray-700 border border-gray-200'
            }`}>
              {activeTab === 'walkin' && 'Walk-in (POS) Only'}
              {activeTab === 'online' && 'Online Store Only'}
              {activeTab === 'all' && 'Combined Sales'}
            </span>
          </div>
          
          {payments ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(() => {
                const targetPayments = activeTab === 'walkin'
                  ? (payments.walkin || payments.offline || {})
                  : activeTab === 'online'
                  ? (payments.online || {})
                  : (payments.all || payments || {});

                const sixMethods = [
                  { key: 'Cash', label: 'Cash', icon: Banknote, color: 'text-emerald-600' },
                  { key: 'UPI', label: 'UPI', icon: Smartphone, color: 'text-blue-600' },
                  { key: 'Card', label: 'Card', icon: CreditCard, color: 'text-purple-600' },
                  { key: 'Razorpay', label: 'Razorpay', icon: Globe, color: 'text-indigo-600' },
                  { key: 'COD', label: 'COD', icon: ReceiptText, color: 'text-amber-600' },
                  { key: 'Other', label: 'Other', icon: Landmark, color: 'text-gray-600' }
                ];

                return sixMethods.map(({ key, label, icon: Icon, color }) => {
                  const val = targetPayments[key] || 0;
                  return (
                    <div key={key} className="bg-gray-50 p-3.5 rounded-lg border border-gray-100 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 text-gray-500 text-[10px] font-bold uppercase">
                        <Icon size={14} className={color} />
                        <span>{label}</span>
                      </div>
                      <span className="text-sm font-bold text-gray-800 mt-2">
                        ₹{val.toLocaleString()}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic text-center py-10">No payments logged in this range.</p>
          )}
        </div>

        {/* Top Performing Sarees (Strictly follows selected sales tab & date range) */}
        <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm space-y-4 lg:col-span-2">
          <div className="flex justify-between items-center border-b pb-3">
            <h3 className="text-sm font-bold text-saree-maroon uppercase tracking-wider">
              Top Performing Sarees & Products
            </h3>
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
              activeTab === 'walkin'
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : activeTab === 'online'
                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                : 'bg-gray-100 text-gray-700 border border-gray-200'
            }`}>
              {activeTab === 'walkin' && 'Walk-in (POS) Products Only'}
              {activeTab === 'online' && 'Online Store Products Only'}
              {activeTab === 'all' && 'Combined Store Products'}
            </span>
          </div>

          {(() => {
            const currentBestSellers = Array.isArray(bestSellers)
              ? bestSellers
              : activeTab === 'walkin'
              ? (bestSellers?.walkin || bestSellers?.offline || [])
              : activeTab === 'online'
              ? (bestSellers?.online || [])
              : (bestSellers?.all || []);

            if (!currentBestSellers || currentBestSellers.length === 0) {
              return (
                <p className="text-xs text-gray-400 italic text-center py-10">
                  No items sold in this channel for the selected date range.
                </p>
              );
            }

            const totalProductsRevenue = currentBestSellers.reduce((acc, it) => acc + (it.totalSales || 0), 0);
            const totalUnits = currentBestSellers.reduce((acc, it) => acc + (it.quantitySold || 0), 0);

            return (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b text-saree-maroon uppercase font-bold tracking-wider">
                      <th className="py-2.5">Saree Description / SKU</th>
                      <th className="py-2.5 text-center">Units Sold</th>
                      <th className="py-2.5 text-right">Product Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-gray-700 font-semibold">
                    {currentBestSellers.map((item) => (
                      <tr key={item._id} className="hover:bg-gray-50/50">
                        <td className="py-3">
                          <span className="font-bold text-gray-900 block">{item.name}</span>
                          <span className="text-[10px] text-gray-400 font-normal">SKU: {item.sku}</span>
                        </td>
                        <td className="py-3 text-center text-gray-800 font-bold">
                          {item.quantitySold} Saree(s)
                        </td>
                        <td className="py-3 text-right font-bold text-saree-maroon">
                          ₹{item.totalSales.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-gray-200 bg-saree-cream/30 text-saree-maroon font-extrabold text-xs">
                    <tr>
                      <td className="py-3.5 uppercase tracking-wider">
                        Total {activeTab === 'walkin' ? 'Walk-in' : activeTab === 'online' ? 'Online Store' : 'Combined'} Product Sales
                      </td>
                      <td className="py-3.5 text-center text-gray-800 font-bold">
                        {totalUnits} Saree(s)
                      </td>
                      <td className="py-3.5 text-right text-sm font-extrabold text-saree-maroon">
                        ₹{totalProductsRevenue.toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            );
          })()}
        </div>

        {/* Quick / Manual Saree Sales Analytics Breakdown */}
        {manualSales && manualSales.bySareeType && manualSales.bySareeType.length > 0 && (
          <div className="bg-white border border-amber-200 p-6 rounded-lg shadow-sm space-y-4 lg:col-span-2">
            <div className="flex justify-between items-center border-b border-amber-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <Tag size={15} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                    Quick / Manual Saree Sales by Type
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Sarees sold at counter without inventory SKU registration
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                  Total Manual Revenue: ₹{Number(manualSales.totalRevenue || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-full">
                  {manualSales.totalUnits || 0} Units
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {manualSales.bySareeType.map((m) => (
                <div key={m.sareeType} className="bg-amber-50/40 border border-amber-200 p-3.5 rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-gray-900">{m.sareeType}</h4>
                    <p className="text-[10px] text-gray-500 font-medium">{m.quantitySold} saree(s) sold</p>
                  </div>
                  <span className="text-sm font-bold text-amber-800 font-sans">
                    ₹{Number(m.totalRevenue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

    </div>
  );
};

export default Reports;
