import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import ProductCard from '../../components/product/ProductCard';
import { ProductGridSkeleton } from '../../components/product/ProductCardSkeleton';
import RenderColdStartBanner from '../../components/common/RenderColdStartBanner';
import Loader, { PageLoader } from '../../components/common/Loader';
import { ChevronLeft, ChevronRight, ArrowRight, Star, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { getImageUrl } from '../../utils/imageHelper';

const staticTestimonials = [
  {
    id: 1,
    name: "Smt. Lakshmi R.",
    location: "Ballari, Karnataka",
    rating: 5,
    comment: "The Kanjivaram bridal saree we ordered for my daughter’s wedding was absolutely divine. The weight of the silk, the purity of the zari, and the traditional motif work were outstanding. Ganesh Sarees has won a customer for life."
  },
  {
    id: 2,
    name: "Anjali Sharma",
    location: "Ballari, Karnataka",
    rating: 5,
    comment: "Absolutely gorgeous Banarasi saree! The texture of the pure katan silk is extremely rich and heavy. The design is traditional yet modern. Exceeded all my expectations."
  },
  {
    id: 3,
    name: "Priya Patel",
    location: "Ballari, Karnataka",
    rating: 4,
    comment: "Very beautiful wedding saree. The drape is incredibly soft and elegant. Delivery was fast and the packaging was excellent. Highly recommended!"
  },
  {
    id: 4,
    name: "Meenakshi Dey",
    location: "Ballari, Karnataka",
    rating: 5,
    comment: "The linen sarees are perfect for daily wear. Extremely comfortable and elegant. The handloom craftsmanship really shows in the weave."
  }
];

// Helper to get responsive batch limit (8 on mobile, 12 on desktop/tablet)
const getBatchLimit = () => {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 8;
  }
  return 12;
};

// In-memory cache for Home data so navigating back from product details preserves all loaded products and scroll immediately
let homeDataCache = null;

export const clearHomeDataCache = () => {
  homeDataCache = null;
};

