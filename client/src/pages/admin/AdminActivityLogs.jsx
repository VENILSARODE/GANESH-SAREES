import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/dateHelper';
import {
  ScrollText,
  Search,
  Calendar,
  Filter,
  RefreshCw,
  ArrowUpDown,
  Layers,
  Package,
  ShoppingCart,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Clock,
  User,
  Shield,
  Tag,
  Boxes,
  Store,
  FileSpreadsheet
} from 'lucide-react';

const MODULES = [
  { id: 'ALL', label: 'All Modules' },
  { id: 'INVENTORY', label: 'Inventory' },
  { id: 'PRODUCTS', label: 'Products' },
  { id: 'POS', label: 'POS Billing' },
  { id: 'ORDERS', label: 'Online Orders' },
  { id: 'CATEGORIES', label: 'Categories' },
  { id: 'COLLECTIONS', label: 'Collections' },
  { id: 'COUPONS', label: 'Coupons' },
  { id: 'BANNERS', label: 'Banners' },
  { id: 'STAFF', label: 'Staff & Users' },
  { id: 'SETTINGS', label: 'Store Settings' }
];

const ACTION_TYPES = [
  { id: 'ALL', label: 'All Action Types' },
  { id: 'Restock', label: 'Restock' },
  { id: 'Adjustment', label: 'Adjustment' },
  { id: 'Sale', label: 'Sale / POS' },
  { id: 'Creation', label: 'Creation' },
  { id: 'Deletion', label: 'Deletion' },
  { id: 'Price Change', label: 'Price Change' },
  { id: 'Status Change', label: 'Status Change' },
  { id: 'General Update', label: 'General Update' }
];

const QUICK_FILTERS = [
  { id: 'all', label: 'All Activities', filter: {} },
  { id: 'stock', label: '📦 Stock Changes Only', filter: { isStockOnly: 'true' } },
  { id: 'restock', label: '📥 Restocks Only', filter: { actionType: 'Restock' } },
  { id: 'pos', label: '🛒 POS & Sales', filter: { actionType: 'Sale' } },
  { id: 'products', label: '🏷️ Product Updates', filter: { module: 'PRODUCTS' } }
];

