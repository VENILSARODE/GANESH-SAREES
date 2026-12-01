import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);
  const [coupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState(null);

  // Temporary Buy Now checkout state
  const [buyNowItem, setBuyNowItemState] = useState(() => {
    try {
      const stored = sessionStorage.getItem('buyNowItem');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const setBuyNowItem = (item) => {
    setBuyNowItemState(item);
    if (item) {
      sessionStorage.setItem('buyNowItem', JSON.stringify(item));
    } else {
      sessionStorage.removeItem('buyNowItem');
    }
  };

  const clearBuyNowItem = () => {
    setBuyNowItemState(null);
    sessionStorage.removeItem('buyNowItem');
  };

  const fetchCart = async () => {
    if (!user) {
      setCart(null);
      setCoupon(null);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/cart');
      if (res.data.success) {
        setCart(res.data.cart);
      }
    } catch (err) {
      console.error('Error fetching cart', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [user]);

  const addToCart = async (productId, quantity = 1, variantId) => {
    if (!user) return { success: false, message: 'Please log in to add items to cart.' };
    try {
      const res = await api.post('/cart', { productId, quantity, variantId });
      if (res.data.success) {
        setCart(res.data.cart);
        // Refresh coupon validation in case subtotal changed
        if (coupon) {
          revalidateCoupon(res.data.cart, coupon.code);
        }
        return { success: true, message: 'Added to cart successfully!' };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to add to cart' };
    }
  };

  const updateQty = async (productId, quantity, variantId) => {
    try {
      const res = await api.put('/cart', { productId, quantity, variantId });
      if (res.data.success) {
        setCart(res.data.cart);
        // Refresh coupon validation
        if (coupon) {
          revalidateCoupon(res.data.cart, coupon.code);
        }
        return { success: true };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to update quantity' };
    }
  };

  const removeFromCart = async (productId, variantId) => {
    try {
      const url = `/cart/${productId}${variantId ? `?variantId=${variantId}` : ''}`;
      const res = await api.delete(url);
      if (res.data.success) {
        setCart(res.data.cart);
        // Refresh coupon validation
        if (coupon) {
          revalidateCoupon(res.data.cart, coupon.code);
        }
        return { success: true, message: 'Removed from cart.' };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to remove item' };
    }
  };

  const revalidateCoupon = async (currentCart, code) => {
    const subTotal = currentCart.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    try {
      const res = await api.post('/coupons/validate', { code, amount: subTotal });
      if (res.data.success) {
        setCoupon(res.data);
        setCouponError(null);
      }
    } catch (err) {
      setCoupon(null);
      setCouponError(err.response?.data?.message || 'Coupon validation failed');
    }
  };

  const applyCoupon = async (code) => {
    if (!cart || cart.items.length === 0) return { success: false, message: 'Cart is empty' };
    setCouponError(null);
    const subTotal = cart.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    try {
      const res = await api.post('/coupons/validate', { code, amount: subTotal });
      if (res.data.success) {
        setCoupon(res.data);
        return { success: true, message: 'Coupon applied successfully!' };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid coupon code';
      setCouponError(msg);
      return { success: false, message: msg };
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    setCouponError(null);
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart');
      setCart({ items: [] });
      setCoupon(null);
    } catch (err) {
      console.error('Error clearing cart', err);
    }
  };

  // Calculations helper
  const getCartTotals = (isBuyNowMode = false) => {
    if (isBuyNowMode && buyNowItem) {
      const itemPrice = buyNowItem.price || 0;
      const subTotal = itemPrice * (buyNowItem.quantity || 1);
      let discount = 0;
      if (coupon) {
        if (coupon.discountType === 'percentage') {
          discount = (subTotal * coupon.discountValue) / 100;
          if (coupon.maxDiscount && discount > coupon.maxDiscount) {
            discount = coupon.maxDiscount;
          }
        } else {
          discount = coupon.discountValue;
        }
      }
      const shipping = subTotal >= 1500 ? 0 : 100;
      const total = Math.max(0, subTotal - discount + shipping);
      return { subTotal, shipping, discount, total };
    }

    if (!cart || !cart.items || cart.items.length === 0) {
      return { subTotal: 0, shipping: 0, discount: 0, total: 0 };
    }

    const subTotal = cart.items.reduce((acc, item) => {
      let price = item.price;
      if (item.product && item.product.variants && item.variantId) {
        const variant = item.product.variants.find(v => v._id.toString() === item.variantId.toString());
        if (variant) {
          price = variant.price || item.product.sellingPrice;
        }
      } else if (item.product) {
        price = item.product.sellingPrice;
      }
      return acc + (price * item.quantity);
    }, 0);

    let discount = 0;
    if (coupon) {
      if (coupon.discountType === 'percentage') {
        discount = (subTotal * coupon.discountValue) / 100;
        if (coupon.maxDiscount && discount > coupon.maxDiscount) {
          discount = coupon.maxDiscount;
        }
      } else {
        discount = coupon.discountValue;
      }
    }

    const shipping = subTotal >= 1500 ? 0 : 100;
    const total = Math.max(0, subTotal - discount + shipping);

    return { subTotal, shipping, discount, total };
  };

  return (
    <CartContext.Provider value={{
      cart,
      loading,
      coupon,
      couponError,
      buyNowItem,
      setBuyNowItem,
      clearBuyNowItem,
      fetchCart,
      addToCart,
      updateQty,
      removeFromCart,
      applyCoupon,
      removeCoupon,
      clearCart,
      getCartTotals
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
