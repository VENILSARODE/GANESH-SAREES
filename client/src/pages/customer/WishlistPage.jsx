import React from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';
import { Heart, Trash2, ShoppingCart, ShoppingBag } from 'lucide-react';
import Loader from '../../components/common/Loader';
import { getImageUrl } from '../../utils/imageHelper';

const WishlistPage = () => {
  const { wishlist, loading, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { isOnlineSellingEnabled, isShowProductPrice } = useStore();
  const toast = useToast();

  const handleRemove = async (productId) => {
    const res = await toggleWishlist(productId);
    if (res.success) {
      toast.showToast(res.message, 'success');
    } else {
      toast.showToast(res.message, 'error');
    }
  };

  const handleMoveToCart = async (e, product) => {
    e.preventDefault();
    if (product.stockQuantity <= 0) {
      toast.showToast('Saree is out of stock', 'warning');
      return;
    }
    // Add to cart
    const cartRes = await addToCart(product._id, 1);
    if (cartRes.success) {
      toast.showToast(cartRes.message, 'success');
      // Remove from wishlist
      await toggleWishlist(product._id);
    } else {
      toast.showToast(cartRes.message, 'error');
    }
  };

  if (loading && !wishlist) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader size="large" color="gold" />
      </div>
    );
  }

  const products = wishlist?.products || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold font-playfair text-saree-charcoal mb-8">My Wishlist</h1>

      {products.length === 0 ? (
        <div className="text-center py-20 bg-white border border-saree-goldLight/20 rounded-lg shadow-sm">
          <Heart size={48} className="mx-auto text-saree-gold mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">Your wishlist is empty!</h2>
          <p className="text-sm text-gray-500 mb-6">Browse and save your favorite sarees to buy them later.</p>
          <Link
            to="/shop"
            className="inline-block px-8 py-3 bg-saree-maroon text-white font-semibold rounded text-sm uppercase tracking-wider shadow hover:bg-saree-gold hover:text-saree-charcoal transition"
          >
            Start Exploring
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {products.map((product) => {
            const outOfStock = product.stockQuantity <= 0;

            return (
              <div
                key={product._id}
                className="group relative bg-[#FFFDF9] border border-saree-goldLight/30 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col h-full"
              >
                {/* Image */}
                <Link to={`/product/${product.slug}`} className="block relative overflow-hidden aspect-[3/4] bg-gray-50 flex-shrink-0">
                  <img
                    src={getImageUrl(product.coverImage)}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80';
                    }}
                  />
                  {outOfStock && (
                    <span className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-bold text-xs uppercase tracking-wider">
                      Out Of Stock
                    </span>
                  )}
                </Link>

                {/* Info details */}
                <div className="p-3 sm:p-4 flex flex-col flex-grow">
                  <span className="text-[10px] uppercase tracking-widest text-saree-gold font-bold mb-1">
                    {product.fabric}
                  </span>
                  
                  <Link to={`/product/${product.slug}`} className="hover:text-saree-maroon transition-colors flex-grow">
                    <h3 className="font-playfair text-sm font-bold text-saree-charcoal line-clamp-2 leading-tight">
                      {product.name}
                    </h3>
                  </Link>

                  <div className="mt-3 flex items-baseline gap-2">
                    {isShowProductPrice ? (
                      <>
                        <span className="text-sm font-bold text-saree-maroon">
                          ₹{product.sellingPrice.toLocaleString('en-IN')}
                        </span>
                        {product.originalPrice > product.sellingPrice && (
                          <span className="text-xs text-gray-400 line-through">
                            ₹{product.originalPrice.toLocaleString('en-IN')}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs font-bold text-saree-maroon font-playfair">
                        Price on Request
                      </span>
                    )}
                  </div>

                  {/* Actions buttons */}
                  <div className="grid grid-cols-5 gap-2 mt-4 pt-3 border-t border-gray-100">
                    {isOnlineSellingEnabled && isShowProductPrice ? (
                      <button
                        onClick={(e) => handleMoveToCart(e, product)}
                        disabled={outOfStock}
                        className={`col-span-4 py-2 px-3 flex items-center justify-center gap-1.5 rounded font-semibold text-[11px] uppercase tracking-wider shadow transition ${
                          outOfStock
                            ? 'bg-gray-100 border border-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                            : 'bg-saree-maroon text-white hover:bg-saree-gold hover:text-saree-charcoal'
                        }`}
                      >
                        <ShoppingCart size={14} /> Add to Bag
                      </button>
                    ) : (
                      <Link
                        to={`/product/${product.slug}`}
                        className="col-span-4 py-2 px-3 flex items-center justify-center gap-1.5 rounded font-semibold text-[11px] uppercase tracking-wider shadow bg-saree-maroon text-white hover:bg-saree-gold hover:text-saree-charcoal transition text-center"
                      >
                        View Piece
                      </Link>
                    )}
                    
                    <button
                      onClick={() => handleRemove(product._id)}
                      className="col-span-1 border border-saree-goldLight hover:border-saree-maroon text-gray-400 hover:text-saree-maroon rounded flex items-center justify-center transition-colors"
                      title="Remove from wishlist"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default WishlistPage;
