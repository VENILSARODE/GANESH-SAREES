import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { formatAmount } from '../../utils/numberHelper';
import { formatDate, formatTime } from '../../utils/dateHelper';
import {
  TrendingUp,
  ReceiptText,
  ShoppingBag,
  CreditCard,
  Banknote,
  Smartphone,
  Coins,
  Calendar,
  ArrowUpRight,
  BarChart3,
  PieChart,
  Store,
  Clock,
  Sparkles,
  RefreshCw,
  Plus,
  ChevronRight,
  Filter,
  CheckCircle2,
  Layers,
  Award,
  ArrowDownRight
} from 'lucide-react';

const POSDashboard = () => {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
  const [payments, setPayments] = useState(null);
  const [bestSellers, setBestSellers] = useState([]);
  const [trends, setTrends] = useState([]);
  const [manualSales, setManualSales] = useState(null);
  const [recentSales, setRecentSales] = useState([]);

  // Date Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activePreset, setActivePreset] = useState('all');

  // Chart Metric Tab: 'revenue' | 'bills' | 'units'
  const [chartMetric, setChartMetric] = useState('revenue');
  // Hovered Bar State for Tooltip
  const [hoveredBarIndex, setHoveredBarIndex] = useState(null);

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

  const fetchDashboardData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      // 1. Fetch Aggregated Reports (Offline stats, payments, trends, best sellers)
      const res = await api.get(`/pos/reports?${params.toString()}`);
      if (res.data.success) {
        setStats(res.data.stats);
        setPayments(res.data.paymentsBreakdown);
        setBestSellers(res.data.bestSellers?.offline || res.data.bestSellers?.walkin || []);
        setTrends(res.data.trends || []);
        setManualSales(res.data.manualSales);
      }

      // 2. Fetch Recent Offline Bills
      const salesParams = new URLSearchParams();
      salesParams.append('source', 'offline');
      salesParams.append('limit', '8');
      if (startDate) salesParams.append('startDate', startDate);
      if (endDate) salesParams.append('endDate', endDate);

      const salesRes = await api.get(`/pos/sales?${salesParams.toString()}`);
      if (salesRes.data.success) {
        setRecentSales(salesRes.data.sales || []);
      }
    } catch (err) {
      toast.showToast('Failed to load offline billing analytics', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [startDate, endDate]);

  // Offline stats resolution
  const offlineStats = stats?.offline || {
    revenue: 0,
    grossProductRevenue: 0,
    productRevenue: 0,
    discount: 0,
    count: 0,
    itemsSold: 0,
    avgBillValue: 0
  };

  const offlinePayments = payments?.offline || payments?.walkin || {
    Cash: 0,
    UPI: 0,
    Card: 0,
    Other: 0
  };

  const cashAmount = offlinePayments.Cash || 0;
  const upiAmount = offlinePayments.UPI || 0;
  const cardAmount = offlinePayments.Card || 0;
  const digitalAmount = upiAmount + cardAmount + (offlinePayments.Razorpay || 0);
  const otherAmount = (offlinePayments.Other || 0) + (offlinePayments.COD || 0);
  const totalLoggedPayments = cashAmount + digitalAmount + otherAmount || (offlineStats.revenue || 1);

  const cashPct = Math.round((cashAmount / totalLoggedPayments) * 100) || 0;
  const digitalPct = Math.round((digitalAmount / totalLoggedPayments) * 100) || 0;
  const otherPct = Math.max(0, 100 - cashPct - digitalPct);

  // Peak Hours calculation from recent sales
  const timeOfDayDistribution = useMemo(() => {
    const buckets = {
      morning: { label: 'Morning (10AM - 1PM)', count: 0, revenue: 0 },
      afternoon: { label: 'Afternoon (1PM - 5PM)', count: 0, revenue: 0 },
      evening: { label: 'Evening (5PM - 9PM)', count: 0, revenue: 0 },
      night: { label: 'Night (9PM+)', count: 0, revenue: 0 }
    };

    if (!recentSales || recentSales.length === 0) return buckets;

    recentSales.forEach(order => {
      const d = new Date(order.createdAt);
      const hours = d.getHours();
      const amt = order.totalAmount || 0;

      if (hours >= 10 && hours < 13) {
        buckets.morning.count += 1;
        buckets.morning.revenue += amt;
      } else if (hours >= 13 && hours < 17) {
        buckets.afternoon.count += 1;
        buckets.afternoon.revenue += amt;
      } else if (hours >= 17 && hours < 21) {
        buckets.evening.count += 1;
        buckets.evening.revenue += amt;
      } else {
        buckets.night.count += 1;
        buckets.night.revenue += amt;
      }
    });

    return buckets;
  }, [recentSales]);

  // Filter trends to only walkin data with non-zero or within range
  const chartTrends = useMemo(() => {
    if (!trends || trends.length === 0) return [];
    return trends.map(t => ({
      date: t.date,
      label: t.label,
      revenue: t.walkinRevenue || 0,
      bills: t.walkinOrders || 0,
      units: t.walkinUnits || 0
    }));
  }, [trends]);

  // Max value in chart for scale
  const maxChartValue = useMemo(() => {
    if (chartTrends.length === 0) return 100;
    const vals = chartTrends.map(t => {
      if (chartMetric === 'bills') return t.bills;
      if (chartMetric === 'units') return t.units;
      return t.revenue;
    });
    const max = Math.max(...vals);
    return max > 0 ? max : 100;
  }, [chartTrends, chartMetric]);

  // Best day for badge
  const peakDay = useMemo(() => {
    if (chartTrends.length === 0) return null;
    let best = chartTrends[0];
    chartTrends.forEach(t => {
      if (t.revenue > best.revenue) best = t;
    });
    return best.revenue > 0 ? best : null;
  }, [chartTrends]);

  // Donut chart math: radius = 50, circumference = 2 * PI * 50 = 314.16
  const donutRadius = 50;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const cashStroke = (cashPct / 100) * donutCircumference;
  const digitalStroke = (digitalPct / 100) * donutCircumference;
  const otherStroke = (otherPct / 100) * donutCircumference;

  if (loading && !stats) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8">
        <Loader size="large" color="gold" />
        <p className="mt-4 text-xs font-semibold text-gray-500 uppercase tracking-widest animate-pulse">
          Loading Offline Sales Analytics...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 select-none">
      
      {/* ========================================================================= */}
      {/* 1. HEADER SECTION & CONTROLS                                             */}
      {/* ========================================================================= */}
      <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-saree-maroon/10 text-saree-maroon flex items-center justify-center flex-shrink-0">
              <BarChart3 size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold font-playfair text-gray-900 leading-tight">
                  Offline Billing Dashboard
                </h1>
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Counter Active
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Comprehensive sales analytics, revenue trends, and payment breakdowns for in-store walk-in sales.
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls: Refresh & New Bill */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 transition shadow-2xs cursor-pointer active:scale-95"
            title="Refresh analytics data"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin text-saree-maroon' : 'text-gray-500'} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <Link
            to="/pos/billing"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-saree-maroon hover:bg-saree-gold hover:text-saree-charcoal transition shadow-md shadow-saree-maroon/10 tracking-wide cursor-pointer active:scale-95"
          >
            <Plus size={16} />
            <span>NEW BILL</span>
          </Link>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. DATE FILTER PRESET BAR & CUSTOM PICKERS                                */}
      {/* ========================================================================= */}
      <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Quick Date Range Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mr-1 flex items-center gap-1">
            <Filter size={13} /> Filter:
          </span>
          {[
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'week', label: 'Last 7 Days' },
            { id: 'thisMonth', label: 'This Month' },
            { id: 'month', label: 'Last 30 Days' },
          ].map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleQuickPreset(preset.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activePreset === preset.id
                  ? 'bg-saree-maroon text-white font-bold shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Custom Start / End Dates */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1 text-xs text-gray-700">
            <Calendar size={13} className="text-gray-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setActivePreset('custom');
                setStartDate(e.target.value);
              }}
              className="bg-transparent border-none text-xs font-medium text-gray-700 focus:outline-none cursor-pointer"
            />
            <span className="text-gray-400 text-xs font-bold">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setActivePreset('custom');
                setEndDate(e.target.value);
              }}
              className="bg-transparent border-none text-xs font-medium text-gray-700 focus:outline-none cursor-pointer"
            />
          </div>

          {(startDate || endDate) && (
            <button
              onClick={() => handleQuickPreset('all')}
              className="text-[11px] font-bold text-saree-maroon hover:underline px-2 py-1 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. CORE KPI CARDS (Walk-in Performance Metrics)                           */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Offline Revenue */}
        <div className="bg-white border-l-4 border-saree-maroon border-gray-200/80 p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[11px] uppercase font-bold text-gray-400 tracking-wider block">
                Total Offline Revenue
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                ₹{formatAmount(offlineStats.revenue)}
              </h3>
              <p className="text-[11px] text-gray-500 font-medium">
                Gross: ₹{formatAmount(offlineStats.grossProductRevenue || offlineStats.revenue)} &bull; Disc: ₹{formatAmount(offlineStats.discount)}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-saree-maroon/10 text-saree-maroon flex items-center justify-center flex-shrink-0 group-hover:bg-saree-maroon group-hover:text-white transition-colors duration-200">
              <Store size={22} />
            </div>
          </div>
        </div>

        {/* Card 2: Offline Bills Count */}
        <div className="bg-white border-l-4 border-emerald-500 border-gray-200/80 p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[11px] uppercase font-bold text-gray-400 tracking-wider block">
                Total Bills Printed
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                {offlineStats.count} <span className="text-sm font-semibold text-gray-500">Bills</span>
              </h3>
              <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                <CheckCircle2 size={12} />
                {offlineStats.count > 0 ? (offlineStats.itemsSold / offlineStats.count).toFixed(1) : 0} items avg per customer
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-200">
              <ReceiptText size={22} />
            </div>
          </div>
        </div>

        {/* Card 3: Average Bill Value */}
        <div className="bg-white border-l-4 border-saree-gold border-gray-200/80 p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[11px] uppercase font-bold text-gray-400 tracking-wider block">
                Avg Bill Value (ABV)
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                ₹{formatAmount(offlineStats.avgBillValue)}
              </h3>
              <p className="text-[11px] text-gray-500 font-medium">
                Average counter customer spend
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-saree-gold/15 text-saree-gold flex items-center justify-center flex-shrink-0 group-hover:bg-saree-gold group-hover:text-white transition-colors duration-200">
              <TrendingUp size={22} />
            </div>
          </div>
        </div>

        {/* Card 4: Total Sarees Sold */}
        <div className="bg-white border-l-4 border-indigo-500 border-gray-200/80 p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[11px] uppercase font-bold text-gray-400 tracking-wider block">
                Sarees Sold
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                {offlineStats.itemsSold} <span className="text-sm font-semibold text-gray-500">Units</span>
              </h3>
              <p className="text-[11px] text-indigo-600 font-medium">
                Physical sarees billed at store
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-200">
              <ShoppingBag size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Quick Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200/80 p-3.5 rounded-xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <Banknote size={18} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-gray-400 block truncate">Cash Collection</span>
            <span className="text-base font-bold text-gray-800">₹{formatAmount(cashAmount)}</span>
            <span className="text-[10px] text-emerald-600 font-semibold block">{cashPct}% of sales</span>
          </div>
        </div>

        <div className="bg-white border border-gray-200/80 p-3.5 rounded-xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Smartphone size={18} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-gray-400 block truncate">UPI Payments</span>
            <span className="text-base font-bold text-gray-800">₹{formatAmount(upiAmount)}</span>
            <span className="text-[10px] text-blue-600 font-semibold block">Instant QR / VPA</span>
          </div>
        </div>

        <div className="bg-white border border-gray-200/80 p-3.5 rounded-xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
            <CreditCard size={18} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-gray-400 block truncate">Card Swipes</span>
            <span className="text-base font-bold text-gray-800">₹{formatAmount(cardAmount)}</span>
            <span className="text-[10px] text-purple-600 font-semibold block">POS EDC Machine</span>
          </div>
        </div>

        <div className="bg-white border border-gray-200/80 p-3.5 rounded-xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <Coins size={18} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-gray-400 block truncate">Store Discounts</span>
            <span className="text-base font-bold text-amber-600">₹{formatAmount(offlineStats.discount)}</span>
            <span className="text-[10px] text-gray-500 font-medium block">Counter concessions</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MAIN BAR CHART — DAILY OFFLINE SALES REVENUE & VOLUME                 */}
      {/* ========================================================================= */}
      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-playfair text-lg font-bold text-gray-900">
                Daily Offline Billing Trends
              </h3>
              {peakDay && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  <Award size={11} className="text-amber-600" />
                  Peak: {peakDay.label} (₹{formatAmount(peakDay.revenue)})
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Day-by-day sales volume and revenue generated at physical counter registers.
            </p>
          </div>

          {/* Metric Selector Tabs */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl self-start sm:self-auto">
            <button
              onClick={() => setChartMetric('revenue')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                chartMetric === 'revenue'
                  ? 'bg-white text-saree-maroon font-bold shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Revenue (₹)
            </button>
            <button
              onClick={() => setChartMetric('bills')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                chartMetric === 'bills'
                  ? 'bg-white text-saree-maroon font-bold shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Bills Count
            </button>
            <button
              onClick={() => setChartMetric('units')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                chartMetric === 'units'
                  ? 'bg-white text-saree-maroon font-bold shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Sarees Sold
            </button>
          </div>
        </div>

        {/* SVG Interactive Bar Chart */}
        {chartTrends.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-gray-50 text-gray-400 flex items-center justify-center">
              <BarChart3 size={24} />
            </div>
            <p className="text-sm font-semibold text-gray-700">No Offline Billing Trends Available</p>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Ring up counter bills using "New Bill" to generate daily sales trends and analytics.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Chart SVG Canvas */}
            <div className="w-full overflow-x-auto scrollbar-thin pb-2">
              <div style={{ minWidth: `${Math.max(500, chartTrends.length * 52)}px`, height: '240px' }} className="relative">
                <svg className="w-full h-full" viewBox={`0 0 ${Math.max(500, chartTrends.length * 52)} 220`} preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="barGradientMaroon" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#800020" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.8" />
                    </linearGradient>
                    <linearGradient id="barGradientHover" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#A0153E" stopOpacity="1" />
                      <stop offset="100%" stopColor="#E5C158" stopOpacity="1" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Guide Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                    const y = 180 - ratio * 150;
                    const val = Math.round(maxChartValue * ratio);
                    return (
                      <g key={idx}>
                        <line x1="0" y1={y} x2={Math.max(500, chartTrends.length * 52)} y2={y} stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3 3" />
                        <text x="6" y={y - 4} fill="#94A3B8" fontSize="9" fontWeight="600">
                          {chartMetric === 'revenue' ? `₹${formatAmount(val)}` : val}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {chartTrends.map((t, idx) => {
                    const totalWidth = Math.max(500, chartTrends.length * 52);
                    const slotWidth = totalWidth / chartTrends.length;
                    const barWidth = Math.min(28, slotWidth * 0.55);
                    const x = idx * slotWidth + (slotWidth - barWidth) / 2;

                    let rawVal = t.revenue;
                    if (chartMetric === 'bills') rawVal = t.bills;
                    if (chartMetric === 'units') rawVal = t.units;

                    const heightRatio = maxChartValue > 0 ? rawVal / maxChartValue : 0;
                    const barHeight = Math.max(rawVal > 0 ? 6 : 2, heightRatio * 150);
                    const y = 180 - barHeight;

                    const isHovered = hoveredBarIndex === idx;

                    return (
                      <g
                        key={idx}
                        className="cursor-pointer transition-all duration-200"
                        onMouseEnter={() => setHoveredBarIndex(idx)}
                        onMouseLeave={() => setHoveredBarIndex(null)}
                      >
                        {/* Interactive Invisible Touch Area */}
                        <rect x={idx * slotWidth} y="0" width={slotWidth} height="200" fill="transparent" />

                        {/* Bar */}
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          rx="4"
                          ry="4"
                          fill={isHovered ? 'url(#barGradientHover)' : 'url(#barGradientMaroon)'}
                          className="transition-all duration-200"
                        />

                        {/* Value on top of bar if active */}
                        {(isHovered || chartTrends.length <= 10) && rawVal > 0 && (
                          <text
                            x={x + barWidth / 2}
                            y={Math.max(12, y - 5)}
                            textAnchor="middle"
                            fill={isHovered ? '#800020' : '#475569'}
                            fontSize="9"
                            fontWeight="bold"
                          >
                            {chartMetric === 'revenue' ? `₹${formatAmount(rawVal)}` : rawVal}
                          </text>
                        )}

                        {/* X-axis Date Label */}
                        <text
                          x={x + barWidth / 2}
                          y="200"
                          textAnchor="middle"
                          fill={isHovered ? '#800020' : '#64748B'}
                          fontSize="9.5"
                          fontWeight={isHovered ? 'bold' : '500'}
                        >
                          {t.label || t.date}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Hover Tooltip Details Banner */}
            {hoveredBarIndex !== null && chartTrends[hoveredBarIndex] && (
              <div className="bg-saree-cream/30 border border-saree-goldLight/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs animate-fade-in">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-saree-maroon"></span>
                  <span className="font-bold text-gray-800">
                    Date: {chartTrends[hoveredBarIndex].label} ({formatDate(chartTrends[hoveredBarIndex].date)})
                  </span>
                </div>
                <div className="flex items-center gap-4 text-gray-700">
                  <span>
                    Revenue: <strong className="text-saree-maroon font-extrabold">₹{formatAmount(chartTrends[hoveredBarIndex].revenue)}</strong>
                  </span>
                  <span>
                    Bills: <strong className="text-gray-900 font-bold">{chartTrends[hoveredBarIndex].bills}</strong>
                  </span>
                  <span>
                    Sarees: <strong className="text-gray-900 font-bold">{chartTrends[hoveredBarIndex].units}</strong>
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 5. DUAL ANALYTICS: PAYMENT MODES & TOP SAREES                             */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* LEFT CARD: Payment Methods Breakdown (Donut Chart & Distribution) */}
        <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="font-playfair text-base font-bold text-gray-900 flex items-center gap-2">
              <PieChart size={18} className="text-saree-maroon" /> Payment Modes Breakdown
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded">
              In-Store Receipts
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            {/* SVG Donut Chart */}
            <div className="relative flex items-center justify-center">
              <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 120 120">
                {/* Background Ring */}
                <circle cx="60" cy="60" r={donutRadius} fill="none" stroke="#F1F5F9" strokeWidth="16" />
                
                {/* Cash Segment (Emerald) */}
                {cashStroke > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r={donutRadius}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="16"
                    strokeDasharray={`${cashStroke} ${donutCircumference}`}
                    strokeDashoffset="0"
                  />
                )}

                {/* Digital (UPI + Card) Segment (Indigo) */}
                {digitalStroke > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r={donutRadius}
                    fill="none"
                    stroke="#6366F1"
                    strokeWidth="16"
                    strokeDasharray={`${digitalStroke} ${donutCircumference}`}
                    strokeDashoffset={-cashStroke}
                  />
                )}

                {/* Other Segment (Amber) */}
                {otherStroke > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r={donutRadius}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="16"
                    strokeDasharray={`${otherStroke} ${donutCircumference}`}
                    strokeDashoffset={-(cashStroke + digitalStroke)}
                  />
                )}
              </svg>

              {/* Inner Circle Label */}
              <div className="absolute text-center">
                <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">Collected</span>
                <span className="text-base font-extrabold text-gray-900 leading-tight block">
                  ₹{formatAmount(totalLoggedPayments)}
                </span>
                <span className="text-[9px] text-gray-400 block font-semibold">{offlineStats.count} Total Bills</span>
              </div>
            </div>

            {/* Legend & Breakdown Bars */}
            <div className="space-y-3">
              {/* Cash Meter */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    Cash Payment
                  </span>
                  <span className="text-gray-900 font-bold">
                    ₹{formatAmount(cashAmount)} <span className="text-gray-400 font-normal">({cashPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${cashPct}%` }} />
                </div>
              </div>

              {/* UPI & Digital Meter */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                    Digital (UPI / Card)
                  </span>
                  <span className="text-gray-900 font-bold">
                    ₹{formatAmount(digitalAmount)} <span className="text-gray-400 font-normal">({digitalPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-indigo-500 h-full rounded-full transition-all duration-500" style={{ width: `${digitalPct}%` }} />
                </div>
              </div>

              {/* Other Meter */}
              {otherAmount > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-gray-700">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                      Other / Credit
                    </span>
                    <span className="text-gray-900 font-bold">
                      ₹{formatAmount(otherAmount)} <span className="text-gray-400 font-normal">({otherPct}%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full transition-all duration-500" style={{ width: `${otherPct}%` }} />
                  </div>
                </div>
              )}

              {/* Cash vs Digital Ratio Banner */}
              <div className="pt-2">
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-2.5 text-center text-[11px] text-gray-600">
                  Cashless Ratio: <strong className="text-indigo-600 font-bold">{digitalPct}% Digital</strong> vs{' '}
                  <strong className="text-emerald-600 font-bold">{cashPct}% Cash</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT CARD: Top Selling Offline Sarees & Categories (Horizontal Bar Distribution) */}
        <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="font-playfair text-base font-bold text-gray-900 flex items-center gap-2">
              <Award size={18} className="text-saree-gold" /> Top Performing Sarees In-Store
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded">
              By Units Sold
            </span>
          </div>

          {bestSellers.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-xs italic">
              No saree sales recorded for this date selection.
            </div>
          ) : (
            <div className="space-y-3.5">
              {bestSellers.slice(0, 5).map((saree, idx) => {
                const maxSales = bestSellers[0]?.totalSales || 1;
                const pct = Math.round(((saree.totalSales || 0) / maxSales) * 100);

                return (
                  <div key={saree._id || idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                          idx === 0
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : idx === 1
                            ? 'bg-slate-200 text-slate-700'
                            : idx === 2
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-gray-100 text-gray-500'
                        }`}>
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-gray-800 truncate" title={saree.name}>
                          {saree.name}
                        </span>
                      </div>
                      <div className="text-right flex-shrink-0 font-semibold text-gray-900">
                        ₹{formatAmount(saree.totalSales)}
                        <span className="text-[10px] text-gray-400 font-normal ml-1">
                          ({saree.quantitySold} units)
                        </span>
                      </div>
                    </div>
                    {/* Horizontal Bar */}
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-saree-maroon h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(5, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {/* Saree Type Categories Tags */}
              {manualSales?.bySareeType && manualSales.bySareeType.length > 0 && (
                <div className="pt-3 border-t border-gray-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
                    Popular Saree Weaves / Types
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {manualSales.bySareeType.slice(0, 6).map((typeItem, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-gray-50 border border-gray-200 text-gray-700"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-saree-gold"></span>
                        {typeItem.sareeType}
                        <strong className="text-saree-maroon ml-0.5">₹{formatAmount(typeItem.totalRevenue)}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. TIME-OF-DAY SHOPPING DISTRIBUTION & RECENT BILLS FEED                  */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Time of Day Distribution Card (1 col) */}
        <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="border-b border-gray-100 pb-3">
            <h3 className="font-playfair text-base font-bold text-gray-900 flex items-center gap-2">
              <Clock size={18} className="text-saree-maroon" /> Peak Billing Hours
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">Customer traffic distribution by time slot.</p>
          </div>

          <div className="space-y-3.5">
            {Object.entries(timeOfDayDistribution).map(([key, data]) => {
              const totalOrders = recentSales.length || 1;
              const pct = Math.round((data.count / totalOrders) * 100) || 0;

              return (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-gray-700">{data.label}</span>
                    <span className="font-bold text-gray-900">
                      {data.count} bills <span className="text-[10px] text-gray-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-saree-gold h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-900 space-y-1">
            <span className="font-bold flex items-center gap-1 text-[11px]">
              <Sparkles size={13} className="text-amber-600" /> In-Store Footfall Tip
            </span>
            <p className="text-[10px] text-amber-800 leading-relaxed">
              Evening hours typically experience peak footfall for bridal & festive saree shopping. Ensure counters have adequate change float and billing staff.
            </p>
          </div>
        </div>

        {/* Recent Offline Bills Table (2 cols) */}
        <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-xs space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="font-playfair text-base font-bold text-gray-900 flex items-center gap-2">
                <ReceiptText size={18} className="text-saree-maroon" /> Recent Offline Bills
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">Latest receipts printed across counter terminals.</p>
            </div>

            <Link
              to="/pos/sales"
              className="text-xs font-bold text-saree-maroon hover:text-saree-gold transition flex items-center gap-1 group"
            >
              <span>View Full History</span>
              <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {recentSales.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-xs text-gray-400 italic">No recent walk-in orders found.</p>
              <Link
                to="/pos/billing"
                className="inline-flex items-center gap-1 text-xs font-bold text-saree-maroon hover:underline"
              >
                <Plus size={14} /> Create First Bill
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 uppercase font-bold text-[10px] tracking-wider">
                    <th className="py-2.5">Bill Number</th>
                    <th className="py-2.5">Customer</th>
                    <th className="py-2.5">Payment</th>
                    <th className="py-2.5 text-center">Items</th>
                    <th className="py-2.5 text-right">Amount</th>
                    <th className="py-2.5 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 font-medium">
                  {recentSales.map((sale) => (
                    <tr key={sale._id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="py-3 font-bold text-gray-900">
                        {sale.orderNumber}
                      </td>
                      <td className="py-3">
                        <span className="font-semibold text-gray-800 block truncate max-w-[140px]">
                          {sale.customerName || 'Walk-in Customer'}
                        </span>
                        {sale.customerPhone && (
                          <span className="text-[10px] text-gray-400 font-normal block">
                            {sale.customerPhone}
                          </span>
                        )}
                      </td>
                      <td className="py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          sale.paymentMethod === 'Cash'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : sale.paymentMethod === 'UPI'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : sale.paymentMethod === 'Card'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {sale.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 text-center text-gray-700 font-semibold">
                        {sale.items?.length || 1}
                      </td>
                      <td className="py-3 text-right font-extrabold text-saree-maroon">
                        ₹{formatAmount(sale.totalAmount)}
                      </td>
                      <td className="py-3 text-right text-gray-400 text-[11px]">
                        {formatTime(sale.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default POSDashboard;
