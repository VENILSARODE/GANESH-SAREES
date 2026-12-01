import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';
import { getImageUrl } from '../../utils/imageHelper';
import { getAllProductColorOptions } from '../../utils/colorHelper';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { isOnlineSellingEnabled, isShowProductPrice } = useStore();

  if (!product || !product._id) return null;

  const isWishlisted = isInWishlist(product._id);
  
  // Calculate total color options and stock
  const colorOptions = getAllProductColorOptions(product);
  const hasVariants = colorOptions.length > 1;
  const totalStock = hasVariants 
    ? colorOptions.reduce((acc, v) => (v && v.isActive ? acc + (v.stockQuantity || 0) : acc), 0)
    : (product.stockQuantity || 0);
  const outOfStock = totalStock <= 0;

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await toggleWishlist(product._id);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) {
      showToast('Product is out of stock', 'warning');
      return;
    }
    if (hasVariants) {
      // Navigate to product detail page to select variant color
      showToast('Please select a color variant.', 'info');
      navigate(`/product/${product.slug}`);
      return;
    }
    const res = await addToCart(product._id, 1);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  const recordProductClick = () => {
    try {
      const prodId = product._id || product.slug;
      const y = window.scrollY || window.pageYOffset || 0;
      const cardEl = document.getElementById(`product-card-${prodId}`);
      const offset = cardEl ? cardEl.getBoundingClientRect().top : 100;
      const currentPath = window.location.pathname + window.location.search;

      window.__last_clicked_product = {
        id: String(prodId),
        slug: String(product.slug || ''),
        scrollY: y,
        cardTopOffset: offset,
        path: currentPath
      };

      sessionStorage.setItem('gs_restore_product_id', String(prodId));
      sessionStorage.setItem('gs_restore_product_slug', String(product.slug || ''));
      sessionStorage.setItem('gs_restore_scroll_y', String(y));
      sessionStorage.setItem('gs_restore_card_offset', String(offset));
      sessionStorage.setItem('gs_restore_from_path', currentPath);
    } catch (e) {}
  };

  const sellingPriceVal = product.sellingPrice || 0;
  const originalPriceVal = product.originalPrice || 0;

  return (
    <div
      id={`product-card-${product._id || product.slug}`}
      data-product-id={product._id}
      data-product-slug={product.slug}
      onClick={recordProductClick}
      className="group relative bg-[#FFFDF9] border border-saree-goldLight/30 rounded-lg overflow-hidden shadow-sm hover:shadow-md hover:border-saree-gold/50 transition-all duration-300 flex flex-col h-full"
    >
      {/* Product Image section */}
      <Link
        to={`/product/${product.slug}`}
        onClick={recordProductClick}
        className="block relative overflow-hidden aspect-[3/4] bg-gray-50 flex-shrink-0"
      >
        <img
          src={getImageUrl(product.coverImage, 'thumbnail')}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80';
          }}
        />

        {/* Wishlist Icon */}
        <button
          onClick={handleWishlistToggle}
          className="absolute top-3 right-3 p-2 bg-white/80 hover:bg-white rounded-full shadow-sm text-gray-600 hover:text-saree-maroon transition-colors z-10"
        >
          <Heart size={18} fill={isWishlisted ? '#7A1C1C' : 'none'} className={isWishlisted ? 'text-saree-maroon' : ''} />
        </button>

        {/* Promotional Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {product.bestSeller && (
            <span className="bg-saree-gold text-saree-charcoal text-[9px] uppercase tracking-wider font-bold px-2 py-1 rounded-sm shadow-sm">
              Best Seller
            </span>
          )}
          {product.newArrival && (
            <span className="bg-saree-maroon text-white text-[9px] uppercase tracking-wider font-bold px-2 py-1 rounded-sm shadow-sm">
              New Arrival
            </span>
          )}
          {outOfStock && (
            <span className="bg-gray-800 text-white text-[9px] uppercase tracking-wider font-bold px-2 py-1 rounded-sm shadow-sm">
              Out Of Stock
            </span>
          )}
        </div>

        {/* Discount Badge */}
        {isShowProductPrice && product.discount > 0 && !outOfStock && (
          <div className="absolute bottom-3 left-3 bg-saree-pink text-white text-xs font-bold px-2 py-1 rounded">
            {product.discount}% OFF
          </div>
        )}
      </Link>

      {/* Info Body */}
      <div className="p-3 sm:p-4 flex flex-col flex-grow">
        <span className="text-[10px] sm:text-xs uppercase tracking-widest text-saree-gold font-semibold mb-1">
          {product.category?.name || product.sareeType}
        </span>
        
        <Link to={`/product/${product.slug}`} onClick={recordProductClick} className="hover:text-saree-maroon transition-colors flex-grow">
          <h3 className="font-playfair text-sm sm:text-base font-bold text-saree-charcoal line-clamp-2 leading-snug">
            {product.name}
          </h3>
        </Link>

        {/* Spec bullet points */}
        <div className="mt-2 text-[11px] text-gray-500 flex gap-2 border-b border-gray-50 pb-2">
          <span>{product.fabric}</span>
          <span>&bull;</span>
          <span>{product.color}</span>
        </div>

        {/* Color swatches */}
        {hasVariants && (
          <div className="mt-2.5 flex items-center gap-1.5">
            <div className="flex -space-x-1 overflow-hidden">
              {colorOptions.slice(0, 4).map((v) => (
                <span
                  key={v._id}
                  className="w-3 h-3 rounded-full border border-white ring-1 ring-gray-100 block"
                  style={{ backgroundColor: v.colorCode }}
                  title={v.colorName}
                />
              ))}
            </div>
            {colorOptions.length > 4 && (
              <span className="text-[9px] text-gray-500 font-bold font-sans">
                +{colorOptions.length - 4}
              </span>
            )}
            <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold ml-auto">
              {colorOptions.length} Colors
            </span>
          </div>
        )}

        {/* Pricing & Cart Action */}
        <div className="mt-3 flex items-center justify-between pt-1">
          {isShowProductPrice ? (
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-bold text-saree-maroon">
                ₹{sellingPriceVal.toLocaleString('en-IN')}
              </span>
              {originalPriceVal > sellingPriceVal && (
                <span className="text-xs text-gray-400 line-through">
                  MRP ₹{originalPriceVal.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-bold text-saree-maroon font-playfair tracking-wide">
                Price on Request
              </span>
            </div>
          )}

          {isOnlineSellingEnabled && isShowProductPrice && (
            <button
              onClick={handleAddToCart}
              disabled={outOfStock}
              className={`p-2 sm:p-2.5 rounded-full border transition-all duration-300 ${
                outOfStock
                  ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                  : 'border-saree-maroon/20 hover:border-saree-maroon text-saree-maroon hover:bg-saree-maroon hover:text-white'
              }`}
              title="Add to Cart"
            >
              <ShoppingCart size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
