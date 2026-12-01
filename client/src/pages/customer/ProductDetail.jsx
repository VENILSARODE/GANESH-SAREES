import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Loader, { PageLoader } from '../../components/common/Loader';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { Heart, ShoppingBag, ShieldCheck, RefreshCw, Star, MessageSquare, Zap, X, ChevronLeft, ChevronRight, Maximize2, MapPin, MessageCircle, Check } from 'lucide-react';
import ProductCard from '../../components/product/ProductCard';
import { ProductDetailSkeleton } from '../../components/product/ProductCardSkeleton';
import RenderColdStartBanner from '../../components/common/RenderColdStartBanner';
import { getImageUrl, getNormalizedGallery, getImageIdentity, getVariantOrProductGallery, getVariantOrProductCover } from '../../utils/imageHelper';
import { getAllProductColorOptions } from '../../utils/colorHelper';
import { formatDate } from '../../utils/dateHelper';

const ProductDetail = () => {
  const { key } = useParams();
  const { addToCart, setBuyNowItem } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { isOnlineSellingEnabled, isShowProductPrice, settings: storeSettings } = useStore();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [submittingBuyNow, setSubmittingBuyNow] = useState(false);

  // Mobile sticky bar state
  const [showStickyBar, setShowStickyBar] = useState(false);

  // Touch swipe references for smooth gesture tracking
  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);
  const touchEndXRef = useRef(0);
  const touchEndYRef = useRef(0);
  const isSwipingRef = useRef(false);

  // Lightbox state
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Review Form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Similar Products state
  const [similarProducts, setSimilarProducts] = useState([]);
  const [similarPage, setSimilarPage] = useState(1);
  const [similarHasMore, setSimilarHasMore] = useState(false);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [similarLoadingMore, setSimilarLoadingMore] = useState(false);

  const fetchSimilarProducts = async (prodKey, pageNum = 1) => {
    if (pageNum === 1) {
      setSimilarLoading(true);
      setSimilarProducts([]);
      setSimilarPage(1);
      setSimilarHasMore(false);
    } else {
      setSimilarLoadingMore(true);
    }

    try {
      const res = await api.get(`/products/slug/${encodeURIComponent(prodKey)}/similar?limit=4&page=${pageNum}`);
      if (res.data && res.data.success && Array.isArray(res.data.products)) {
        if (pageNum === 1) {
          setSimilarProducts(res.data.products);
        } else {
          setSimilarProducts(prev => [...(Array.isArray(prev) ? prev : []), ...res.data.products]);
        }
        setSimilarHasMore(!!res.data.hasMore);
        setSimilarPage(pageNum);
      } else {
        if (pageNum === 1) setSimilarProducts([]);
        setSimilarHasMore(false);
      }
    } catch (err) {
      console.error('Failed to load similar products', err);
      if (pageNum === 1) setSimilarProducts([]);
      setSimilarHasMore(false);
    } finally {
      setSimilarLoading(false);
      setSimilarLoadingMore(false);
    }
  };

  const handleLoadMoreSimilar = () => {
    if (similarLoadingMore || !similarHasMore) return;
    fetchSimilarProducts(key, similarPage + 1);
  };

  const fetchProduct = async () => {
    setLoading(true);
    setProduct(null);
    setSelectedVariant(null);
    setActiveImage('');
    setQuantity(1);
    setIsLightboxOpen(false);

    try {
      const res = await api.get(`/products/slug/${encodeURIComponent(key)}`);
      if (res.data && res.data.success && res.data.product) {
        const prod = res.data.product;
        setProduct(prod);
        setReviews(res.data.reviews || []);
        
        const colorOptions = getAllProductColorOptions(prod);
        if (colorOptions.length > 0) {
          const defaultOpt = colorOptions.find(o => o.isActive && o.stockQuantity > 0)
            || colorOptions.find(o => o.isActive)
            || colorOptions[0];
          setSelectedVariant(defaultOpt || null);
          const gallery = getVariantOrProductGallery(prod, defaultOpt);
          setActiveImage(gallery[0] || getVariantOrProductCover(prod, defaultOpt));
        } else {
          setSelectedVariant(null);
          const gallery = getVariantOrProductGallery(prod, null);
          setActiveImage(gallery[0] || getVariantOrProductCover(prod, null));
        }
      } else {
        setProduct(null);
      }
    } catch (err) {
      console.error('Failed to load product details', err);
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (key) {
      fetchProduct();
      fetchSimilarProducts(key, 1);
    }
    window.scrollTo(0, 0);
  }, [key]);

  // Scroll detection for sticky bottom bar on mobile
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 450) {
        setShowStickyBar(true);
      } else {
        setShowStickyBar(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keyboard navigation & body scroll locking for Lightbox
  useEffect(() => {
    if (!isLightboxOpen) return;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <RenderColdStartBanner isDataLoading={loading} />
        <ProductDetailSkeleton />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold mb-4">Saree not found</h2>
        <Link to="/shop" className="px-6 py-2 bg-saree-maroon text-white font-semibold rounded">
          Back to Shop
        </Link>
      </div>
    );
  }

  const colorOptions = getAllProductColorOptions(product);
  const hasVariants = colorOptions.length > 1;
  const currentStock = (selectedVariant)
    ? (selectedVariant.stockQuantity || 0)
    : (product.stockQuantity || 0);

  const outOfStock = hasVariants
    ? colorOptions.reduce((acc, v) => (v && v.isActive ? acc + (v.stockQuantity || 0) : acc), 0) <= 0
    : (product.stockQuantity || 0) <= 0;

  const isWishlisted = product._id ? isInWishlist(product._id) : false;

  const currentPrice = (selectedVariant)
    ? (selectedVariant.price || product.sellingPrice || 0)
    : (product.sellingPrice || 0);

  const currentOriginalPrice = (selectedVariant)
    ? (selectedVariant.originalPrice || product.originalPrice || 0)
    : (product.originalPrice || 0);

  const currentDiscount = (selectedVariant)
    ? (selectedVariant.discount || product.discount || 0)
    : (product.discount || 0);

  const currentSku = (selectedVariant)
    ? (selectedVariant.sku || product.sku || '')
    : (product.sku || '');

  const allAvailableColors = colorOptions.length > 0
    ? [...new Set(colorOptions.map(c => c.colorName).filter(Boolean))].join(', ')
    : (product.color || 'Standard');

  const productRating = Number(product?.ratings ?? product?.rating ?? product?.averageRating ?? 0);
  const productReviewsCount = Number(product?.reviewsCount ?? product?.reviewCount ?? (Array.isArray(reviews) ? reviews.length : 0));

  const imageGallery = getVariantOrProductGallery(product, selectedVariant);

  const handleSelectVariant = (variant) => {
    setSelectedVariant(variant);
    const gallery = getVariantOrProductGallery(product, variant);
    setActiveImage(gallery[0] || getVariantOrProductCover(product, variant));
    setQuantity(1); // reset quantity to 1 when changing color
  };

  const scrollToSwatches = () => {
    const el = document.getElementById('color-swatches-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleAddToCart = async () => {
    if (hasVariants && !selectedVariant) {
      showToast('Please select a color.', 'warning');
      scrollToSwatches();
      return;
    }
    
    const availableStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;
    if (availableStock <= 0) {
      showToast('Selected variant is out of stock', 'warning');
      return;
    }

    if (availableStock < quantity) {
      showToast(`Cannot add more than available stock (${availableStock})`, 'warning');
      return;
    }

    const targetVariantId = (selectedVariant && !selectedVariant.isBase) ? selectedVariant._id : undefined;
    const res = await addToCart(product._id, quantity, targetVariantId);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  const handleBuyNow = async () => {
    if (submittingBuyNow) return;

    if (hasVariants && !selectedVariant) {
      showToast('Please select a color.', 'warning');
      scrollToSwatches();
      return;
    }

    const availableStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;
    if (availableStock <= 0) {
      showToast('Selected variant is out of stock', 'warning');
      return;
    }

    if (availableStock < quantity) {
      showToast(`Only ${availableStock} pieces available in stock.`, 'warning');
      return;
    }

    setSubmittingBuyNow(true);

    try {
      const isBaseOption = !selectedVariant || selectedVariant.isBase;
      const item = {
        productId: product._id,
        variantId: isBaseOption ? undefined : selectedVariant._id,
        quantity,
        product,
        variant: isBaseOption ? null : selectedVariant,
        price: selectedVariant ? (selectedVariant.price || product.sellingPrice) : product.sellingPrice,
        colorName: selectedVariant ? selectedVariant.colorName : product.color,
        colorCode: selectedVariant ? selectedVariant.colorCode : null,
        sku: selectedVariant ? selectedVariant.sku : product.sku,
        coverImage: getVariantOrProductCover(product, selectedVariant)
      };

      setBuyNowItem(item);

      if (!user) {
        showToast('Please login to complete your purchase', 'info');
        navigate('/login?redirect=checkout');
        return;
      }

      navigate('/checkout');
    } catch (err) {
      showToast('Failed to initialize Buy Now checkout', 'error');
    } finally {
      setSubmittingBuyNow(false);
    }
  };

  const handleVisitStore = () => {
    const footerContact = document.getElementById('store-contact-footer') || document.querySelector('footer');
    if (footerContact) {
      footerContact.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleWishlistToggle = async () => {
    const res = await toggleWishlist(product._id);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      showToast('Please write a comment', 'warning');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.post(`/products/${product._id}/reviews`, { rating, comment });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        setComment('');
        fetchProduct();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Main Image Gallery Swipe Handlers
  const handleMainTouchStart = (e) => {
    if (!e.targetTouches || e.targetTouches.length === 0) return;
    touchStartXRef.current = e.targetTouches[0].clientX;
    touchStartYRef.current = e.targetTouches[0].clientY;
    touchEndXRef.current = e.targetTouches[0].clientX;
    touchEndYRef.current = e.targetTouches[0].clientY;
    isSwipingRef.current = false;
  };

  const handleMainTouchMove = (e) => {
    if (!e.targetTouches || e.targetTouches.length === 0) return;
    touchEndXRef.current = e.targetTouches[0].clientX;
    touchEndYRef.current = e.targetTouches[0].clientY;
    const deltaX = touchStartXRef.current - touchEndXRef.current;
    const deltaY = touchStartYRef.current - touchEndYRef.current;
    if (Math.abs(deltaX) > 10 && Math.abs(deltaX) > Math.abs(deltaY)) {
      isSwipingRef.current = true;
    }
  };

  const handleMainTouchEnd = () => {
    if (imageGallery.length <= 1) return;
    const deltaX = touchStartXRef.current - touchEndXRef.current;
    const deltaY = touchStartYRef.current - touchEndYRef.current;
    const minSwipeDistance = 30;

    if (Math.abs(deltaX) >= minSwipeDistance && Math.abs(deltaX) > Math.abs(deltaY)) {
      const activeKey = getImageIdentity(activeImage);
      const idx = imageGallery.findIndex(img => getImageIdentity(img) === activeKey);
      const currentIdx = idx >= 0 ? idx : 0;
      if (deltaX > 0) {
        // Swiped Left -> Show Next image
        const nextIdx = (currentIdx + 1) % imageGallery.length;
        setActiveImage(imageGallery[nextIdx]);
      } else {
        // Swiped Right -> Show Previous image
        const prevIdx = (currentIdx - 1 + imageGallery.length) % imageGallery.length;
        setActiveImage(imageGallery[prevIdx]);
      }
    }
  };

  const handleMainImageClick = () => {
    if (isSwipingRef.current) return;
    openLightbox();
  };

  // Lightbox handlers
  const openLightbox = () => {
    const activeKey = getImageIdentity(activeImage);
    const idx = imageGallery.findIndex(img => getImageIdentity(img) === activeKey);
    setLightboxIndex(idx >= 0 ? idx : 0);
    setIsLightboxOpen(true);
  };

  const handleLightboxPrev = () => {
    setLightboxIndex(prev => {
      const newIdx = (prev - 1 + imageGallery.length) % imageGallery.length;
      setActiveImage(imageGallery[newIdx]);
      return newIdx;
    });
  };

  const handleLightboxNext = () => {
    setLightboxIndex(prev => {
      const newIdx = (prev + 1) % imageGallery.length;
      setActiveImage(imageGallery[newIdx]);
      return newIdx;
    });
  };

  // Lightbox Touch Swipe Handlers
  const handleLbTouchStart = (e) => {
    if (!e.targetTouches || e.targetTouches.length === 0) return;
    touchStartXRef.current = e.targetTouches[0].clientX;
    touchStartYRef.current = e.targetTouches[0].clientY;
    touchEndXRef.current = e.targetTouches[0].clientX;
    touchEndYRef.current = e.targetTouches[0].clientY;
  };

  const handleLbTouchMove = (e) => {
    if (!e.targetTouches || e.targetTouches.length === 0) return;
    touchEndXRef.current = e.targetTouches[0].clientX;
    touchEndYRef.current = e.targetTouches[0].clientY;
  };

  const handleLbTouchEnd = () => {
    if (imageGallery.length <= 1) return;
    const deltaX = touchStartXRef.current - touchEndXRef.current;
    const deltaY = touchStartYRef.current - touchEndYRef.current;
    const minSwipeDistance = 30;

    if (Math.abs(deltaX) >= minSwipeDistance && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX > 0) {
        // Swiped Left -> Show Next image
        handleLightboxNext();
      } else {
        // Swiped Right -> Show Previous image
        handleLightboxPrev();
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-6 space-y-6 sm:space-y-12 pb-20 md:pb-8">
      
      {/* Breadcrumbs */}
      <div className="text-[10px] sm:text-xs text-gray-500 flex gap-2 flex-wrap">
        <Link to="/" className="hover:text-saree-maroon">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-saree-maroon">Shop</Link>
        <span>/</span>
        <Link to={`/shop?category=${product.category?.slug}`} className="hover:text-saree-maroon truncate max-w-[80px] sm:max-w-none">{product.category?.name}</Link>
        <span>/</span>
        <span className="text-gray-700 font-medium truncate max-w-[120px] sm:max-w-none">{product.name}</span>
      </div>

      {/* Main Product Presentation */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">
        
        {/* Left Side: Images Gallery */}
        <div className="md:col-span-5 space-y-2 sm:space-y-4">
          <div 
            onTouchStart={handleMainTouchStart}
            onTouchMove={handleMainTouchMove}
            onTouchEnd={handleMainTouchEnd}
            onClick={handleMainImageClick}
            className="w-full aspect-[3/4] sm:aspect-auto sm:h-[440px] md:h-[460px] lg:h-[500px] xl:h-[540px] max-h-[62vh] sm:max-h-[65vh] bg-stone-50/70 border border-saree-goldLight/20 rounded-xl overflow-hidden relative shadow-sm cursor-zoom-in group select-none flex items-center justify-center p-0 sm:p-2 touch-pan-y"
            title="Click to view full-screen"
          >
            <img
              src={getImageUrl(activeImage, 'detail')}
              alt={product.name}
              className="w-full h-full object-contain drop-shadow-sm transition-all duration-300 group-hover:scale-102 pointer-events-none"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80';
              }}
            />

            {/* Zoom icon badge */}
            <div className="absolute top-2.5 right-2.5 bg-black/40 hover:bg-saree-maroon text-white p-1.5 sm:p-2 rounded-full backdrop-blur-xs transition shadow-sm pointer-events-none">
              <Maximize2 size={14} className="sm:w-4 sm:h-4" />
            </div>

            {isShowProductPrice && currentDiscount > 0 && !outOfStock && (
              <span className="absolute top-2.5 left-2.5 bg-saree-pink text-white text-[9px] sm:text-xs font-bold px-2 py-0.5 rounded-md shadow-sm pointer-events-none">
                {currentDiscount}% OFF
              </span>
            )}
            {outOfStock && (
              <span className="absolute inset-0 bg-black/45 flex items-center justify-center text-white font-bold text-xs sm:text-lg uppercase tracking-wider pointer-events-none">
                Out Of Stock
              </span>
            )}
            
            {/* Visual Swiping Indicator for Mobile */}
            {imageGallery.length > 1 && (
              <span className="md:hidden absolute bottom-2.5 right-2.5 bg-black/40 text-white text-[9px] font-semibold px-2 py-0.5 rounded-full pointer-events-none">
                Swipe ({imageGallery.findIndex(img => getImageIdentity(img) === getImageIdentity(activeImage)) + 1}/{imageGallery.length})
              </span>
            )}
          </div>

          {/* Thumbnail strip */}
          {imageGallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {imageGallery.map((img, idx) => {
                const isActiveThumbnail = activeImage === img || (getImageIdentity(activeImage) === getImageIdentity(img));
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(img)}
                    className={`w-12 h-16 sm:w-16 sm:h-20 flex-shrink-0 border-2 rounded-lg overflow-hidden p-0.5 transition ${
                      isActiveThumbnail ? 'border-saree-maroon ring-1 ring-saree-maroon/30 shadow-sm' : 'border-saree-goldLight/30 opacity-75 hover:opacity-100'
                    }`}
                  >
                  <img
                    src={getImageUrl(img, 'thumbnail')}
                    alt=""
                    className="w-full h-full object-cover rounded"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=200&q=80';
                    }}
                  />
                </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Details */}
        <div className="md:col-span-7 space-y-3 sm:space-y-5">
          <div className="space-y-1">
            <span className="text-[10px] sm:text-xs uppercase tracking-[0.2em] font-semibold text-saree-gold block">
              {product.sareeType} &bull; {product.fabric}
            </span>
            <h1 className="text-lg sm:text-3xl font-bold font-playfair text-saree-charcoal leading-tight">
              {product.name}
            </h1>
            
            {/* Rating Stars Summary */}
            <div className="flex items-center gap-2 pt-0.5">
              <div className="flex text-saree-gold">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={13}
                    fill={i < Math.round(productRating) ? '#D4AF37' : 'none'}
                    className={i < Math.round(productRating) ? 'text-saree-gold' : 'text-gray-300'}
                  />
                ))}
              </div>
              <span className="text-[11px] text-gray-500">
                ({productReviewsCount} Reviews)
              </span>
            </div>
          </div>

          {/* Pricing */}
          <div className="py-2 border-y border-saree-goldLight/10">
            {isShowProductPrice ? (
              <div className="flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-bold text-saree-maroon">
                  ₹{currentPrice.toLocaleString('en-IN')}
                </span>
                {currentOriginalPrice > currentPrice && (
                  <>
                    <span className="text-xs sm:text-sm text-gray-400 line-through">
                      MRP ₹{currentOriginalPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] sm:text-xs font-bold text-saree-pink bg-saree-pink/10 px-2 py-0.5 rounded">
                      Save ₹{(currentOriginalPrice - currentPrice).toLocaleString('en-IN')}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl sm:text-2xl font-bold font-playfair text-saree-maroon">
                    Price on Request
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                    Showroom Exclusive
                  </span>
                </div>
                <p className="text-[11px] text-gray-500">
                  Enquire via WhatsApp or visit our store for customized pricing & bridal consultation.
                </p>
              </div>
            )}
          </div>

          {/* Color Variant Visual Selector with Real Saree Images (Positioned High for Immediate Mobile Visibility) */}
          {colorOptions.length > 0 && (
            <div id="color-swatches-section" className="space-y-2 py-2 sm:py-3 border-b border-saree-goldLight/10 scroll-mt-24">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Available Colors:</span>
                  <span className="text-saree-maroon font-extrabold bg-saree-maroon/5 px-2 py-0.5 rounded border border-saree-maroon/20">
                    {selectedVariant?.colorName || product.color || 'Standard'}
                  </span>
                </p>
                <span className="text-[10px] text-gray-400 font-mono">SKU: {currentSku}</span>
              </div>

              {/* Grid of Real Image Color Variant Cards */}
              <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-3">
                {colorOptions.map((v) => {
                  const isSelected = selectedVariant?._id === v._id;
                  const vOutOfStock = v.stockQuantity <= 0;
                  const variantImg = getVariantOrProductCover(product, v);

                  return (
                    <button
                      key={v._id}
                      onClick={() => !vOutOfStock && handleSelectVariant(v)}
                      disabled={vOutOfStock}
                      type="button"
                      className={`group relative flex flex-col items-center p-1 rounded-lg border transition-all duration-300 cursor-pointer active:scale-95 text-left ${
                        isSelected
                          ? 'border-2 border-saree-maroon bg-saree-maroon/5 ring-2 ring-saree-maroon/20 shadow-md scale-102'
                          : vOutOfStock
                            ? 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed'
                            : 'border-saree-goldLight/50 bg-white hover:border-saree-gold hover:shadow-md'
                      }`}
                    >
                      {/* Real Saree Variant Thumbnail Image */}
                      <div className="w-full aspect-[3/4] rounded overflow-hidden relative bg-saree-cream/40">
                        <img
                          src={getImageUrl(variantImg)}
                          alt={v.colorName}
                          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                            vOutOfStock ? 'filter grayscale opacity-60' : ''
                          }`}
                          onError={(e) => {
                            e.target.src = getImageUrl(product?.coverImage);
                          }}
                        />

                        {/* Color Hex Badge Tag */}
                        <div className="absolute top-0.5 left-0.5 flex items-center gap-0.5 bg-black/50 backdrop-blur-xs px-1 py-0.5 rounded-full text-white border border-white/30 shadow-xs">
                          <span
                            className="w-2 h-2 rounded-full border border-white block flex-shrink-0"
                            style={{ backgroundColor: v.colorCode || '#2E7D32' }}
                          />
                        </div>

                        {/* Selected Checkmark Badge */}
                        {isSelected && (
                          <div className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-saree-maroon text-saree-gold flex items-center justify-center shadow-md border border-saree-gold animate-fade-in">
                            <Check size={10} strokeWidth={3} />
                          </div>
                        )}

                        {/* Sold Out Banner Overlay */}
                        {vOutOfStock && (
                          <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
                            <span className="text-[8px] font-bold text-white uppercase tracking-wider bg-red-600/90 px-1 py-0.5 rounded">
                              Sold Out
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Color Name Caption */}
                      <span className={`text-[10px] sm:text-[11px] font-semibold mt-1 truncate max-w-full text-center ${
                        isSelected ? 'text-saree-maroon font-bold' : 'text-gray-700'
                      }`}>
                        {v.colorName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Descriptions */}
          {Boolean(product.shortDescription && product.shortDescription.trim()) && (
            <div className="space-y-1 text-xs sm:text-sm text-gray-600 leading-relaxed pt-1">
              <p className="font-bold text-gray-800 uppercase tracking-wider text-[10px]">Short Description:</p>
              <p>{product.shortDescription}</p>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3.5 pt-4 border-t border-saree-goldLight/10">
            {isOnlineSellingEnabled && isShowProductPrice ? (
              <>
                {/* ONLINE SELLING MODE ACTIONS */}
                {/* Row 1: Quantity Select + Wishlist Button */}
                <div className="flex items-center justify-between gap-3">
                  {!outOfStock && (
                    <div className="flex items-center border border-saree-goldLight rounded-lg overflow-hidden bg-white shadow-xs">
                      <button
                        onClick={() => setQuantity(q => Math.max(1, q - 1))}
                        className="px-3.5 py-2 bg-stone-50 hover:bg-stone-100 text-gray-700 font-bold border-r border-saree-goldLight/30 focus:outline-none"
                      >
                        -
                      </button>
                      <span className="px-4 py-2 text-sm font-semibold min-w-[40px] text-center">{quantity}</span>
                      <button
                        onClick={() => setQuantity(q => Math.min(currentStock, q + 1))}
                        className="px-3.5 py-2 bg-stone-50 hover:bg-stone-100 text-gray-700 font-bold border-l border-saree-goldLight/30 focus:outline-none"
                      >
                        +
                      </button>
                    </div>
                  )}

                  {/* Wishlist Button */}
                  <button
                    onClick={handleWishlistToggle}
                    className={`p-2.5 rounded-lg border transition-all active:scale-95 flex items-center justify-center gap-1.5 text-xs font-semibold ${
                      isWishlisted
                        ? 'border-saree-maroon/20 bg-saree-maroon/5 text-saree-maroon'
                        : 'border-saree-goldLight hover:border-saree-maroon text-gray-700 hover:text-saree-maroon bg-white'
                    }`}
                    title="Add to Wishlist"
                  >
                    <Heart size={18} fill={isWishlisted ? '#7A1C1C' : 'none'} />
                    <span>Wishlist</span>
                  </button>
                </div>

                {/* Row 2: BUY NOW (Primary Maroon/Gold Button - Stacked Above Add to Bag) */}
                <button
                  onClick={handleBuyNow}
                  disabled={outOfStock || submittingBuyNow}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg font-bold text-sm uppercase tracking-wider shadow-md transition-all duration-200 active:scale-[0.98] ${
                    outOfStock || submittingBuyNow
                      ? 'bg-gray-200 text-gray-500 cursor-not-allowed shadow-none'
                      : 'bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal hover:-translate-y-0.5'
                  }`}
                >
                  <Zap size={18} />
                  {submittingBuyNow ? 'Processing...' : outOfStock ? 'Out Of Stock' : 'Buy Now'}
                </button>

                {/* Row 3: ADD TO BAG (Secondary Bordered Button) */}
                <button
                  onClick={handleAddToCart}
                  disabled={outOfStock}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg font-bold text-sm uppercase tracking-wider transition-all duration-200 active:scale-[0.98] ${
                    outOfStock
                      ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                      : 'bg-white border-2 border-saree-maroon text-saree-maroon hover:bg-saree-maroon hover:text-white'
                  }`}
                >
                  <ShoppingBag size={18} />
                  {outOfStock ? 'Out Of Stock' : 'Add to Bag'}
                </button>

                {currentStock > 0 && currentStock <= 5 && (
                  <p className="text-xs text-saree-pink font-bold animate-pulse pt-1">
                    Hurry! Only {currentStock} pieces left in stock.
                  </p>
                )}
              </>
            ) : (
              <>
                {/* OFFLINE STORE CATALOGUE MODE ACTIONS */}
                {/* Availability Status & Wishlist Row */}
                <div className="flex items-center justify-between gap-3">
                  {outOfStock ? (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500" />
                      <span className="text-red-600 font-bold">Currently Sold Out at Store</span>
                    </div>
                  ) : (
                    <div />
                  )}

                  {/* Wishlist Button */}
                  <button
                    onClick={handleWishlistToggle}
                    className={`p-2.5 rounded-lg border transition-all active:scale-95 flex items-center justify-center gap-1.5 text-xs font-semibold ${
                      isWishlisted
                        ? 'border-saree-maroon/20 bg-saree-maroon/5 text-saree-maroon'
                        : 'border-saree-goldLight hover:border-saree-maroon text-gray-700 hover:text-saree-maroon bg-white'
                    }`}
                    title="Add to Wishlist"
                  >
                    <Heart size={18} fill={isWishlisted ? '#7A1C1C' : 'none'} />
                    <span>Wishlist</span>
                  </button>
                </div>

                {/* Primary Button: VISIT STORE TO PURCHASE */}
                <button
                  onClick={handleVisitStore}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg font-bold text-sm uppercase tracking-wider bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal shadow-md transition-all duration-200 active:scale-[0.98]"
                >
                  <MapPin size={18} />
                  Visit Store to Purchase
                </button>

                {/* Secondary Button: Enquire on WhatsApp */}
                <a
                  href={`https://wa.me/${(storeSettings?.storeWhatsApp || '+919876543210').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${storeSettings?.storeName || 'Ganesh Sarees'}, I am interested in purchasing "${product.name}" (SKU: ${currentSku || product.sku}). Please let me know its availability at your store.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-bold text-xs uppercase tracking-wider border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-all duration-200"
                >
                  <MessageCircle size={16} />
                  Enquire on WhatsApp
                </a>

                {/* Store note */}
                <div className="p-3 bg-stone-50 border border-saree-goldLight/30 rounded-lg text-[11px] text-gray-600 leading-relaxed">
                  📍 <strong>Store Showcase:</strong> This piece is displayed at our physical store{storeSettings?.storeAddress ? ` (${storeSettings.storeAddress})` : ''}. Visit our counter for live draping & offline billing.
                </div>
              </>
            )}
          </div>

          {/* Saree Specifications Table */}
          <div className="pt-4 sm:pt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-saree-maroon mb-3">Product Specifications</h3>
            <div className="border border-saree-goldLight/20 rounded overflow-hidden">
              <table className="w-full text-xs text-left">
                <tbody>
                  {[
                    { label: 'Saree Type', value: product.sareeType },
                    { label: 'Fabric', value: product.fabric },
                    { label: 'Color', value: allAvailableColors },
                    { label: 'Work / Craft', value: product.work },
                    { label: 'Occasion', value: product.occasion },
                    { label: 'Blouse Piece', value: product.blousePiece ? 'Included' : 'Not Included' },
                    { label: 'Care Instructions', value: product.careInstructions || 'Dry Clean Only' }
                  ].map((row, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/60'}>
                      <td className="px-3 py-2.5 font-semibold text-gray-700 w-1/3 border-r border-saree-goldLight/10">
                        {row.label}
                      </td>
                      <td className="px-3 py-2.5 text-gray-600 font-medium">
                        {row.value || 'Standard'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Assurances */}
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-gray-600">
            <div className="flex items-center gap-2 p-3 bg-saree-cream/10 rounded-lg border border-saree-goldLight/20">
              <ShieldCheck size={18} className="text-saree-maroon flex-shrink-0" />
              <span>100% Authentic Handloom Guarantee</span>
            </div>
            <div className="flex items-center gap-2 p-3 bg-saree-cream/10 rounded-lg border border-saree-goldLight/20">
              <RefreshCw size={18} className="text-saree-gold flex-shrink-0" />
              <span>7-Day Easy Exchange Policy</span>
            </div>
          </div>
        </div>
      </div>

      {/* REVIEWS SECTION */}
      <div className="pt-10 sm:pt-14 border-t border-saree-goldLight/20 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold font-playfair text-saree-charcoal">
              Customer Reviews ({productReviewsCount})
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex text-saree-gold">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={14}
                    fill={i < Math.round(productRating) ? '#D4AF37' : 'none'}
                    className={i < Math.round(productRating) ? 'text-saree-gold' : 'text-gray-300'}
                  />
                ))}
              </div>
              <span className="text-xs text-gray-500 font-semibold">
                {productRating.toFixed(1)} out of 5
              </span>
            </div>
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {Array.isArray(reviews) && reviews.length > 0 ? (
            reviews.map((rev) => (
              <div
                key={rev._id}
                className="p-4 rounded-lg bg-[#FFFDF9] border border-saree-goldLight/20 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-saree-maroon/10 text-saree-maroon font-bold text-xs flex items-center justify-center">
                      {(rev.user?.name || 'Customer').charAt(0).toUpperCase()}
                    </div>
                    <span className="text-xs font-bold text-gray-800">
                      {rev.user?.name || 'Customer'}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-400">
                    {formatDate(rev.createdAt)}
                  </span>
                </div>
                <div className="flex text-saree-gold">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={11}
                      fill={i < rev.rating ? '#D4AF37' : 'none'}
                      className={i < rev.rating ? 'text-saree-gold' : 'text-gray-300'}
                    />
                  ))}
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">{rev.comment}</p>
              </div>
            ))
          ) : (
            <p className="text-xs text-gray-400 italic py-2">
              No customer reviews yet. Be the first to review this piece!
            </p>
          )}
        </div>

        {/* Add Review Form */}
        {user && (
          <form
            onSubmit={handleReviewSubmit}
            className="p-4 sm:p-6 rounded-xl bg-white border border-saree-goldLight/30 shadow-xs space-y-4"
          >
            <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-2">
              <MessageSquare size={16} className="text-saree-maroon" />
              Write a Review
            </h3>
            
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">Rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-1 text-saree-gold focus:outline-none"
                  >
                    <Star
                      size={20}
                      fill={s <= rating ? '#D4AF37' : 'none'}
                      className={s <= rating ? 'text-saree-gold' : 'text-gray-300 hover:text-saree-gold'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">Your Review</label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
                placeholder="Share your feedback about the fabric, draping, and craftsmanship..."
                required
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="px-6 py-2 bg-saree-maroon text-white font-bold text-xs uppercase tracking-wider rounded hover:bg-saree-gold hover:text-saree-charcoal transition disabled:opacity-50"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}
      </div>

      {/* SIMILAR PRODUCTS SECTION */}
      <div className="pt-10 sm:pt-14 border-t border-saree-goldLight/20 space-y-6 sm:space-y-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl sm:text-3xl font-bold font-playfair text-saree-charcoal">
            Similar Products
          </h2>
          <p className="text-xs sm:text-sm text-saree-gold font-medium tracking-wide">
            You may also like
          </p>
          <div className="w-12 h-0.5 bg-saree-maroon/80 mx-auto mt-2"></div>
        </div>

        {similarLoading ? (
          <div className="py-12 flex items-center justify-center text-xs text-gray-400 gap-2">
            <Loader size="small" color="gold" />
            <span>Loading recommendations...</span>
          </div>
        ) : Array.isArray(similarProducts) && similarProducts.length > 0 ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {similarProducts.map((simProd, idx) => (
                <ProductCard key={simProd?._id || idx} product={simProd} />
              ))}
            </div>

            {/* SHOW MORE PRODUCTS BUTTON */}
            {similarHasMore && (
              <div className="text-center pt-2">
                <button
                  onClick={handleLoadMoreSimilar}
                  disabled={similarLoadingMore}
                  className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-white border-2 border-saree-maroon text-saree-maroon hover:bg-saree-maroon hover:text-white font-bold text-xs sm:text-sm uppercase tracking-wider rounded-lg shadow-xs hover:shadow-md transition-all duration-300 active:scale-95 disabled:opacity-50 focus:outline-none cursor-pointer"
                >
                  {similarLoadingMore ? (
                    <>
                      <Loader size="small" color="maroon" />
                      <span>Loading more products...</span>
                    </>
                  ) : (
                    <span>SHOW MORE PRODUCTS</span>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-center text-xs text-gray-400 italic py-6">
            No similar products available at this time.
          </p>
        )}
      </div>

      {/* Sticky bottom mobile checkout bar */}
      {showStickyBar && !outOfStock && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-saree-goldLight/20 p-3.5 flex gap-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] md:hidden safe-bottom animate-fade-in-up">
          {isOnlineSellingEnabled && isShowProductPrice ? (
            <>
              <button
                onClick={handleAddToCart}
                className="flex-1 py-2.5 px-4 rounded font-bold text-xs uppercase tracking-wider text-saree-maroon border border-saree-maroon/30 hover:bg-saree-cream/10 bg-white transition active:bg-gray-50 focus:outline-none"
              >
                Add to Bag
              </button>
              <button
                onClick={handleBuyNow}
                className="flex-1 py-2.5 px-4 rounded font-bold text-xs uppercase tracking-wider bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal transition active:scale-[0.98] focus:outline-none"
              >
                Buy Now
              </button>
            </>
          ) : (
            <>
              <a
                href={`https://wa.me/${(storeSettings?.storeWhatsApp || '+919876543210').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${storeSettings?.storeName || 'Ganesh Sarees'}, I am interested in "${product.name}" (SKU: ${currentSku || product.sku}). Is it available at your store?`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-3 rounded font-bold text-[11px] uppercase tracking-wider text-emerald-700 border border-emerald-600 flex items-center justify-center gap-1.5 transition active:bg-emerald-50 focus:outline-none"
              >
                <MessageCircle size={15} /> WhatsApp
              </a>
              <button
                onClick={handleVisitStore}
                className="flex-1 py-2.5 px-3 rounded font-bold text-[11px] uppercase tracking-wider bg-saree-maroon text-white flex items-center justify-center gap-1.5 transition active:scale-[0.98] focus:outline-none"
              >
                <MapPin size={15} /> Visit Store
              </button>
            </>
          )}
        </div>
      )}

      {/* FULL-SCREEN IMAGE LIGHTBOX OVERLAY */}
      {isLightboxOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 select-none animate-fade-in touch-pan-y"
          onClick={() => setIsLightboxOpen(false)}
          onTouchStart={handleLbTouchStart}
          onTouchMove={handleLbTouchMove}
          onTouchEnd={handleLbTouchEnd}
        >
          {/* Close (X) Button */}
          <button
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-50 p-2.5 bg-white/15 hover:bg-white/30 text-white rounded-full transition shadow-lg backdrop-blur-xs focus:outline-none"
            title="Close (ESC)"
            aria-label="Close Lightbox"
          >
            <X size={24} className="sm:w-7 sm:h-7" />
          </button>

          {/* Centered Image Container */}
          <div 
            className="relative max-w-full max-h-full flex flex-col items-center justify-center pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleLbTouchStart}
            onTouchMove={handleLbTouchMove}
            onTouchEnd={handleLbTouchEnd}
          >
            <img
              src={getImageUrl(imageGallery[lightboxIndex], 'detail')}
              alt={product.name}
              className="max-w-[94vw] max-h-[82vh] object-contain drop-shadow-2xl rounded-lg transition-all duration-300 pointer-events-none"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80';
              }}
            />
            {/* Gallery counter indicator */}
            <div className="mt-3 bg-black/60 text-white text-xs sm:text-sm font-semibold px-4 py-1 rounded-full border border-white/20 shadow-sm flex items-center gap-2">
              <span>{lightboxIndex + 1} / {imageGallery.length}</span>
              {imageGallery.length > 1 && (
                <span className="text-[10px] text-gray-300 font-normal border-l border-white/20 pl-2">Swipe left/right</span>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ProductDetail;
