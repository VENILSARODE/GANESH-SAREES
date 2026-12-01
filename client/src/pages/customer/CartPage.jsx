import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';
import { Trash2, ShoppingBag, ArrowRight, Tag, Percent, X, MapPin, Store } from 'lucide-react';
import { getImageUrl } from '../../utils/imageHelper';
import Loader from '../../components/common/Loader';

const CartPage = () => {
  const { cart, loading, updateQty, removeFromCart, applyCoupon, removeCoupon, coupon, couponError, getCartTotals } = useCart();
  const { isOnlineSellingEnabled, settings: storeSettings } = useStore();
  const { showToast } = useToast();
  const toast = useToast();
  const navigate = useNavigate();

  const [couponCode, setCouponCode] = useState('');
  const [couponSubmitting, setCouponSubmitting] = useState(false);

  const { subTotal, shipping, discount, total } = getCartTotals();

  const handleQtyChange = async (productId, quantity, currentStock, variantId) => {
    if (quantity > currentStock) {
      toast.showToast(`Cannot increase. Only ${currentStock} pieces left in stock.`, 'warning');
      return;
    }
    const res = await updateQty(productId, quantity, variantId);
    if (!res.success) {
      toast.showToast(res.message, 'error');
    }
  };

  const handleRemove = async (productId, variantId) => {
    const res = await removeFromCart(productId, variantId);
    if (res.success) {
      toast.showToast(res.message, 'success');
    } else {
      toast.showToast(res.message, 'error');
    }
  };

  const handleCouponApply = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponSubmitting(true);
    const res = await applyCoupon(couponCode);
    if (res.success) {
      toast.showToast(res.message, 'success');
      setCouponCode('');
    } else {
      toast.showToast(res.message, 'error');
    }
    setCouponSubmitting(false);
  };

  if (loading && !cart) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader size="large" color="gold" />
      </div>
    );
  }

  const items = cart?.items || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold font-playfair text-saree-charcoal mb-6">Shopping Bag</h1>

      {!isOnlineSellingEnabled && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3 text-amber-900 text-xs">
          <Store size={20} className="text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-sm">Online Ordering Is Currently Unavailable</p>
            <p className="text-gray-700">
              {storeSettings?.storeName || 'Ganesh Sarees'} currently operates in <strong>Offline Store Mode</strong>. You can explore our pure handloom collections online and visit our physical store at <em>{storeSettings?.storeAddress || 'Main Bazar, Chandni Chowk, New Delhi'}</em> to purchase.
            </p>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="text-center py-20 bg-white border border-saree-goldLight/20 rounded-lg shadow-sm">
          <ShoppingBag size={48} className="mx-auto text-saree-gold mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">Your bag is empty!</h2>
          <p className="text-sm text-gray-500 mb-6">Explore our handloom masterpieces and add them to your bag.</p>
          <Link
            to="/shop"
            className="inline-block px-8 py-3 bg-saree-maroon text-white font-semibold rounded text-sm uppercase tracking-wider shadow hover:bg-saree-gold hover:text-saree-charcoal transition"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* Cart Items List */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const product = item.product;
              if (!product) return null;
              
              const isVariant = !!item.variantId;
              let variantSku = product.sku;
              let variantCover = product.coverImage;
              let variantStock = product.stockQuantity;
              let variantPrice = product.sellingPrice;
              let variantOriginalPrice = product.originalPrice;

              if (isVariant && product.variants) {
                const variant = product.variants.find(v => v._id.toString() === item.variantId.toString());
                if (variant) {
                  variantSku = variant.sku;
                  variantCover = variant.coverImage || product.coverImage;
                  variantStock = variant.stockQuantity;
                  variantPrice = variant.price || product.sellingPrice;
                  variantOriginalPrice = variant.originalPrice || product.originalPrice;
                }
              }

              const isOut = variantStock <= 0;

              return (
                <div
                  key={item._id}
                  className="flex flex-col sm:flex-row gap-4 bg-white border border-gray-100 p-4 rounded-lg shadow-sm"
                >
                  {/* Image */}
                  <Link to={`/product/${product.slug}`} className="w-24 h-32 flex-shrink-0 bg-gray-50 rounded overflow-hidden">
                    <img
                      src={getImageUrl(variantCover)}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=200&q=80';
                      }}
                    />
                  </Link>

                  {/* Info Details */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex justify-between items-start gap-4">
                        <Link to={`/product/${product.slug}`} className="hover:text-saree-maroon font-playfair font-bold text-sm sm:text-base text-gray-800 line-clamp-2">
                          {product.name}
                        </Link>
                        <button
                          onClick={() => handleRemove(product._id, item.variantId)}
                          className="text-gray-400 hover:text-saree-maroon transition-colors"
                          title="Remove item"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider">SKU: {variantSku}</p>
                      
                      {isVariant && (
                        <div className="flex items-center gap-1.5 py-0.5 text-xs text-gray-600">
                          <span className="font-semibold text-gray-500">Color:</span>
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white ring-1 ring-gray-200 block"
                            style={{ backgroundColor: item.colorCode }}
                          />
                          <span>{item.colorName}</span>
                        </div>
                      )}

                      <p className="text-xs text-saree-gold font-medium">Fabric: {product.fabric}</p>
                    </div>

                    {/* Quantity controls & Price */}
                    <div className="flex justify-between items-end mt-4">
                      {/* Qty selectors */}
                      <div className="flex items-center border border-saree-goldLight rounded overflow-hidden">
                        <button
                          onClick={() => handleQtyChange(product._id, item.quantity - 1, variantStock, item.variantId)}
                          className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 text-gray-600 font-bold border-r border-saree-goldLight"
                        >
                          -
                        </button>
                        <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => handleQtyChange(product._id, item.quantity + 1, variantStock, item.variantId)}
                          className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 text-gray-600 font-bold border-l border-saree-goldLight"
                        >
                          +
                        </button>
                      </div>

                      {/* Item Price details */}
                      <div className="text-right">
                        <span className="text-sm sm:text-base font-bold text-saree-charcoal">
                          ₹{(variantPrice * item.quantity).toLocaleString('en-IN')}
                        </span>
                        {variantOriginalPrice > variantPrice && (
                          <p className="text-xs text-gray-400 line-through">
                            ₹{(variantOriginalPrice * item.quantity).toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>

          {/* Cart Pricing Details & Coupon section */}
          <div className="space-y-6">
            
            {/* Coupon form */}
            <div className="bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon flex items-center gap-1.5">
                <Tag size={18} /> Apply Promo Code
              </h3>
              
              {coupon ? (
                <div className="flex items-center justify-between bg-saree-emerald/10 border border-saree-emerald/30 p-3 rounded text-saree-emerald">
                  <div className="text-xs">
                    <span className="font-bold">{coupon.code}</span> applied successfully!
                  </div>
                  <button onClick={removeCoupon} className="hover:text-saree-maroon focus:outline-none">
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCouponApply} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter Coupon Code"
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold uppercase"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={couponSubmitting || !couponCode.trim()}
                    className="px-4 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal text-xs font-semibold uppercase tracking-wider rounded shadow transition disabled:opacity-50"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponError && <p className="text-xs text-saree-pink font-semibold">{couponError}</p>}
            </div>

            {/* Order Summary breakdown */}
            <div className="bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon border-b border-gray-100 pb-3">
                Order Summary
              </h3>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Bag Subtotal</span>
                  <span className="font-medium text-gray-800">₹{subTotal.toLocaleString('en-IN')}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-saree-emerald">
                    <span>Coupon Discount</span>
                    <span>- ₹{discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping Charges</span>
                  <span className="font-medium text-gray-800">
                    {shipping === 0 ? <span className="text-saree-emerald font-semibold">FREE</span> : `₹${shipping}`}
                  </span>
                </div>
                {shipping > 0 && (
                  <p className="text-[10px] text-gray-400 text-right">Add ₹{Math.max(0, 1500 - subTotal)} more for FREE shipping</p>
                )}
              </div>

              <div className="flex justify-between items-baseline pt-4 border-t border-gray-100">
                <span className="font-bold text-gray-800 text-base">Estimated Total</span>
                <span className="font-bold text-saree-maroon text-xl">₹{total.toLocaleString('en-IN')}</span>
              </div>

              {isOnlineSellingEnabled ? (
                <button
                  onClick={() => navigate('/checkout')}
                  className="w-full mt-4 flex items-center justify-center gap-2 py-3 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-sm uppercase tracking-wider rounded shadow transition duration-300"
                >
                  Proceed to Checkout
                  <ArrowRight size={16} />
                </button>
              ) : (
                <div className="mt-4 space-y-2">
                  <a
                    href="#store-contact-footer"
                    onClick={(e) => {
                      e.preventDefault();
                      const footer = document.getElementById('store-contact-footer') || document.querySelector('footer');
                      if (footer) footer.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded shadow transition duration-300 cursor-pointer"
                  >
                    <MapPin size={16} />
                    Visit Store to Purchase
                  </a>
                  <p className="text-[11px] text-center text-gray-500 italic">
                    Checkout is disabled in Offline Catalogue mode.
                  </p>
                </div>
              )}

              <div className="text-center pt-2">
                <Link to="/shop" className="text-xs text-gray-500 hover:text-saree-maroon underline">
                  Continue Shopping
                </Link>
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};

export default CartPage;
