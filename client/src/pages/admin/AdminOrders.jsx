import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { Eye, Edit, ClipboardList, MapPin } from 'lucide-react';

const AdminOrders = () => {
  const toast = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Selected order details modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (search) params.append('search', search);

      const res = await api.get(`/orders/admin?${params.toString()}`);
      if (res.data.success) {
        setOrders(res.data.orders);
      }
    } catch (err) {
      toast.showToast('Failed to fetch orders list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, search]);

  const handleOpenDetails = (ord) => {
    setSelectedOrder(ord);
    setModalOpen(true);
  };

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await api.put(`/orders/${orderId}/status`, { orderStatus: newStatus });
      if (res.data.success) {
        toast.showToast('Order status updated successfully!', 'success');
        // Refresh matching order in lists
        setOrders(prev =>
          prev.map(o => (o._id === orderId ? { ...o, orderStatus: newStatus } : o))
        );
        if (selectedOrder && selectedOrder._id === orderId) {
          setSelectedOrder(prev => ({ ...prev, orderStatus: newStatus }));
        }
      }
    } catch (err) {
      toast.showToast('Failed to update status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePaymentStatusChange = async (orderId, newPayStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await api.put(`/orders/${orderId}/status`, { paymentStatus: newPayStatus });
      if (res.data.success) {
        toast.showToast('Payment status updated successfully!', 'success');
        setOrders(prev =>
          prev.map(o => (o._id === orderId ? { ...o, paymentStatus: newPayStatus } : o))
        );
        if (selectedOrder && selectedOrder._id === orderId) {
          setSelectedOrder(prev => ({ ...prev, paymentStatus: newPayStatus }));
        }
      }
    } catch (err) {
      toast.showToast('Failed to update payment status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'Order Placed': 'bg-blue-100 text-blue-800',
      'Confirmed': 'bg-sky-100 text-sky-800',
      'Processing': 'bg-yellow-100 text-yellow-800',
      'Packed': 'bg-indigo-100 text-indigo-800',
      'Shipped': 'bg-purple-100 text-purple-800',
      'Out for Delivery': 'bg-pink-100 text-pink-800',
      'Delivered': 'bg-green-100 text-green-800',
      'Cancelled': 'bg-red-100 text-red-800',
      'Returned': 'bg-orange-100 text-orange-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const orderStatusesList = [
    'Order Placed',
    'Confirmed',
    'Processing',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
    'Return Requested',
    'Returned',
    'Refunded'
  ];

  if (loading && orders.length === 0) return <Loader size="large" color="gold" />;

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800">Order Management</h1>
          <p className="text-xs text-gray-500 mt-1">Track shipping details and toggle order stages.</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="text"
            placeholder="Search Order No..."
            className="bg-white border border-gray-200 rounded py-2 px-3 text-xs focus:outline-none focus:border-saree-gold"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-gray-200 rounded py-2 px-3 text-xs focus:outline-none focus:border-saree-gold text-gray-700"
          >
            <option value="">All Statuses</option>
            {orderStatusesList.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden">
        {orders.length === 0 ? (
          <p className="text-sm text-gray-500 italic text-center py-20">No matching orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-gray-50 text-xs text-saree-maroon uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4 border-b">Order No</th>
                  <th className="px-6 py-4 border-b">Customer Info</th>
                  <th className="px-6 py-4 border-b">Payment details</th>
                  <th className="px-6 py-4 border-b">Total Amount</th>
                  <th className="px-6 py-4 border-b">Order Status</th>
                  <th className="px-6 py-4 border-b text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map(ord => (
                  <tr key={ord._id} className="hover:bg-saree-cream/10">
                    <td className="px-6 py-4 font-bold text-gray-800">{ord.orderNumber}</td>
                    
                    {/* Customer */}
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-gray-700 block">
                        {ord.user?.name || (ord.customerName && ord.customerName !== 'Walk-in Customer' ? ord.customerName : 'Guest Customer')}
                      </span>
                      <span className="text-[10px] text-gray-400 block mt-0.5">
                        {ord.user?.email || ord.customerEmail || ''}
                        {(ord.user?.phone || ord.customerPhone) && ` • ${ord.user?.phone || ord.customerPhone}`}
                      </span>
                    </td>

                    {/* Payment */}
                    <td className="px-6 py-4">
                      <span className="text-xs font-semibold text-gray-700 block">{ord.paymentMethod}</span>
                      <select
                        value={ord.paymentStatus}
                        onChange={(e) => handlePaymentStatusChange(ord._id, e.target.value)}
                        className={`text-[10px] font-bold uppercase rounded p-1 border border-gray-200 mt-1 cursor-pointer bg-white ${
                          ord.paymentStatus === 'Paid' ? 'text-saree-emerald border-saree-emerald/20' : 'text-saree-gold'
                        }`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                        <option value="Failed">Failed</option>
                        <option value="Refunded">Refunded</option>
                      </select>
                    </td>

                    {/* Total */}
                    <td className="px-6 py-4 font-bold text-saree-maroon">
                      ₹{ord.totalAmount.toLocaleString('en-IN')}
                    </td>

                    {/* Order Status */}
                    <td className="px-6 py-4">
                      <select
                        value={ord.orderStatus}
                        onChange={(e) => handleStatusChange(ord._id, e.target.value)}
                        className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-full shadow-sm cursor-pointer border bg-white ${getStatusColor(ord.orderStatus)}`}
                      >
                        {orderStatusesList.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleOpenDetails(ord)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-saree-maroon hover:text-saree-gold border border-saree-maroon/20 rounded px-3 py-1.5 transition"
                      >
                        <Eye size={13} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {modalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setModalOpen(false)}></div>
          
          <div className="relative bg-[#FFFDF9] rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto z-10">
            {/* Modal Header */}
            <div className="bg-saree-maroon text-white p-6 flex justify-between items-center">
              <div>
                <h3 className="font-playfair text-lg font-bold">Admin Order Details</h3>
                <p className="text-xs opacity-80 mt-1">Number: {selectedOrder.orderNumber}</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-white hover:text-saree-gold font-bold text-xl focus:outline-none">&times;</button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              
              {/* Controls */}
              <div className="bg-saree-goldLight/10 border border-saree-goldLight/20 p-4 rounded grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-gray-500 font-semibold mb-1 uppercase tracking-wider">Update Order Status</label>
                  <select
                    value={selectedOrder.orderStatus}
                    onChange={(e) => handleStatusChange(selectedOrder._id, e.target.value)}
                    className="w-full bg-white border rounded p-1.5 font-bold uppercase cursor-pointer"
                  >
                    {orderStatusesList.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-500 font-semibold mb-1 uppercase tracking-wider">Update Payment Status</label>
                  <select
                    value={selectedOrder.paymentStatus}
                    onChange={(e) => handlePaymentStatusChange(selectedOrder._id, e.target.value)}
                    className="w-full bg-white border rounded p-1.5 font-bold uppercase cursor-pointer text-saree-maroon"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                    <option value="Failed">Failed</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
              </div>

              {/* Items ordered */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-saree-gold border-b pb-1.5">Items Ordered</h4>
                <div className="space-y-3">
                  {selectedOrder.items.map((item) => (
                    <div key={item._id} className="flex gap-4 items-center">
                      <img
                        src={item.coverImage}
                        alt=""
                        className="w-10 h-14 object-cover rounded bg-gray-50 flex-shrink-0"
                        onError={(e) => {
                          e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=100&q=80';
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <h5 className="text-sm font-bold text-gray-800 truncate">{item.name}</h5>
                        {item.colorName && (
                          <p className="text-[10px] text-gray-500 font-medium">Color: {item.colorName}</p>
                        )}
                        <p className="text-xs text-gray-500">SKU: {item.sku} &bull; Qty: {item.quantity}</p>
                      </div>
                      <span className="font-bold text-sm text-gray-700">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Prices summary */}
              <div className="grid grid-cols-2 gap-y-2 text-xs border-t border-gray-100 pt-4 text-gray-600">
                <div>Subtotal:</div>
                <div className="text-right font-semibold">₹{selectedOrder.subTotal.toLocaleString('en-IN')}</div>
                {selectedOrder.couponDiscount > 0 && (
                  <>
                    <div className="text-saree-emerald font-semibold">Coupon Applied:</div>
                    <div className="text-right font-semibold text-saree-emerald">- ₹{selectedOrder.couponDiscount.toLocaleString('en-IN')}</div>
                  </>
                )}
                <div>Shipping Charges:</div>
                <div className="text-right font-semibold">₹{selectedOrder.shippingCharges}</div>
                <div className="font-bold text-sm text-gray-800 pt-2 border-t border-gray-100 font-playfair">Final Amount:</div>
                <div className="font-bold text-sm text-saree-maroon text-right pt-2 border-t border-gray-100">₹{selectedOrder.totalAmount.toLocaleString('en-IN')}</div>
              </div>

              {/* Address */}
              <div className="border-t border-gray-100 pt-4 text-xs text-gray-600 space-y-1.5">
                <h4 className="font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1">
                  <MapPin size={14} className="text-saree-maroon" /> Delivery Location
                </h4>
                <p className="font-semibold text-gray-700">{selectedOrder.user?.name || 'Guest'}</p>
                <p>{selectedOrder.shippingAddress?.street}</p>
                <p>{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} - {selectedOrder.shippingAddress?.pinCode}</p>
                <p className="text-[10px] text-gray-400 mt-1">Customer Phone: {selectedOrder.user?.phone || 'N/A'}</p>
              </div>

            </div>

            {/* Footer */}
            <div className="bg-gray-50 px-6 py-4 flex justify-end">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal text-xs uppercase tracking-wider font-semibold rounded shadow transition"
              >
                Close details
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default AdminOrders;
