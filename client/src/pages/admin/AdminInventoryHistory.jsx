import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { getImageUrl } from '../../utils/imageHelper';
import { formatDate, formatTime } from '../../utils/dateHelper';
import { Search, Calendar, History, ArrowLeft, ArrowUpRight, ArrowDownRight, User } from 'lucide-react';
import { Link } from 'react-router-dom';

const AdminInventoryHistory = () => {
  const toast = useToast();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchSku, setSearchSku] = useState('');
  
  // Filters
  const [type, setType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [count, setCount] = useState(0);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (type) params.append('type', type);
      if (searchSku) params.append('sku', searchSku);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      params.append('page', page.toString());
      params.append('limit', '25');

      const res = await api.get(`/inventory/history?${params.toString()}`);
      if (res.data.success) {
        setHistory(res.data.history);
        setTotalPages(res.data.pages);
        setCount(res.data.count);
      }
    } catch (err) {
      toast.showToast('Failed to load inventory audit logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [type, startDate, endDate, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchHistory();
  };

  const getTransactionTypeBadge = (txType) => {
    const classMap = {
      ONLINE_SALE: 'bg-blue-100 text-blue-800',
      OFFLINE_SALE: 'bg-amber-100 text-amber-800',
      ONLINE_RETURN: 'bg-green-100 text-green-800',
      OFFLINE_RETURN: 'bg-emerald-100 text-emerald-800',
      STOCK_RECEIVED: 'bg-indigo-100 text-indigo-800',
      STOCK_ADJUSTMENT: 'bg-purple-100 text-purple-800',
      DAMAGED: 'bg-red-100 text-red-800',
      LOST: 'bg-rose-100 text-rose-800',
      CANCELLED_ORDER: 'bg-gray-100 text-gray-800',
      ORDER_RESTOCK: 'bg-teal-100 text-teal-800'
    };

    return (
      <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full ${classMap[txType] || 'bg-gray-100 text-gray-500'}`}>
        {txType.replace('_', ' ')}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Link to="/admin/inventory" className="text-gray-500 hover:text-saree-maroon" title="Back to Inventory Dashboard">
              <ArrowLeft size={20} />
            </Link>
            <h1 className="text-3xl font-bold font-playfair text-gray-800 flex items-center gap-2">
              <History className="text-saree-maroon" /> Inventory History Trail
            </h1>
          </div>
          <p className="text-xs text-gray-500 mt-1">Audit log of every stock increment, sale, adjustment, and return.</p>
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {/* SKU Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search by SKU..."
              className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none"
              value={searchSku}
              onChange={(e) => setSearchSku(e.target.value)}
            />
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>

          {/* Transaction Type Filter */}
          <select
            className="bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs focus:outline-none"
            value={type}
            onChange={(e) => { setType(e.target.value); setPage(1); }}
          >
            <option value="">All Transaction Types</option>
            <option value="STOCK_RECEIVED">STOCK_RECEIVED</option>
            <option value="ONLINE_SALE">ONLINE_SALE</option>
            <option value="OFFLINE_SALE">OFFLINE_SALE</option>
            <option value="ONLINE_RETURN">ONLINE_RETURN</option>
            <option value="OFFLINE_RETURN">OFFLINE_RETURN</option>
            <option value="STOCK_ADJUSTMENT">STOCK_ADJUSTMENT</option>
            <option value="DAMAGED">DAMAGED</option>
            <option value="LOST">LOST</option>
          </select>

          {/* Date range inputs */}
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] uppercase font-bold text-gray-400">From</span>
            <input
              type="date"
              className="bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-1.5 text-xs focus:outline-none flex-grow"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[9px] uppercase font-bold text-gray-400">To</span>
            <input
              type="date"
              className="bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-1.5 text-xs focus:outline-none flex-grow"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 sm:col-span-2">
            <button
              type="submit"
              className="bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-4 py-2 text-xs font-bold uppercase rounded-lg shadow-sm transition"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                setType('');
                setSearchSku('');
                setStartDate('');
                setEndDate('');
                setPage(1);
              }}
              className="border border-gray-200 hover:bg-gray-50 px-4 py-2 text-xs font-bold uppercase rounded-lg transition"
            >
              Reset
            </button>
          </div>
        </form>
      </div>

      {/* TABLE AUDIT TRAIL */}
      <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center"><Loader size="large" /></div>
        ) : history.length === 0 ? (
          <p className="text-sm text-gray-500 italic text-center py-20">No transaction logs recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-gray-50 text-xs text-saree-maroon uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4 border-b">Timestamp</th>
                  <th className="px-6 py-4 border-b">Product Info</th>
                  <th className="px-6 py-4 border-b">SKU / Color</th>
                  <th className="px-6 py-4 border-b">Log Type</th>
                  <th className="px-6 py-4 border-b text-center">Movement</th>
                  <th className="px-6 py-4 border-b text-center">Stock Levels</th>
                  <th className="px-6 py-4 border-b">Ref / Context</th>
                  <th className="px-6 py-4 border-b">Logged By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                {history.map((log) => (
                  <tr key={log._id} className="hover:bg-saree-cream/10">
                    <td className="px-6 py-4">
                      {formatDate(log.createdAt)}{' '}
                      <span className="block text-[10px] text-gray-400 mt-0.5 font-sans">
                        {formatTime(log.createdAt)}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900 flex items-center gap-2">
                      <img
                        src={getImageUrl(log.product?.coverImage)}
                        alt=""
                        className="w-8 h-11 object-cover rounded bg-gray-50 flex-shrink-0"
                      />
                      <span className="truncate max-w-[150px]">{log.product?.name || 'Deleted Product'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold">{log.sku}</span>
                      {log.colorName && <span className="block text-[10px] text-saree-gold mt-0.5 font-bold">Color: {log.colorName}</span>}
                    </td>
                    <td className="px-6 py-4">
                      {getTransactionTypeBadge(log.transactionType)}
                    </td>
                    <td className="px-6 py-4 text-center font-bold">
                      {log.quantityChange > 0 ? (
                        <span className="text-green-600 flex items-center justify-center gap-0.5">
                          <ArrowUpRight size={14} /> +{log.quantityChange}
                        </span>
                      ) : (
                        <span className="text-red-500 flex items-center justify-center gap-0.5">
                          <ArrowDownRight size={14} /> {log.quantityChange}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center font-semibold">
                      {log.stockBefore} &rarr; <span className="font-bold text-gray-900">{log.stockAfter}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 font-semibold max-w-[150px] truncate">
                      {log.referenceId || 'N/A'}
                      {log.notes && <span className="block text-[9px] text-gray-400 italic font-normal mt-0.5">{log.notes}</span>}
                    </td>
                    <td className="px-6 py-4 text-gray-400">
                      <div className="flex items-center gap-1 font-semibold">
                        <User size={12} />
                        {log.user?.name || 'System'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center p-4 border-t border-gray-100">
            <span className="text-[11px] text-gray-500 font-semibold">Total logs: {count}</span>
            <div className="flex gap-1.5">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="px-2.5 py-1 border rounded text-xs disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-xs font-bold text-gray-800 bg-gray-50 rounded">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="px-2.5 py-1 border rounded text-xs disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminInventoryHistory;
