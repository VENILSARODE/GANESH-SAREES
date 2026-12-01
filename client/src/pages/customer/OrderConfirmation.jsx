import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/dateHelper';
import { CheckCircle2, ShoppingBag, Truck, Calendar, MapPin } from 'lucide-react';

const OrderConfirmation = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) {
      navigate('/');
      return;
    }

    const fetchOrderDetails = async () => {
      try {
        const res = await api.get(`/orders/${orderId}`);
        if (res.data.success) {
          setOrder(res.data.order);
        }
      } catch (err) {
        console.error('Error fetching confirmed order details', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetails();
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader size="large" color="gold" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold mb-4">Order Details Not Found</h2>
        <Link to="/" className="px-6 py-2 bg-saree-maroon text-white font-semibold rounded">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      {/* 1. Success Message Header */}
      <div className="text-center space-y-3">
        <CheckCircle2 size={64} className="mx-auto text-saree-emerald fill-saree-emerald/10 animate-bounce" />
        <h1 className="text-3xl font-bold font-playfair text-saree-charcoal">Order Placed Successfully!</h1>
        <p className="text-sm text-gray-500">Thank you for shopping with Ganesh Sarees. Your handloom drape is on its way!</p>
      </div>

      {/* 2. Order Summary Card */}
      <div className="bg-white border border-saree-goldLight/20 rounded-lg shadow-sm overflow-hidden">
        
        {/* Card header */}
        <div className="bg-saree-maroon text-white p-6 grid grid-cols-2 gap-4 text-xs tracking-wider uppercase">
          <div>
            <p className="opacity-75">Order Number</p>
            <p className="font-bold text-sm sm:text-base mt-1">{order.orderNumber}</p>
          </div>
          <div className="text-right">
            <p className="opacity-75">Date</p>
            <p className="font-bold text-sm sm:text-base mt-1">{formatDate(order.createdAt)}</p>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-6">
          {/* Items checklist */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-saree-gold border-b pb-2">Ordered Items</h3>
            {order.items.map((item) => (
              <div key={item._id} className="flex gap-4 items-center">
                <img
                  src={item.coverImage}
                  alt=""
                  className="w-12 h-16 object-cover rounded bg-gray-50 flex-shrink-0"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=100&q=80';
                  }}
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-gray-800 truncate">{item.name}</h4>
                  {item.colorName && (
                    <p className="text-[10px] text-gray-500 font-medium">Color: {item.colorName}</p>
                  )}
                  <p className="text-xs text-gray-500">Qty: {item.quantity} &bull; Price: ₹{item.price.toLocaleString('en-IN')} {item.variantSku && `(${item.variantSku})`}</p>
                </div>
                <span className="font-bold text-sm text-gray-700">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>

          {/* Pricing breakdowns */}
          <div className="border-t border-gray-100 pt-4 grid grid-cols-2 gap-y-2 text-sm text-gray-600">
            <div>Subtotal:</div>
            <div className="text-right font-medium text-gray-800">₹{order.subTotal.toLocaleString('en-IN')}</div>
            {order.couponDiscount > 0 && (
              <>
                <div className="text-saree-emerald font-semibold">Coupon Discount:</div>
                <div className="text-right font-medium text-saree-emerald">- ₹{order.couponDiscount.toLocaleString('en-IN')}</div>
              </>
            )}
            <div>Shipping:</div>
            <div className="text-right font-medium text-gray-800">
              {order.shippingCharges === 0 ? <span className="text-saree-emerald font-semibold">FREE</span> : `₹${order.shippingCharges}`}
            </div>
            <div className="font-bold text-gray-800 text-base border-t border-gray-100 pt-3">Total Amount:</div>
            <div className="font-bold text-saree-maroon text-lg text-right border-t border-gray-100 pt-3">₹{order.totalAmount.toLocaleString('en-IN')}</div>
          </div>

          {/* Info Details Shipping & Payment */}
          <div className="border-t border-gray-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-gray-600">
            
            {/* Delivery address */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1">
                <MapPin size={14} className="text-saree-maroon" /> Delivery Address
              </h4>
              <p className="font-semibold text-gray-700">{order.user?.name}</p>
              <p className="leading-relaxed">{order.shippingAddress?.street}</p>
              <p>{order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.pinCode}</p>
            </div>

            {/* Payment status */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1">
                <Truck size={14} className="text-saree-maroon" /> Payment & Delivery status
              </h4>
              <p>Payment Method: <span className="font-semibold text-gray-700">{order.paymentMethod}</span></p>
              <p>Payment Status: <span className={`font-semibold ${order.paymentStatus === 'Paid' ? 'text-saree-emerald' : 'text-saree-gold'}`}>{order.paymentStatus}</span></p>
              <p>Delivery Status: <span className="font-semibold text-saree-maroon">{order.orderStatus}</span></p>
            </div>

          </div>

        </div>

      </div>

      {/* 3. Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          to="/orders"
          className="px-6 py-2.5 border border-saree-maroon text-saree-maroon hover:bg-saree-maroon hover:text-white font-semibold text-sm uppercase tracking-wider rounded shadow transition text-center"
        >
          Track My Order
        </Link>
        <Link
          to="/shop"
          className="px-6 py-2.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-sm uppercase tracking-wider rounded shadow transition text-center"
        >
          Continue Shopping
        </Link>
      </div>

    </div>
  );
};

export default OrderConfirmation;
