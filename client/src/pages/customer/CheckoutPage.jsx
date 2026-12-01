import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { MapPin, Plus, ShieldCheck, CheckCircle } from 'lucide-react';

const CheckoutPage = () => {
  const { user, addAddress } = useAuth();
  const { cart, coupon, getCartTotals, clearCart, buyNowItem, clearBuyNowItem } = useCart();
  const { isOnlineSellingEnabled } = useStore();
  const toast = useToast();
  const navigate = useNavigate();

  const isBuyNowMode = !!buyNowItem;

  // States
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [loading, setLoading] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);

  // Address form inputs
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [country, setCountry] = useState('India');
  const [isDefault, setIsDefault] = useState(false);

  const { subTotal, shipping, discount, total } = getCartTotals(isBuyNowMode);

  useEffect(() => {
    if (!isOnlineSellingEnabled) {
      toast.showToast('Online ordering is currently unavailable. Please visit our store to purchase.', 'info');
      navigate('/cart');
      return;
    }

    if (!user) {
      toast.showToast('Please login to checkout', 'warning');
      navigate('/login?redirect=checkout');
      return;
    }

    if (isBuyNowMode) {
      if (!buyNowItem || !buyNowItem.product) {
        toast.showToast('Buy Now checkout details expired', 'warning');
        navigate('/');
        return;
      }
    } else {
      if (!cart || !cart.items || cart.items.length === 0) {
        toast.showToast('Your bag is empty', 'warning');
        navigate('/cart');
        return;
      }
    }

    // Set default selected address
    if (user.addresses && user.addresses.length > 0) {
      const defAddr = user.addresses.find(a => a.isDefault) || user.addresses[0];
      setSelectedAddressId(defAddr._id);
    }
  }, [user, cart, buyNowItem]);

  const handleAddressSubmit = async (e) => {
    e.preventDefault();
    if (!street || !city || !state || !pinCode) {
      toast.showToast('Please fill all address fields', 'warning');
      return;
    }
    setLoading(true);
    const res = await addAddress({ street, city, state, pinCode, country, isDefault });
    if (res.success) {
      toast.showToast('Address added successfully!', 'success');
      setShowAddressForm(false);
      // Reset inputs
      setStreet('');
      setCity('');
      setState('');
      setPinCode('');
    } else {
      toast.showToast(res.message, 'error');
    }
    setLoading(false);
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.showToast('Please select a shipping address', 'warning');
      return;
    }

    const selectedAddress = user.addresses.find(a => a._id === selectedAddressId);
    if (!selectedAddress) return;

    setLoading(true);

    const finishCheckout = () => {
      if (isBuyNowMode) {
        clearBuyNowItem();
      } else {
        clearCart();
      }
    };

    try {
      const orderPayload = {
        shippingAddress: {
          street: selectedAddress.street,
          city: selectedAddress.city,
          state: selectedAddress.state,
          pinCode: selectedAddress.pinCode,
          country: selectedAddress.country
        },
        paymentMethod,
        couponCode: coupon ? coupon.code : undefined,
        isBuyNow: isBuyNowMode,
        buyNowItem: isBuyNowMode ? {
          productId: buyNowItem.productId,
          variantId: buyNowItem.variantId,
          quantity: buyNowItem.quantity
        } : undefined
      };

      // 1. Create order on backend
      const res = await api.post('/orders', orderPayload);
      if (!res.data.success) {
        toast.showToast(res.data.message || 'Order creation failed', 'error');
        setLoading(false);
        return;
      }

      const dbOrder = res.data.order;
      const razorpayOrder = res.data.razorpayOrder;

      // 2. Handle payment flow
      if (paymentMethod === 'COD') {
        toast.showToast('Order placed successfully! Thank you.', 'success');
        finishCheckout();
        navigate(`/order-confirmation?orderId=${dbOrder._id}`);
      } else {
        // Razorpay Integration
        const isScriptLoaded = await loadRazorpayScript();
        
        // Check if Razorpay script is blocked or key is placeholder
        const isMockMode = !isScriptLoaded || razorpayOrder?.isMock;

        if (isMockMode) {
          toast.showToast('Razorpay Script blocked or in Mock Mode. Proposing simulated payment.', 'info');
          // Perform simulated mock payment confirmation on client
          setTimeout(async () => {
            try {
              const verifyRes = await api.post('/orders/verify', {
                razorpayOrderId: razorpayOrder ? razorpayOrder.id : `mock_order_${Date.now()}`,
                razorpayPaymentId: `pay_mock_${Date.now()}`,
                razorpaySignature: 'mock_signature_verification_success_123',
                orderId: dbOrder._id
              });

              if (verifyRes.data.success) {
                toast.showToast('Simulated Payment Verified!', 'success');
                finishCheckout();
                navigate(`/order-confirmation?orderId=${dbOrder._id}`);
              }
            } catch (err) {
              toast.showToast('Simulated payment validation failed.', 'error');
            } finally {
              setLoading(false);
            }
          }, 1500);
        } else {
          // Launch real Razorpay modal
          const options = {
            key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_placeholder_id',
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            name: 'Ganesh Sarees',
            description: 'Order Saree Purchase',
            order_id: razorpayOrder.id,
            handler: async function (response) {
              try {
                // Verify payment on server
                const verifyRes = await api.post('/orders/verify', {
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  orderId: dbOrder._id
                });

                if (verifyRes.data.success) {
                  toast.showToast('Payment Successful! Order Confirmed.', 'success');
                  finishCheckout();
                  navigate(`/order-confirmation?orderId=${dbOrder._id}`);
                }
              } catch (err) {
                toast.showToast('Payment verification check failed.', 'error');
              }
            },
            prefill: {
              name: user.name,
              email: user.email,
              contact: user.phone || '9999999999'
            },
            theme: {
              color: '#7A1C1C' // Maroon
            }
          };

          const rzp1 = new window.Razorpay(options);
          rzp1.open();
          setLoading(false);
        }
      }

    } catch (error) {
      toast.showToast(error.response?.data?.message || 'Something went wrong', 'error');
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold font-playfair text-saree-charcoal mb-8">Checkout</h1>

      {loading && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
          <div className="bg-white p-6 rounded shadow-lg flex flex-col items-center">
            <Loader size="medium" color="gold" />
            <p className="text-sm font-semibold mt-4 text-saree-charcoal">Processing your order. Please wait...</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* Left Columns: Address & Payment Select */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* 1. SHIPPING ADDRESS */}
          <div className="bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-saree-charcoal flex items-center gap-1.5">
                <MapPin size={20} className="text-saree-maroon" /> Shipping Address
              </h2>
              <button
                onClick={() => setShowAddressForm(!showAddressForm)}
                className="flex items-center gap-1 text-xs font-semibold text-saree-maroon hover:text-saree-gold border border-saree-maroon/20 rounded px-2.5 py-1.5"
              >
                <Plus size={14} /> Add Address
              </button>
            </div>

            {/* Address input form */}
            {showAddressForm && (
              <form onSubmit={handleAddressSubmit} className="bg-saree-cream/40 border border-saree-goldLight/30 p-4 rounded-lg space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Street Address</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      required
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">City</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">State</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Pin Code</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      placeholder="6-digit pin code"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      required
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Country</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      defaultValue="India"
                      readOnly
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isDefault"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />
                  <label htmlFor="isDefault" className="text-xs text-gray-600">Set as default shipping address</label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="px-4 py-2 border rounded text-xs uppercase font-semibold hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded text-xs uppercase font-semibold shadow"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}

            {/* Selectable address list */}
            {user.addresses && user.addresses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {user.addresses.map((addr) => (
                  <div
                    key={addr._id}
                    onClick={() => setSelectedAddressId(addr._id)}
                    className={`cursor-pointer border p-4 rounded-lg relative transition flex flex-col justify-between ${
                      selectedAddressId === addr._id
                        ? 'border-saree-maroon bg-saree-maroon/5 shadow-sm'
                        : 'border-saree-goldLight/20 hover:border-saree-goldLight'
                    }`}
                  >
                    <div className="space-y-1 text-sm text-gray-600">
                      <p className="font-bold text-gray-800 flex items-center gap-1">
                        {user.name} {addr.isDefault && <span className="bg-saree-gold/20 text-saree-gold text-[9px] px-1.5 py-0.5 rounded font-semibold uppercase">Default</span>}
                      </p>
                      <p className="leading-relaxed">{addr.street}</p>
                      <p>{addr.city}, {addr.state} - {addr.pinCode}</p>
                      <p>{addr.country}</p>
                    </div>

                    <div className="absolute top-4 right-4">
                      <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedAddressId === addr._id ? 'border-saree-maroon bg-saree-maroon' : 'border-gray-300'}`}>
                        {selectedAddressId === addr._id && <CheckCircle size={12} className="text-white fill-current" />}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              !showAddressForm && (
                <div className="text-center py-6 border border-dashed border-gray-200 rounded-lg">
                  <p className="text-xs text-gray-500 mb-2">No delivery addresses found. Please add a shipping address.</p>
                </div>
              )
            )}
          </div>

          {/* 2. PAYMENT METHODS */}
          <div className="bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-saree-charcoal border-b border-gray-100 pb-3 flex items-center gap-1.5">
              <ShieldCheck size={20} className="text-saree-maroon" /> Payment Method
            </h2>

            <div className="flex flex-col sm:flex-row gap-4">
              <label className={`flex-1 border p-4 rounded-lg relative cursor-pointer transition flex items-center gap-3 select-none ${paymentMethod === 'COD' ? 'border-saree-maroon bg-saree-maroon/5' : 'border-saree-goldLight/20'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="accent-saree-maroon"
                />
                <div>
                  <p className="font-bold text-sm text-gray-800">Cash on Delivery (COD)</p>
                  <p className="text-xs text-gray-500">Pay cash upon secure delivery to your doorstep.</p>
                </div>
              </label>

              <label className={`flex-1 border p-4 rounded-lg relative cursor-pointer transition flex items-center gap-3 select-none ${paymentMethod === 'Razorpay' ? 'border-saree-maroon bg-saree-maroon/5' : 'border-saree-goldLight/20'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="Razorpay"
                  checked={paymentMethod === 'Razorpay'}
                  onChange={() => setPaymentMethod('Razorpay')}
                  className="accent-saree-maroon"
                />
                <div>
                  <p className="font-bold text-sm text-gray-800">Razorpay Secure Payment</p>
                  <p className="text-xs text-gray-500">Pay online securely via Cards, UPI, Netbanking, or Wallets.</p>
                </div>
              </label>
            </div>
          </div>

        </div>

        {/* Right Column: Order Summary Checklist */}
        <div className="bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm h-fit space-y-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-saree-maroon border-b border-gray-100 pb-3">
            Order Review
          </h2>

          {/* Cart / Buy Now items mini list */}
          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            {(isBuyNowMode && buyNowItem
              ? [
                  {
                    _id: buyNowItem.variantId || buyNowItem.productId,
                    product: buyNowItem.product,
                    colorName: buyNowItem.colorName,
                    quantity: buyNowItem.quantity,
                    price: buyNowItem.price,
                    coverImage: buyNowItem.coverImage,
                    sku: buyNowItem.sku,
                    isVariant: !!buyNowItem.variantId
                  }
                ]
              : (cart?.items?.map(item => {
                  const product = item.product;
                  if (!product) return null;
                  const isVariant = !!item.variantId;
                  let variantCover = product.coverImage;
                  let variantSku = product.sku;
                  let variantPrice = product.sellingPrice;
                  if (isVariant && product.variants) {
                    const variant = product.variants.find(v => v._id.toString() === item.variantId.toString());
                    if (variant) {
                      variantCover = variant.coverImage || product.coverImage;
                      variantSku = variant.sku;
                      variantPrice = variant.price || product.sellingPrice;
                    }
                  }
                  return {
                    _id: item._id,
                    product,
                    colorName: item.colorName,
                    quantity: item.quantity,
                    price: variantPrice,
                    coverImage: variantCover,
                    sku: variantSku,
                    isVariant
                  };
                }).filter(Boolean) || [])
            ).map((item) => (
              <div key={item._id} className="flex gap-3 text-xs border-b border-gray-50 pb-2.5 last:border-b-0 last:pb-0">
                <img
                  src={item.coverImage}
                  alt=""
                  className="w-10 h-14 object-cover rounded bg-gray-50"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=100&q=80';
                  }}
                />
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-800 truncate">{item.product?.name || 'Saree Product'}</h4>
                  {item.isVariant && (
                    <p className="text-[10px] text-gray-500 font-medium">Color: {item.colorName}</p>
                  )}
                  <p className="text-gray-400 text-[10px]">Qty: {item.quantity} &bull; {item.sku}</p>
                </div>
                <span className="font-bold text-gray-700">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>

          {/* Price details breakdown */}
          <div className="border-t border-gray-100 pt-4 space-y-2 text-xs text-gray-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-medium text-gray-800">₹{subTotal.toLocaleString('en-IN')}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-saree-emerald">
                <span>Coupon Applied</span>
                <span>- ₹{discount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping Cost</span>
              <span className="font-medium text-gray-800">
                {shipping === 0 ? <span className="text-saree-emerald font-semibold">FREE</span> : `₹${shipping}`}
              </span>
            </div>
          </div>

          {/* Grand total */}
          <div className="flex justify-between items-baseline pt-4 border-t border-gray-100">
            <span className="font-bold text-gray-800 text-sm">Amount Payable</span>
            <span className="font-bold text-saree-maroon text-lg">₹{total.toLocaleString('en-IN')}</span>
          </div>

          {/* Action button */}
          <button
            onClick={handlePlaceOrder}
            disabled={!selectedAddressId}
            className={`w-full py-3 flex items-center justify-center gap-1.5 rounded font-semibold text-xs uppercase tracking-wider shadow transition duration-300 ${
              !selectedAddressId
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed shadow-none'
                : 'bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal'
            }`}
          >
            {paymentMethod === 'COD' ? 'Place COD Order' : 'Pay Online Securely'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default CheckoutPage;
