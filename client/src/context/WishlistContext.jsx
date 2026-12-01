import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const [wishlist, setWishlist] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = async () => {
    if (!user) {
      setWishlist(null);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/wishlist');
      if (res.data.success) {
        setWishlist(res.data.wishlist);
      }
    } catch (err) {
      console.error('Error fetching wishlist', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, [user]);

  const toggleWishlist = async (productId) => {
    if (!user) return { success: false, message: 'Please log in to manage your wishlist.' };

    const isWishlisted = isInWishlist(productId);

    try {
      if (isWishlisted) {
        const res = await api.delete(`/wishlist/${productId}`);
        if (res.data.success) {
          setWishlist(res.data.wishlist);
          return { success: true, added: false, message: 'Removed from wishlist.' };
        }
      } else {
        const res = await api.post('/wishlist', { productId });
        if (res.data.success) {
          setWishlist(res.data.wishlist);
          return { success: true, added: true, message: 'Added to wishlist!' };
        }
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to toggle wishlist' };
    }
  };

  const isInWishlist = (productId) => {
    if (!productId || !wishlist || !Array.isArray(wishlist.products)) return false;
    const targetIdStr = String(productId);
    return wishlist.products.some(p => {
      if (!p) return false;
      const id = p._id || p;
      return id ? String(id) === targetIdStr : false;
    });
  };

  return (
    <WishlistContext.Provider value={{
      wishlist,
      loading,
      fetchWishlist,
      toggleWishlist,
      isInWishlist
    }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