const AdminActivityLogs = () => {
  const toast = useToast();

  // Data states
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    totalLogs: 0,
    todayLogs: 0,
    restockCount: 0,
    posSaleCount: 0,
    adjustmentCount: 0
  });
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  // Filter states
  const [search, setSearch] = useState('');
  const [activeQuickFilter, setActiveQuickFilter] = useState('all');
  const [selectedModule, setSelectedModule] = useState('ALL');
  const [selectedActionType, setSelectedActionType] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isStockOnly, setIsStockOnly] = useState(false);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal inspection state
  const [inspectModalLog, setInspectModalLog] = useState(null);

  // Fetch Activity Stats
  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const res = await api.get('/activity-logs/stats');
      if (res.data.success) {
        setStats(res.data.stats);
      }
    } catch (err) {
      console.error('Failed to load activity stats:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  // Fetch Activity Logs
  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (selectedModule !== 'ALL') params.append('module', selectedModule);
      if (selectedActionType !== 'ALL') params.append('actionType', selectedActionType);
      if (isStockOnly) params.append('isStockOnly', 'true');
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const res = await api.get(`/activity-logs?${params.toString()}`);
      if (res.data.success) {
        setLogs(res.data.logs || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalCount(res.data.count || 0);
      }
    } catch (err) {
      toast.showToast('Failed to load activity logs', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, selectedModule, selectedActionType, isStockOnly, startDate, endDate, page, limit]);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Handle Quick Filter click
  const handleQuickFilterClick = (qf) => {
    setActiveQuickFilter(qf.id);
    setPage(1);
    if (qf.id === 'all') {
      setSelectedModule('ALL');
      setSelectedActionType('ALL');
      setIsStockOnly(false);
    } else if (qf.id === 'stock') {
      setSelectedModule('ALL');
      setSelectedActionType('ALL');
      setIsStockOnly(true);
    } else if (qf.id === 'restock') {
      setSelectedModule('ALL');
      setSelectedActionType('Restock');
      setIsStockOnly(false);
    } else if (qf.id === 'pos') {
      setSelectedModule('ALL');
      setSelectedActionType('Sale');
      setIsStockOnly(false);
    } else if (qf.id === 'products') {
      setSelectedModule('PRODUCTS');
      setSelectedActionType('ALL');
      setIsStockOnly(false);
    }
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearch('');
    setActiveQuickFilter('all');
    setSelectedModule('ALL');
    setSelectedActionType('ALL');
    setIsStockOnly(false);
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  // Format Date & Time: "21-08-2026, 02:30 PM"
  const formatTimestamp = (dateString) => {
    return formatDateTime(dateString, { timeFormat: '12h' });
  };

  // Action badge styling
  const getActionBadge = (action, actionType) => {
    const act = (action || '').toUpperCase();
    if (act.includes('RESTOCK') || act === 'STOCK_RECEIVED') {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">📥 Restock</span>;
    }
    if (act.includes('SALE') || act === 'POS_SALE_COMPLETED') {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">🛒 Sale Completed</span>;
    }
    if (act.includes('ADJUST') || act === 'DAMAGED' || act === 'LOST') {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">⚖️ Stock Adjustment</span>;
    }
    if (act.includes('OUT_OF_STOCK')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">⚠️ Out of Stock</span>;
    }
    if (act.includes('LOW_WARNING')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">🔔 Low Stock Alert</span>;
    }
    if (act.includes('RETURNED')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">🔄 Back in Stock</span>;
    }
    if (act.includes('CREATED') || act.includes('ADD')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">✨ Created</span>;
    }
    if (act.includes('UPDATED')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">✏️ Updated</span>;
    }
    if (act.includes('DELETED') || act.includes('REMOVE')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">🗑️ Deleted</span>;
    }
    if (act.includes('STATUS')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">🔄 Status Changed</span>;
    }
    return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">{actionType || 'Activity'}</span>;
  };

  // Module badge styling
  const getModuleBadge = (module) => {
    const colors = {
      INVENTORY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      PRODUCTS: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      POS: 'bg-blue-50 text-blue-700 border-blue-200',
      ORDERS: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      CATEGORIES: 'bg-amber-50 text-amber-700 border-amber-200',
      COLLECTIONS: 'bg-purple-50 text-purple-700 border-purple-200',
      COUPONS: 'bg-pink-50 text-pink-700 border-pink-200',
      BANNERS: 'bg-orange-50 text-orange-700 border-orange-200',
      STAFF: 'bg-violet-50 text-violet-700 border-violet-200',
      SETTINGS: 'bg-gray-50 text-gray-700 border-gray-200'
    };
    return (
      <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${colors[module] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
        {module}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-playfair text-gray-900 flex items-center gap-2.5">
            <ScrollText className="text-saree-maroon" size={28} /> Activity Log & Audit Trail
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Real-time automated audit records of inventory movements, product updates, POS sales, and admin actions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              fetchLogs();
              fetchStats();
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Logs
          </button>
        </div>
      </div>

      {/* SUMMARY STATS METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
            <ScrollText size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Total Logs</p>
            <p className="text-lg font-bold text-gray-900">{statsLoading ? '...' : stats.totalLogs.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Today's Logs</p>
            <p className="text-lg font-bold text-amber-600">{statsLoading ? '...' : stats.todayLogs.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
            <Boxes size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Restocks</p>
            <p className="text-lg font-bold text-emerald-600">{statsLoading ? '...' : stats.restockCount.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-cyan-50 text-cyan-600 rounded-lg">
            <Store size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">POS & Sales</p>
            <p className="text-lg font-bold text-cyan-600">{statsLoading ? '...' : stats.posSaleCount.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-lg">
            <ArrowUpDown size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Adjustments</p>
            <p className="text-lg font-bold text-purple-600">{statsLoading ? '...' : stats.adjustmentCount.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* QUICK FILTER PILLS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {QUICK_FILTERS.map((qf) => (
          <button
            key={qf.id}
            onClick={() => handleQuickFilterClick(qf)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all shadow-sm ${
              activeQuickFilter === qf.id
                ? 'bg-saree-maroon text-white shadow-saree-maroon/20'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {qf.label}
          </button>
        ))}
      </div>

      {/* SEARCH AND ADVANCED FILTERS BAR */}
      <div className="bg-white border border-gray-200 p-4 sm:p-5 rounded-xl shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Search Box */}
          <div className="lg:col-span-2 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search product, SKU, user, activity..."
              className="w-full pl-10 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon transition-all"
            />
          </div>

          {/* Module Filter */}
          <div>
            <select
              value={selectedModule}
              onChange={(e) => {
                setSelectedModule(e.target.value);
                setActiveQuickFilter('custom');
                setPage(1);
              }}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
            >
              {MODULES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Action Type Filter */}
          <div>
            <select
              value={selectedActionType}
              onChange={(e) => {
                setSelectedActionType(e.target.value);
                setActiveQuickFilter('custom');
                setPage(1);
              }}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
            >
              {ACTION_TYPES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
          <div className="flex items-center">
            <button
              onClick={handleResetFilters}
              className="w-full py-2 px-3 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-center"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Date Range Row */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100 text-xs text-gray-600">
          <span className="font-semibold flex items-center gap-1 text-gray-700">
            <Calendar size={14} className="text-saree-maroon" /> Date Range:
          </span>
          <div className="flex items-center gap-2">
            <label className="text-[11px] text-gray-400">From:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-md text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11px] text-gray-400">To:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-md text-xs"
            />
          </div>
          <div className="ml-auto text-[11px] text-gray-500">
            Showing {logs.length} of {totalCount} total audit records
          </div>
        </div>
      </div>

      {/* ACTIVITY LOGS TABLE / FEED */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <Loader />
            <p className="text-xs text-gray-500 mt-2">Loading activity logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center">
            <ScrollText className="mx-auto text-gray-300 mb-3" size={48} />
            <p className="text-base font-semibold text-gray-700">No activity logs found</p>
            <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
              No audit logs matched your search or filters. Try clearing your filters or making a change in inventory/products.
            </p>
            <button
              onClick={handleResetFilters}
              className="mt-4 px-4 py-1.5 text-xs font-semibold text-saree-maroon bg-saree-maroon/10 rounded-lg hover:bg-saree-maroon/20 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Module</th>
                  <th className="py-3.5 px-4">Product / Entity Details</th>
                  <th className="py-3.5 px-4">Change Details</th>
                  <th className="py-3.5 px-4">Performed By</th>
                  <th className="py-3.5 px-4 text-center">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {logs.map((log) => {
                  const isStock = log.isStockChange || log.quantityChange !== undefined || log.previousStock !== undefined;
                  return (
                    <tr key={log._id} className="hover:bg-amber-50/20 transition-colors">
                      {/* Timestamp */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-gray-900">{formatTimestamp(log.createdAt)}</div>
                        <div className="text-[10px] text-gray-400 font-mono mt-0.5">{log.activityId}</div>
                      </td>

                      {/* Action Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getActionBadge(log.action, log.actionType)}
                      </td>

                      {/* Module Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getModuleBadge(log.module)}
                      </td>

                      {/* Product / Entity Info */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-gray-900 truncate">
                          {log.productName || log.reason || log.entityType || '-'}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          {log.variantColor && (
                            <span className="inline-flex items-center px-1.5 py-0.2 bg-gray-100 rounded text-[10px] font-medium text-gray-700">
                              Color: {log.variantColor}
                            </span>
                          )}
                          {log.sku && (
                            <span className="font-mono text-[10px] bg-amber-50 text-amber-900 border border-amber-200/60 px-1.5 py-0.2 rounded">
                              {log.sku}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Change Details */}
                      <td className="py-3.5 px-4 max-w-sm">
                        {isStock && (log.previousStock !== undefined || log.quantityChange !== undefined) ? (
                          <div>
                            <div className="flex items-center gap-2">
                              {log.quantityChange !== undefined && (
                                <span
                                  className={`font-bold px-1.5 py-0.5 rounded text-[11px] ${
                                    log.quantityChange > 0
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : log.quantityChange < 0
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-gray-100 text-gray-700'
                                  }`}
                                >
                                  {log.quantityChange > 0 ? `+${log.quantityChange}` : log.quantityChange} units
                                </span>
                              )}
                              {log.previousStock !== undefined && log.newStock !== undefined && (
                                <span className="text-gray-600 text-[11px]">
                                  Stock: <strong className="text-gray-900">{log.previousStock}</strong> →{' '}
                                  <strong className={log.newStock === 0 ? 'text-rose-600' : 'text-emerald-700'}>
                                    {log.newStock}
                                  </strong>
                                </span>
                              )}
                            </div>
                            {log.reason && (
                              <p className="text-[11px] text-gray-500 mt-1 line-clamp-1 italic">
                                "{log.reason}"
                              </p>
                            )}
                          </div>
                        ) : log.previousValue || log.newValue ? (
                          <div>
                            <p className="text-[11px] text-gray-800 font-medium line-clamp-1">
                              {log.reason || 'Record modified'}
                            </p>
                            <span className="text-[10px] text-gray-400">Click inspect to see attribute diff</span>
                          </div>
                        ) : (
                          <p className="text-[11px] text-gray-600 line-clamp-1">
                            {log.reason || 'Completed successfully'}
                          </p>
                        )}
                      </td>

                      {/* Performed By */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <User size={13} className="text-gray-400" />
                          <span className="font-semibold text-gray-900">{log.performedByName || 'Admin'}</span>
                        </div>
                        <span className="text-[10px] text-gray-400 uppercase font-mono tracking-wider ml-4">
                          [{log.userRole || 'admin'}]
                        </span>
                      </td>

                      {/* Inspect Modal Trigger */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => setInspectModalLog(log)}
                          className="p-1.5 text-gray-400 hover:text-saree-maroon hover:bg-saree-maroon/10 rounded-md transition-colors"
                          title="Inspect Audit Log Details"
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION CONTROLS */}
        {!loading && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <span>Showing page <strong>{page}</strong> of <strong>{totalPages}</strong></span>
              <span className="text-gray-300">|</span>
              <span>Total records: <strong>{totalCount}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="px-3 py-1.5 bg-saree-maroon text-white font-bold rounded-lg text-xs">
                {page}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                className="flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DETAIL INSPECTION MODAL */}
      {inspectModalLog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center gap-2.5">
                <ScrollText className="text-saree-maroon" size={20} />
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Audit Log Details</h3>
                  <p className="text-xs text-gray-400 font-mono">{inspectModalLog.activityId}</p>
                </div>
              </div>
              <button
                onClick={() => setInspectModalLog(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto text-xs">
              {/* Core Information Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-gray-50/80 p-4 rounded-xl border border-gray-100">
                <div>
                  <label className="text-[10px] text-gray-400 font-semibold uppercase">Action</label>
                  <div className="mt-0.5">{getActionBadge(inspectModalLog.action, inspectModalLog.actionType)}</div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-semibold uppercase">Module</label>
                  <div className="mt-0.5">{getModuleBadge(inspectModalLog.module)}</div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-semibold uppercase">Timestamp</label>
                  <div className="font-semibold text-gray-800 mt-0.5">{formatTimestamp(inspectModalLog.createdAt)}</div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-semibold uppercase">Performed By</label>
                  <div className="font-semibold text-gray-800 mt-0.5">
                    {inspectModalLog.performedByName} ({inspectModalLog.userRole})
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-semibold uppercase">Product / Entity</label>
                  <div className="font-semibold text-gray-800 mt-0.5">{inspectModalLog.productName || inspectModalLog.entityType || '-'}</div>
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-semibold uppercase">SKU / Variant</label>
                  <div className="font-mono text-gray-800 mt-0.5">
                    {inspectModalLog.sku || 'N/A'}{inspectModalLog.variantColor ? ` (${inspectModalLog.variantColor})` : ''}
                  </div>
                </div>
              </div>

              {/* Stock Movement Details if applicable */}
              {(inspectModalLog.isStockChange || inspectModalLog.quantityChange !== undefined || inspectModalLog.previousStock !== undefined) && (
                <div className="border border-emerald-200 bg-emerald-50/50 p-4 rounded-xl space-y-2">
                  <h4 className="font-bold text-emerald-900 text-xs flex items-center gap-1.5">
                    <Boxes size={14} className="text-emerald-700" /> Stock Movement Breakdown
                  </h4>
                  <div className="grid grid-cols-3 gap-3 text-center pt-2">
                    <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                      <div className="text-[10px] text-gray-400 uppercase">Previous Stock</div>
                      <div className="text-base font-bold text-gray-800">{inspectModalLog.previousStock ?? '-'}</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                      <div className="text-[10px] text-gray-400 uppercase">Quantity Delta</div>
                      <div className={`text-base font-bold ${inspectModalLog.quantityChange > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {inspectModalLog.quantityChange > 0 ? `+${inspectModalLog.quantityChange}` : inspectModalLog.quantityChange ?? '-'}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                      <div className="text-[10px] text-gray-400 uppercase">Resulting Stock</div>
                      <div className="text-base font-bold text-emerald-700">{inspectModalLog.newStock ?? '-'}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Reason / Context */}
              {inspectModalLog.reason && (
                <div>
                  <label className="text-[11px] font-bold text-gray-700 block mb-1">Reason / Context</label>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                    {inspectModalLog.reason}
                  </div>
                </div>
              )}

              {/* Diffs & Metadata */}
              {(inspectModalLog.previousValue || inspectModalLog.newValue || inspectModalLog.metadata) && (
                <div>
                  <label className="text-[11px] font-bold text-gray-700 block mb-1">Detailed Change Payload & Metadata</label>
                  <pre className="p-3.5 bg-gray-900 text-emerald-400 font-mono rounded-lg overflow-x-auto text-[11px] leading-relaxed max-h-48">
                    {JSON.stringify(
                      {
                        previousValue: inspectModalLog.previousValue,
                        newValue: inspectModalLog.newValue,
                        metadata: inspectModalLog.metadata
                      },
                      null,
                      2
                    )}
                  </pre>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setInspectModalLog(null)}
                className="px-4 py-2 bg-saree-maroon text-white font-semibold rounded-lg text-xs hover:bg-saree-maroon/90 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminActivityLogs;
