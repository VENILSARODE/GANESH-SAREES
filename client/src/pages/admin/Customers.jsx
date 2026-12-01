import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/dateHelper';
import { Search, Users, Mail, Phone, Calendar } from 'lucide-react';

const Customers = () => {
  const toast = useToast();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [count, setCount] = useState(0);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      params.append('page', page.toString());
      params.append('limit', '20');

      const res = await api.get(`/pos/customers?${params.toString()}`);
      if (res.data.success) {
        setCustomers(res.data.customers);
        setTotalPages(res.data.pages);
        setCount(res.data.count);
      }
    } catch (err) {
      toast.showToast('Failed to load customers list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchCustomers();
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800 flex items-center gap-2">
            <Users className="text-saree-maroon" /> Customer Loyalty Database
          </h1>
          <p className="text-xs text-gray-500 mt-1">Review walk-in and online customer transaction totals.</p>
        </div>

        {/* Quick Search */}
        <form onSubmit={handleSearchSubmit} className="relative max-w-xs w-full">
          <input
            type="text"
            placeholder="Search by name, phone..."
            className="w-full bg-white border border-gray-200 rounded-full py-2 pl-4 pr-10 text-xs focus:outline-none focus:border-saree-gold"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            <Search size={16} />
          </button>
        </form>
      </div>

      {/* CUSTOMERS LIST TABLE */}
      <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center"><Loader size="large" /></div>
        ) : customers.length === 0 ? (
          <p className="text-sm text-gray-500 italic text-center py-20">No customers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-gray-50 text-xs text-saree-maroon uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4 border-b">Customer Info</th>
                  <th className="px-6 py-4 border-b">Mobile Phone</th>
                  <th className="px-6 py-4 border-b">Email Address</th>
                  <th className="px-6 py-4 border-b">Total Orders placed</th>
                  <th className="px-6 py-4 border-b">Total Purchased Value</th>
                  <th className="px-6 py-4 border-b">Loyalty Created Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-saree-cream/10">
                    <td className="px-6 py-4 font-bold text-gray-900 flex items-center gap-2">
                      <span className="w-7 h-7 bg-saree-maroon/10 text-saree-maroon rounded-full flex items-center justify-center font-bold text-xs">
                        {c.name.substring(0, 1).toUpperCase()}
                      </span>
                      {c.name}
                    </td>
                    <td className="px-6 py-4 font-semibold">
                      <div className="flex items-center gap-1">
                        <Phone size={12} className="text-gray-400" />
                        {c.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {c.email ? (
                        <div className="flex items-center gap-1">
                          <Mail size={12} className="text-gray-400" />
                          {c.email}
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">Not Provided</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-800 text-center">
                      {c.ordersCount} Bill(s)
                    </td>
                    <td className="px-6 py-4 font-bold text-saree-maroon">
                      ₹{c.totalSpent.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-gray-400">
                      <div className="flex items-center gap-1">
                        <Calendar size={12} />
                        {formatDate(c.createdAt)}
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
            <span className="text-[11px] text-gray-500 font-semibold">Total loyalty profiles: {count}</span>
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

export default Customers;