const Home = () => {
  const [banners, setBanners] = useState(() => homeDataCache?.banners || []);
  const [categories, setCategories] = useState(() => homeDataCache?.categories || []);
  const [collections, setCollections] = useState(() => homeDataCache?.collections || []);
  const [newArrivals, setNewArrivals] = useState(() => homeDataCache?.newArrivals || []);
  const [bestSellers, setBestSellers] = useState(() => homeDataCache?.bestSellers || []);
  
  // Controlled product list states (persists all loaded batches)
  const [allProducts, setAllProducts] = useState(() => homeDataCache?.allProducts || []);
  const [allProductsPage, setAllProductsPage] = useState(() => homeDataCache?.allProductsPage || 1);
  const [totalProductsCount, setTotalProductsCount] = useState(() => homeDataCache?.totalProductsCount || 0);
  const [hasMoreProducts, setHasMoreProducts] = useState(() => homeDataCache?.hasMoreProducts ?? true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);

  const [loading, setLoading] = useState(() => !homeDataCache);
  const [activeBanner, setActiveBanner] = useState(0);

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        if (!homeDataCache) {
          setLoading(true);
        }
        const batchLimit = getBatchLimit();

        // Parallel requests using Promise.allSettled for fault-tolerant loading
        const results = await Promise.allSettled([
          api.get('/banners?isActive=true'),
          api.get('/categories?isActive=true'),
          api.get('/collections?isActive=true'),
          api.get('/products?isActive=true&newArrival=true&limit=4'),
          api.get('/products?isActive=true&bestSeller=true&limit=4'),
          api.get(`/products?isActive=true&limit=${batchLimit}&page=1`)
        ]);

        const [bannerRes, catRes, collRes, newRes, bestRes, allProdRes] = results;

        const bData = bannerRes.status === 'fulfilled' && bannerRes.value.data.success ? (bannerRes.value.data.banners || []) : banners;
        const cData = catRes.status === 'fulfilled' && catRes.value.data.success ? (catRes.value.data.categories || []) : categories;
        const colData = collRes.status === 'fulfilled' && collRes.value.data.success ? (collRes.value.data.collections || []) : collections;
        const nData = newRes.status === 'fulfilled' && newRes.value.data.success ? (newRes.value.data.products || []) : newArrivals;
        const bsData = bestRes.status === 'fulfilled' && bestRes.value.data.success ? (bestRes.value.data.products || []) : bestSellers;
        
        let aData = allProducts;
        let totalCount = homeDataCache?.totalProductsCount || 0;
        let hMore = hasMoreProducts;

        if (allProdRes.status === 'fulfilled' && allProdRes.value.data?.success) {
          aData = allProdRes.value.data.products || [];
          totalCount = allProdRes.value.data.count || aData.length;
          const pages = allProdRes.value.data.pages || Math.ceil(totalCount / batchLimit);
          hMore = aData.length < totalCount && 1 < pages;
        }

        setBanners(bData);
        setCategories(cData);
        setCollections(colData);
        setNewArrivals(nData);
        setBestSellers(bsData);
        setTotalProductsCount(totalCount);

        if (!homeDataCache || homeDataCache.allProducts.length <= batchLimit) {
          setAllProducts(aData);
          setHasMoreProducts(hMore);
          setAllProductsPage(1);
        }

        homeDataCache = {
          banners: bData,
          categories: cData,
          collections: colData,
          newArrivals: nData,
          bestSellers: bsData,
          allProducts: homeDataCache?.allProducts?.length > batchLimit ? homeDataCache.allProducts : aData,
          allProductsPage: homeDataCache?.allProductsPage || 1,
          hasMoreProducts: homeDataCache?.hasMoreProducts ?? hMore,
          totalProductsCount: totalCount
        };

      } catch (error) {
        console.error('Error loading homepage data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  // Banner carousel handlers
  const prevBanner = () => {
    setActiveBanner(prev => (prev === 0 ? banners.length - 1 : prev - 1));
  };
  const nextBanner = () => {
    setActiveBanner(prev => (prev === banners.length - 1 ? 0 : prev + 1));
  };

  // Swipe support states
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      nextBanner();
    } else if (isRightSwipe) {
      prevBanner();
    }
    
    // Reset coords
    setTouchStart(0);
    setTouchEnd(0);
  };

  // Controlled manual product loading on button click
  const handleLoadMoreProducts = async () => {
    if (loadingMore || !hasMoreProducts) return;
    setLoadingMore(true);
    setLoadMoreError(false);

    try {
      const batchLimit = getBatchLimit();
      const nextPage = allProductsPage + 1;
      const res = await api.get(`/products?isActive=true&limit=${batchLimit}&page=${nextPage}`);

      if (res.data && res.data.success && Array.isArray(res.data.products)) {
        const newProds = res.data.products;
        const serverTotal = typeof res.data.count === 'number' ? res.data.count : totalProductsCount;
        const serverPages = res.data.pages || Math.ceil(serverTotal / batchLimit);

        setAllProducts(prev => {
          const existingIds = new Set(prev.map(p => String(p._id)));
          const uniqueNew = newProds.filter(p => !existingIds.has(String(p._id)));
          const updated = [...prev, ...uniqueNew];
          const isMore = updated.length < serverTotal && nextPage < serverPages && newProds.length > 0;

          setHasMoreProducts(isMore);
          setAllProductsPage(nextPage);
          setTotalProductsCount(serverTotal);

          if (homeDataCache) {
            homeDataCache.allProducts = updated;
            homeDataCache.allProductsPage = nextPage;
            homeDataCache.hasMoreProducts = isMore;
            homeDataCache.totalProductsCount = serverTotal;
          }
          return updated;
        });
      } else {
        setHasMoreProducts(false);
      }
    } catch (err) {
      console.error('Error loading more products:', err);
      setLoadMoreError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  // Auto-play banners
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      nextBanner();
    }, 6000);
    return () => clearInterval(timer);
  }, [banners]);

  // Dedicated Homepage Scroll Position Restoration on returning from product page
  useLayoutEffect(() => {
    const fromPath = sessionStorage.getItem('gs_restore_from_path') || window.__last_clicked_product?.path;
    const isFromHome = fromPath === '/' || fromPath === '' || !fromPath;
    const restoreId = sessionStorage.getItem('gs_restore_product_id') || window.__last_clicked_product?.id;
    const restoreSlug = sessionStorage.getItem('gs_restore_product_slug') || window.__last_clicked_product?.slug;
    const targetY = parseFloat(sessionStorage.getItem('gs_restore_scroll_y') || (window.__last_clicked_product ? String(window.__last_clicked_product.scrollY) : '0'));
    const cardOffset = parseFloat(sessionStorage.getItem('gs_restore_card_offset') || (window.__last_clicked_product ? String(window.__last_clicked_product.cardTopOffset) : '100'));

    if (!isFromHome || (!restoreId && !targetY)) return;

    let restored = false;
    let attempts = 0;
    const maxAttempts = 30;

    const performRestore = () => {
      let el = null;
      if (restoreId) el = document.getElementById(`product-card-${restoreId}`);
      if (!el && restoreSlug) el = document.querySelector(`[data-product-slug="${restoreSlug}"]`);

      if (el) {
        const rect = el.getBoundingClientRect();
        const currentY = window.scrollY || window.pageYOffset || 0;
        const computedY = rect.top + currentY - (cardOffset > 0 ? cardOffset : 100);
        window.scrollTo({
          top: Math.max(0, Math.round(computedY)),
          left: 0,
          behavior: 'instant'
        });
        restored = true;
      } else if (targetY > 0) {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({
          top: Math.min(targetY, maxScroll),
          left: 0,
          behavior: 'instant'
        });
        if (maxScroll >= targetY * 0.8) {
          restored = true;
        }
      }

      attempts++;
      if (!restored && attempts < maxAttempts) {
        requestAnimationFrame(performRestore);
      }
    };

    // Run on frame 1
    performRestore();
    requestAnimationFrame(performRestore);

    const t1 = setTimeout(performRestore, 50);
    const t2 = setTimeout(performRestore, 150);
    const t3 = setTimeout(performRestore, 300);
    const t4 = setTimeout(performRestore, 600);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [loading, allProducts.length]);

  return (
    <div className="space-y-10 sm:space-y-12 pb-12">
      
      {/* HERO CAROUSEL / FALLBACK HERO BANNER */}
      <div className="relative w-full overflow-hidden bg-saree-cream desktop-hero-banner shadow-xs">
        <style>{`
          .desktop-hero-banner {
            height: 320px;
          }
          @media (min-width: 640px) {
            .desktop-hero-banner {
              height: clamp(480px, 38vw, 620px);
            }
          }
        `}</style>

        {banners.length > 0 ? (
          <div 
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="w-full h-full relative"
          >
            {banners.map((banner, idx) => (
              <div
                key={banner._id}
                className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out ${
                  idx === activeBanner ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
              >
                <img
                  src={getImageUrl(banner.desktopImage)}
                  alt={banner.heading}
                  className="hidden sm:block w-full h-full object-cover object-center"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1600&q=80';
                  }}
                />
                <img
                  src={getImageUrl(banner.mobileImage)}
                  alt={banner.heading}
                  className="block sm:hidden w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent flex items-center">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                    <div className="max-w-lg text-white space-y-4">
                      {banner.heading && (
                        <h1 className="font-playfair text-3xl sm:text-5xl lg:text-6xl font-bold leading-tight drop-shadow">
                          {banner.heading}
                        </h1>
                      )}
                      {banner.subtitle && (
                        <p className="text-sm sm:text-lg text-gray-200 font-sans tracking-wide">
                          {banner.subtitle}
                        </p>
                      )}
                      {banner.ctaText && (
                        <Link
                          to={banner.ctaLink || '/shop'}
                          className="inline-flex items-center gap-2 bg-saree-gold hover:bg-saree-maroon text-saree-charcoal hover:text-white font-semibold px-6 py-3 rounded shadow transition-all duration-300 hover:-translate-y-0.5"
                        >
                          {banner.ctaText}
                          <ArrowRight size={16} />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {banners.length > 1 && (
              <>
                <button
                  onClick={prevBanner}
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2 bg-white/20 hover:bg-white/40 text-white rounded-full transition"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  onClick={nextBanner}
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2 bg-white/20 hover:bg-white/40 text-white rounded-full transition"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </div>
        ) : (
          /* STATIC HERO FALLBACK (RENDERS IMMEDIATELY WHILE BACKEND LOADS) */
          <div className="relative w-full h-full">
            <img
              src="https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1600&q=80"
              alt="Ganesh Sarees Heritage"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent flex items-center">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                <div className="max-w-lg text-white space-y-3.5">
                  <span className="text-xs uppercase tracking-[0.25em] font-bold text-saree-gold block">
                    Pure Silk & Elegance • Chandni Chowk
                  </span>
                  <h1 className="font-playfair text-3xl sm:text-5xl lg:text-6xl font-bold leading-tight drop-shadow">
                    Ganesh Sarees Heritage Collection
                  </h1>
                  <p className="text-sm sm:text-base text-gray-200 font-sans tracking-wide">
                    Handwoven Banarasi, Kanjivaram & Silk Sarees Crafted for Celebrations.
                  </p>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 bg-saree-gold hover:bg-saree-maroon text-saree-charcoal hover:text-white font-semibold px-6 py-3 rounded shadow transition-all duration-300 hover:-translate-y-0.5"
                  >
                    Explore Collection <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* VALUE PROPOSITIONS BAR REMOVED */}

      {/* 3. SHOP BY CATEGORY */}
      {categories.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2 mb-6 sm:mb-8">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-saree-gold">Drape In Art</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-saree-charcoal font-playfair">Shop by Category</h2>
            <div className="w-16 h-0.5 bg-saree-maroon mx-auto"></div>
          </div>

          <div className="flex overflow-x-auto gap-2.5 sm:gap-6 pb-6 snap-x scroll-smooth scrollbar-none">
            {categories.map(cat => (
              <Link
                key={cat._id}
                to={`/shop?category=${cat.slug}`}
                className="snap-start flex-shrink-0 w-24 sm:w-32 group flex flex-col items-center text-center space-y-2"
              >
                <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-saree-goldLight/50 p-1 group-hover:border-saree-maroon transition-all duration-300">
                  <img
                    src={getImageUrl(cat.image)}
                    alt={cat.name}
                    className="w-full h-full object-cover rounded-full transition-transform duration-300 group-hover:scale-110"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=300&q=80';
                    }}
                  />
                </div>
                <h3 className="font-playfair text-xs sm:text-sm font-bold text-gray-800 group-hover:text-saree-maroon transition-colors line-clamp-2">
                  {cat.name}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Render Cold Start Status Banner (Displayed while initial data is fetching) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <RenderColdStartBanner isDataLoading={loading} />
      </div>

      {/* 4. NEW ARRIVALS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-5 sm:mb-6">
          <div>
            <span className="text-xs uppercase tracking-widest font-semibold text-saree-gold">Fresh Collection</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-saree-charcoal">New Arrivals</h2>
          </div>
          <Link to="/shop?newArrival=true" className="flex items-center gap-1 text-sm text-saree-maroon font-semibold hover:text-saree-gold transition-colors">
            View All <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 animate-fade-in">
            {newArrivals.map(prod => (
              <div key={prod._id} className="w-full">
                <ProductCard product={prod} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. FEATURED COLLECTIONS (Banners/Grid) */}
      {collections.length > 0 && (
        <div className="bg-saree-goldLight/10 py-10 sm:py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-2 mb-6 sm:mb-8">
              <span className="text-xs uppercase tracking-[0.2em] font-semibold text-saree-gold">Exclusive Curations</span>
              <h2 className="text-3xl font-bold text-saree-charcoal">Featured Collections</h2>
              <div className="w-16 h-0.5 bg-saree-maroon mx-auto"></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
              {collections.map(coll => (
                <Link
                  key={coll._id}
                  to={`/shop?collection=${coll.slug}`}
                  className="group relative h-[250px] sm:h-[360px] rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 block cursor-pointer"
                >
                  <img
                    src={getImageUrl(coll.coverImage)}
                    alt={coll.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col justify-end p-6 text-white space-y-2">
                    <h3 className="font-playfair text-xl font-bold">{coll.name}</h3>
                    <p className="text-xs text-gray-200 line-clamp-2 leading-relaxed">
                      {coll.description}
                    </p>
                    <span
                      className="inline-flex items-center gap-1.5 text-xs text-saree-gold font-bold uppercase tracking-wider group-hover:text-white transition-colors pt-2"
                    >
                      Explore Collection <ArrowRight size={14} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. BEST SELLERS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-5 sm:mb-6">
          <div>
            <span className="text-xs uppercase tracking-widest font-semibold text-saree-gold">Most Loved</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-saree-charcoal font-playfair">Best Sellers</h2>
          </div>
          <Link to="/shop?bestSeller=true" className="flex items-center gap-1 text-sm text-saree-maroon font-semibold hover:text-saree-gold transition-colors">
            View All <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 animate-fade-in">
            {bestSellers.map(prod => (
              <div key={prod._id} className="w-full">
                <ProductCard product={prod} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 7. CUSTOMER REVIEWS (CONTINUOUS MARQUEE) */}
      <div className="w-full space-y-6 overflow-hidden py-4 print:hidden">
        <div className="text-center space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] font-semibold text-saree-gold">Testimonials</span>
          <h2 className="text-3xl font-bold text-saree-charcoal font-playfair">Customer Reviews</h2>
          <div className="w-16 h-0.5 bg-saree-maroon mx-auto"></div>
        </div>

        <style>{`
          @keyframes marquee {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .animate-marquee-reviews {
            display: flex;
            width: max-content;
            animation: marquee 30s linear infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .animate-marquee-reviews {
              animation: none;
              flex-wrap: wrap;
              justify-content: center;
              width: 100%;
            }
          }
        `}</style>

        <div className="relative w-full overflow-hidden">
          <div className="animate-marquee-reviews gap-6 px-4">
            {/* First Set */}
            {staticTestimonials.map(t => (
              <div 
                key={t.id} 
                className="w-[280px] sm:w-[420px] bg-[#FFFDF9] border border-saree-gold/20 p-6 sm:p-8 rounded-xl gold-dotted-border flex-shrink-0 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex justify-center text-saree-gold gap-1">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} size={16} fill="#D4AF37" className="text-saree-gold" />
                    ))}
                  </div>
                  <p className="font-playfair text-xs sm:text-sm italic text-saree-charcoal leading-relaxed text-center">
                    "{t.comment}"
                  </p>
                </div>
                <div className="text-center mt-4 pt-4 border-t border-gray-100/50">
                  <h4 className="font-bold text-xs text-saree-maroon uppercase tracking-widest">{t.name}</h4>
                  <p className="text-[10px] text-gray-500">{t.location}</p>
                </div>
              </div>
            ))}

            {/* Duplicated Set for Seamless Loop */}
            {staticTestimonials.map(t => (
              <div 
                key={`dup-${t.id}`} 
                className="w-[280px] sm:w-[420px] bg-[#FFFDF9] border border-saree-gold/20 p-6 sm:p-8 rounded-xl gold-dotted-border flex-shrink-0 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex justify-center text-saree-gold gap-1">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} size={16} fill="#D4AF37" className="text-saree-gold" />
                    ))}
                  </div>
                  <p className="font-playfair text-xs sm:text-sm italic text-saree-charcoal leading-relaxed text-center">
                    "{t.comment}"
                  </p>
                </div>
                <div className="text-center mt-4 pt-4 border-t border-gray-100/50">
                  <h4 className="font-bold text-xs text-saree-maroon uppercase tracking-widest">{t.name}</h4>
                  <p className="text-[10px] text-gray-500">{t.location}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 8. EXPLORE OUR COLLECTION (CONTROLLED BROWSE WITH SHOW MORE) */}
      {allProducts.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-saree-gold">Our Legacy</span>
            <h2 className="text-3xl font-bold text-saree-charcoal font-playfair">Explore Our Collection</h2>
            <div className="w-16 h-0.5 bg-saree-maroon mx-auto"></div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {allProducts.map(prod => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>

          {/* Show More Products Button / Loading / End States */}
          {hasMoreProducts ? (
            <div className="text-center pt-2 pb-4">
              <button
                type="button"
                onClick={handleLoadMoreProducts}
                disabled={loadingMore}
                className="inline-flex items-center justify-center gap-2.5 px-8 sm:px-10 py-3 sm:py-3.5 bg-white border-2 border-saree-maroon text-saree-maroon hover:bg-saree-maroon hover:text-white font-bold text-xs sm:text-sm uppercase tracking-widest rounded-lg shadow-xs hover:shadow-md transition-all duration-300 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus:ring-2 focus:ring-saree-maroon/20"
              >
                {loadingMore ? (
                  <>
                    <Loader size="small" color="maroon" />
                    <span>Loading Products...</span>
                  </>
                ) : (
                  <span>Show More Products</span>
                )}
              </button>
              {loadMoreError && (
                <div className="mt-3 text-center space-y-1">
                  <p className="text-xs text-red-600 font-medium">
                    Unable to load more products. Please check your connection.
                  </p>
                  <button
                    type="button"
                    onClick={handleLoadMoreProducts}
                    className="text-xs font-bold text-saree-maroon underline hover:text-saree-gold"
                  >
                    Click here to retry
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center pt-4 pb-2">
              <div className="inline-flex items-center gap-3 text-xs text-saree-gold font-medium">
                <span className="w-10 sm:w-16 h-px bg-saree-goldLight/40" />
                <span>You've viewed all {allProducts.length} curated sarees</span>
                <span className="w-10 sm:w-16 h-px bg-saree-goldLight/40" />
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

export default Home;
