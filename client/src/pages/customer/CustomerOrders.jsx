import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/dateHelper';
import { ShoppingBag, Eye, Calendar, DollarSign, Clock, Truck } from 'lucide-react';
import { getImageUrl } from '../../utils/imageHelper';

const CustomerOrders = () => {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      toast.showToast('Please login to view orders', 'warning');
      navigate('/login?redirect=orders');
      return;
    }

    const fetchOrders = async () => {
      try {
        const res = await api.get('/orders/my-orders');
        if (res.data.success) {
          setOrders(res.data.orders);
        }
      } catch (err) {
        console.error('Error fetching customer orders', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user]);

  const handleViewDetails = async (orderId) => {
    try {
      const res = await api.get(`/orders/${orderId}`);
      if (res.data.success) {
        setSelectedOrder(res.data.order);
        setModalOpen(true);
      }
    } catch (err) {
      toast.showToast('Failed to load order details', 'error');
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

  const milestones = ['Order Placed', 'Confirmed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'];
  
  const getMilestoneIndex = (status) => {
    const mapping = {
      'Order Placed': 0,
      'Confirmed': 1,
      'Processing': 1,
      'Packed': 2,
      'Shipped': 3,
      'Out for Delivery': 4,
      'Delivered': 5
    };
    return mapping[status] !== undefined ? mapping[status] : -1;
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader size="large" color="gold" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
      
      {/* Page Header */}
      <div className="flex gap-4 items-baseline border-b border-gray-100 pb-4 mb-4 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold font-playfair text-saree-charcoal">My Orders</h1>
        <span className="text-xs sm:text-sm text-gray-500 font-semibold">({orders.length} orders total)</span>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-20 bg-white border border-saree-goldLight/20 rounded-lg shadow-sm">
          <ShoppingBag size={48} className="mx-auto text-saree-gold mb-4" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-700 mb-2">You haven't placed any orders yet!</h2>
          <p className="text-xs sm:text-sm text-gray-500 mb-6">Explore our high-quality sarees collection and order today.</p>
          <Link
            to="/shop"
            className="inline-block px-8 py-3 bg-saree-maroon text-white font-semibold rounded text-xs sm:text-sm uppercase tracking-wider shadow hover:bg-saree-gold hover:text-saree-charcoal transition"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop Table View (Hidden on mobile) */}
          <div className="hidden md:block overflow-x-auto bg-white border border-saree-goldLight/20 rounded-lg shadow-sm">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-saree-goldLight/10 text-xs text-saree-maroon uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 border-b border-gray-100">Order Number</th>
                  <th className="px-6 py-4 border-b border-gray-100">Date</th>
                  <th className="px-6 py-4 border-b border-gray-100">Payment</th>
                  <th className="px-6 py-4 border-b border-gray-100">Total Price</th>
                  <th className="px-6 py-4 border-b border-gray-100">Status</th>
                  <th className="px-6 py-4 border-b border-gray-100 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-saree-cream/10">
                    <td className="px-6 py-4 font-bold text-gray-800">{ord.orderNumber}</td>
                    <td className="px-6 py-4 text-gray-500">{formatDate(ord.createdAt)}</td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-semibold block text-gray-700">{ord.paymentMethod}</span>
                      <span className={`text-[10px] uppercase font-bold ${ord.paymentStatus === 'Paid' ? 'text-saree-emerald' : 'text-saree-gold'}`}>
                        {ord.paymentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-saree-maroon">₹{ord.totalAmount.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-full shadow-sm ${getStatusColor(ord.orderStatus)}`}>
                        {ord.orderStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleViewDetails(ord._id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-saree-maroon hover:text-saree-gold border border-saree-maroon/20 hover:border-saree-gold rounded px-3 py-1.5 transition-colors"
                      >
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards View (Hidden on desktop) */}
          <div className="md:hidden space-y-4">
            {orders.map((ord) => (
              <div key={ord._id} className="bg-white border border-saree-goldLight/20 p-4 rounded-lg shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-800"># {ord.orderNumber}</span>
                  <span className={`px-2.5 py-0.5 text-[9px] font-bold uppercase rounded-full ${getStatusColor(ord.orderStatus)}`}>
                    {ord.orderStatus}
                  </span>
                </div>
                
                <div className="text-xs text-gray-600 space-y-1 bg-gray-50/50 p-2.5 rounded">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Date:</span>
                    <span className="font-medium">{formatDate(ord.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Payment:</span>
                    <span className="font-medium text-right">{ord.paymentMethod} &bull; <span className={ord.paymentStatus === 'Paid' ? 'text-saree-emerald font-bold' : 'text-saree-gold font-bold'}>{ord.paymentStatus}</span></span>
                  </div>
                  <div className="flex justify-between border-t border-gray-150 pt-1.5 mt-1.5">
                    <span className="font-semibold text-gray-700">Total Price:</span>
                    <span className="font-bold text-saree-maroon text-sm">₹{ord.totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="pt-1 flex justify-end">
                  <button
                    onClick={() => handleViewDetails(ord._id)}
                    className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-saree-maroon bg-saree-cream/10 border border-saree-maroon/20 active:bg-saree-maroon/5 rounded py-2 transition"
                  >
                    <Eye size={14} /> View Order Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Order Details Modal */}
      {modalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setModalOpen(false)}></div>
          
          <div className="relative bg-[#FFFDF9] rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto z-10 flex flex-col">
            {/* Modal Header */}
            <div className="bg-saree-maroon text-white p-5 sm:p-6 flex justify-between items-center">
              <div>
                <h3 className="font-playfair text-lg font-bold">Order Details</h3>
                <p className="text-xs opacity-80 mt-1">Number: {selectedOrder.orderNumber}</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-white hover:text-saree-gold font-bold text-2xl focus:outline-none leading-none p-1"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1">
              
              {/* Order Status Tracker */}
              <div className="bg-saree-goldLight/10 border border-saree-goldLight/20 p-4 rounded flex items-center gap-3">
                <Truck className="text-saree-maroon flex-shrink-0" size={20} />
                <div className="text-xs text-gray-600">
                  Current Status: <span className="font-bold text-saree-maroon uppercase">{selectedOrder.orderStatus}</span>
                  {selectedOrder.notes && <p className="mt-1">Notes: {selectedOrder.notes}</p>}
                </div>
              </div>

              {/* Vertical timeline tracker */}
              {selectedOrder.orderStatus !== 'Cancelled' && (
                <div className="border border-saree-goldLight/15 p-4 rounded-lg bg-white space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-saree-maroon border-b pb-2">Delivery Timeline</h4>
                  <div className="relative pl-6 space-y-5">
                    {/* Vertical connector line */}
                    <div className="absolute left-[9px] top-2 bottom-2 w-0.5 bg-gray-200"></div>

                    {milestones.map((m, idx) => {
                      const currentIdx = getMilestoneIndex(selectedOrder.orderStatus);
                      const isCompleted = idx <= currentIdx;
                      const isActive = idx === currentIdx;

                      return (
                        <div key={m} className="relative flex items-center">
                          {/* Node Icon */}
                          <div className={`absolute -left-6 w-5 h-5 rounded-full flex items-center justify-center border text-[10px] ${
                            isCompleted
                              ? 'bg-saree-maroon text-white border-saree-maroon font-bold'
                              : 'bg-white text-gray-400 border-gray-200'
                          }`}>
                            {isCompleted ? '✓' : ''}
                          </div>
                          
                          <div className="text-xs pl-2">
                            <p className={`font-semibold ${isActive ? 'text-saree-maroon font-bold' : isCompleted ? 'text-gray-800' : 'text-gray-400'}`}>
                              {m}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Items List */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-saree-gold border-b pb-1.5">Items Ordered</h4>
                <div className="space-y-3">
                  {selectedOrder.items.map((item) => (
                    <div key={item._id} className="flex gap-3 sm:gap-4 items-center">
                      <img
                        src={getImageUrl(item.coverImage)}
                        alt=""
                        className="w-10 h-14 object-cover rounded bg-gray-50 flex-shrink-0"
                        onError={(e) => {
                          e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=100&q=80';
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <h5 className="text-xs sm:text-sm font-bold text-gray-800 truncate">{item.name}</h5>
                        {item.colorName && (
                          <p className="text-[10px] text-gray-500 font-medium">Color: {item.colorName}</p>
                        )}
                        <p className="text-[10px] sm:text-xs text-gray-500">Qty: {item.quantity} &bull; Price: ₹{item.price.toLocaleString('en-IN')} {item.variantSku && `(${item.variantSku})`}</p>
                      </div>
                      <span className="font-bold text-xs sm:text-sm text-gray-700 flex-shrink-0">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pricing breakdowns */}
              <div className="grid grid-cols-2 gap-y-2 text-xs border-t border-gray-150 pt-4 text-gray-600">
                <div>Subtotal:</div>
                <div className="text-right font-semibold text-gray-800">₹{selectedOrder.subTotal.toLocaleString('en-IN')}</div>
                {selectedOrder.couponDiscount > 0 && (
                  <>
                    <div className="text-saree-emerald font-semibold">Coupon Discount:</div>
                    <div className="text-right font-semibold text-saree-emerald">- ₹{selectedOrder.couponDiscount.toLocaleString('en-IN')}</div>
                  </>
                )}
                <div>Shipping Charges:</div>
                <div className="text-right font-semibold text-gray-800">
                  {selectedOrder.shippingCharges === 0 ? 'FREE' : `₹${selectedOrder.shippingCharges}`}
                </div>
                <div className="font-bold text-sm text-gray-800 pt-2 border-t border-gray-150">Grand Total:</div>
                <div className="font-bold text-sm text-saree-maroon text-right pt-2 border-t border-gray-150">₹{selectedOrder.totalAmount.toLocaleString('en-IN')}</div>
              </div>

              {/* Shipping address info */}
              <div className="border-t border-gray-150 pt-4 text-xs text-gray-600 space-y-1">
                <h4 className="font-bold text-gray-855 uppercase tracking-wider mb-1.5">Shipping Address</h4>
                <p className="font-semibold text-gray-700">{selectedOrder.user?.name}</p>
                <p>{selectedOrder.shippingAddress?.street}</p>
                <p>{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} - {selectedOrder.shippingAddress?.pinCode}</p>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 px-5 sm:px-6 py-4 flex justify-end border-t border-gray-150">
              <button
                onClick={() => setModalOpen(false)}
                className="w-full sm:w-auto px-6 py-2.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal text-xs uppercase tracking-wider font-semibold rounded shadow transition"
              >
                Close Details
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default CustomerOrders;
