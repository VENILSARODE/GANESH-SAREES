import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import ProductCard from '../../components/product/ProductCard';
import { ProductGridSkeleton } from '../../components/product/ProductCardSkeleton';
import RenderColdStartBanner from '../../components/common/RenderColdStartBanner';
import Loader from '../../components/common/Loader';
import { Filter, X, Grid, SlidersHorizontal } from 'lucide-react';

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // API Lists
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);

  // States
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Infinite scroll states
  const [localPage, setLocalPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const sentinelRef = useRef(null);

  // Filter Values from URL or state
  const searchQuery = searchParams.get('search') || '';
  const activeCategory = searchParams.get('category') || '';
  const activeCollection = searchParams.get('collection') || '';
  const activeFabric = searchParams.get('fabric') || '';
  const activeColor = searchParams.get('color') || '';
  const activeOccasion = searchParams.get('occasion') || '';
  const activeSort = searchParams.get('sort') || 'latest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  // Specs lists for filtering options
  const fabrics = ['Pure Katan Silk', 'Katan Silk', 'Pure Mulberry Silk', 'Pure Silk', 'Tussar Silk', 'Organza Silk', 'Sheer Organza', 'Viscose Chiffon', 'Pure Georgette', 'Georgette', 'Net / Sequin Mesh', 'Chiffon'];
  const colors = ['Crimson Red', 'Mustard Yellow', 'Emerald Green', 'Sunset Orange', 'Mint Green', 'Midnight Black', 'Royal Blue', 'Natural Beige', 'Magenta Pink', 'Pastel Pink', 'Powder Blue', 'Peach & Coral', 'Turquoise Blue', 'Navy Blue', 'Sunshine Yellow', 'Lilac Purple', 'Peacock Blue', 'Ruby Pink', 'Ivory White', 'Ruby Red'];
  const occasions = ['Wedding', 'Festive', 'Casual', 'Engagement', 'Evening Party', 'Cultural Event', 'Reception / Party', 'Haldi Ceremony', 'Pooja'];

  useEffect(() => {
    // Fetch categories and collections lists for sidebar
    const fetchFilterMeta = async () => {
      try {
        const [catRes, collRes] = await Promise.all([
          api.get('/categories?isActive=true'),
          api.get('/collections?isActive=true')
        ]);
        if (catRes.data.success) setCategories(catRes.data.categories);
        if (collRes.data.success) setCollections(collRes.data.collections);
      } catch (err) {
        console.error('Error fetching filter categories/collections', err);
      }
    };
    fetchFilterMeta();
  }, []);

  useEffect(() => {
    if (mobileFilterOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileFilterOpen]);

  const fetchPage = async (pageNum, isReset) => {
    if (isLoadingMore) return;
    setIsLoadingMore(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.append('isActive', 'true');
      if (searchQuery) params.append('search', searchQuery);
      if (activeCategory) params.append('category', activeCategory);
      if (activeCollection) params.append('collection', activeCollection);
      if (activeFabric) params.append('fabric', activeFabric);
      if (activeColor) params.append('color', activeColor);
      if (activeOccasion) params.append('occasion', activeOccasion);
      if (activeSort) params.append('sort', activeSort);
      if (minPrice) params.append('minPrice', minPrice);
      if (maxPrice) params.append('maxPrice', maxPrice);
      params.append('page', pageNum.toString());
      params.append('limit', '20'); // limit to 20 products per batch

      const res = await api.get(`/products?${params.toString()}`);
      if (res.data.success) {
        const newProducts = res.data.products;
        if (isReset) {
          setProducts(newProducts);
        } else {
          setProducts(prev => [...prev, ...newProducts]);
        }
        setTotalPages(res.data.pages);
        setTotalCount(res.data.count);
        setHasMore(pageNum < res.data.pages);
        setLocalPage(pageNum);
      }
    } catch (err) {
      console.error('Error loading products page', err);
      setError('Unable to load more products.');
    } finally {
      setIsLoadingMore(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    // Reset list and page on any filter/search/sort change
    setProducts([]);
    setLocalPage(1);
    setHasMore(true);
    setError(null);
    setLoading(true);
    fetchPage(1, true);
  }, [searchQuery, activeCategory, activeCollection, activeFabric, activeColor, activeOccasion, activeSort, minPrice, maxPrice]);

  useEffect(() => {
    if (loading || !hasMore || isLoadingMore || error) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        fetchPage(localPage + 1, false);
      }
    }, {
      rootMargin: '100px'
    });

    const currentSentinel = sentinelRef.current;
    if (currentSentinel) {
      observer.observe(currentSentinel);
    }

    return () => {
      if (currentSentinel) {
        observer.unobserve(currentSentinel);
      }
    };
  }, [loading, hasMore, isLoadingMore, localPage, error]);

  // Update query params
  const updateFilters = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', '1'); // Reset page parameter in URL as backup
    
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    
    setSearchParams(newParams);
  };

  const handleClearAll = () => {
    setSearchParams(new URLSearchParams());
    setMobileFilterOpen(false);
  };

  // Filter content component to avoid duplicate HTML
  const FiltersContent = () => (
    <div className="space-y-6">
      {/* Search Input */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon mb-2">Search</h3>
        <input
          type="text"
          placeholder="Keyword..."
          className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
          value={searchQuery}
          onChange={(e) => updateFilters('search', e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.target.blur();
              // Close mobile filter sidebar if open
              if (mobileFilterOpen) {
                setMobileFilterOpen(false);
              }
            }
          }}
        />
      </div>

      {/* Category Filter */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon mb-2">Category</h3>
        <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
          <button
            onClick={() => updateFilters('category', '')}
            className={`text-left text-sm py-1 hover:text-saree-maroon transition-colors ${!activeCategory ? 'text-saree-maroon font-bold' : 'text-gray-600'}`}
          >
            All Categories
          </button>
          {categories.map(cat => (
            <button
              key={cat._id}
              onClick={() => updateFilters('category', cat.slug)}
              className={`text-left text-sm py-1 hover:text-saree-maroon transition-colors ${activeCategory === cat.slug ? 'text-saree-maroon font-bold' : 'text-gray-600'}`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Collection Filter */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon mb-2">Collection</h3>
        <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
          <button
            onClick={() => updateFilters('collection', '')}
            className={`text-left text-sm py-1 hover:text-saree-maroon transition-colors ${!activeCollection ? 'text-saree-maroon font-bold' : 'text-gray-600'}`}
          >
            All Collections
          </button>
          {collections.map(coll => (
            <button
              key={coll._id}
              onClick={() => updateFilters('collection', coll.slug)}
              className={`text-left text-sm py-1 hover:text-saree-maroon transition-colors ${activeCollection === coll.slug ? 'text-saree-maroon font-bold' : 'text-gray-600'}`}
            >
              {coll.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range Filter */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon mb-2">Price Range (₹)</h3>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            placeholder="Min"
            className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-xs focus:outline-none focus:border-saree-gold"
            value={minPrice}
            onChange={(e) => updateFilters('minPrice', e.target.value)}
          />
          <span className="text-gray-400">-</span>
          <input
            type="number"
            placeholder="Max"
            className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-xs focus:outline-none focus:border-saree-gold"
            value={maxPrice}
            onChange={(e) => updateFilters('maxPrice', e.target.value)}
          />
        </div>
      </div>

      {/* Fabric Filter */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon mb-2">Fabric</h3>
        <select
          className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
          value={activeFabric}
          onChange={(e) => updateFilters('fabric', e.target.value)}
        >
          <option value="">All Fabrics</option>
          {fabrics.map(f => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      {/* Color Filter */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon mb-2">Color</h3>
        <select
          className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
          value={activeColor}
          onChange={(e) => updateFilters('color', e.target.value)}
        >
          <option value="">All Colors</option>
          {colors.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Occasion Filter */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-saree-maroon mb-2">Occasion</h3>
        <select
          className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
          value={activeOccasion}
          onChange={(e) => updateFilters('occasion', e.target.value)}
        >
          <option value="">All Occasions</option>
          {occasions.map(o => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>

      {/* Clear Button */}
      <button
        onClick={handleClearAll}
        className="w-full py-2 bg-saree-maroon/5 hover:bg-saree-maroon text-saree-maroon hover:text-white font-semibold text-xs uppercase tracking-wider rounded border border-saree-maroon/20 transition-all"
      >
        Clear All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* 1. Header Area & Sticky Filter/Sort Bar */}
      <div className="space-y-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-playfair text-saree-charcoal">Explore Sarees Collection</h1>
          <p className="text-xs text-gray-500 mt-1">Showing {products.length} of {totalCount} gorgeous sarees</p>
        </div>

        {/* Toolbar (Mobile Filter toggle + Sorting dropdown) */}
        <div className="sticky top-16 md:top-20 z-25 bg-[#FFFDF9] py-3 border-b border-gray-100 flex justify-between items-center gap-4 -mx-4 px-4 sm:mx-0 sm:px-0">
          <button
            onClick={() => setMobileFilterOpen(true)}
            className="md:hidden flex items-center gap-1.5 px-4 py-2 border border-saree-goldLight rounded text-xs text-gray-700 font-semibold bg-white shadow-sm active:bg-gray-50 transition"
          >
            <SlidersHorizontal size={14} /> Filters
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-gray-500 hidden sm:inline">Sort By:</span>
            <select
              value={activeSort}
              onChange={(e) => updateFilters('sort', e.target.value)}
              className="bg-white border border-saree-goldLight rounded py-2 px-3 text-xs sm:text-sm focus:outline-none focus:border-saree-gold text-gray-700 shadow-sm"
            >
              <option value="latest">Newest First</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Main Page Grid */}
      <div className="flex gap-8">
        
        {/* Left Side Sidebar for Desktop */}
        <aside className="hidden md:block w-64 flex-shrink-0 bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm h-fit">
          <FiltersContent />
        </aside>

        {/* Right Side Products Grid */}
        <main className="flex-1 space-y-4">
          <RenderColdStartBanner isDataLoading={loading} />

          {loading ? (
            <ProductGridSkeleton count={8} />
          ) : products.length === 0 ? (
            <div className="text-center py-20 bg-white border border-dashed border-saree-goldLight/50 rounded-lg">
              <p className="text-lg text-gray-500 font-medium mb-4">No sarees found matching your criteria.</p>
              <button
                onClick={handleClearAll}
                className="px-6 py-2 bg-saree-maroon text-white font-semibold text-sm rounded shadow hover:bg-saree-gold hover:text-saree-charcoal transition"
              >
                Clear Filters & Search
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                {products.map(prod => (
                  <ProductCard key={prod._id} product={prod} />
                ))}
              </div>

              {/* Sentinel for infinite scroll */}
              <div ref={sentinelRef} className="h-4 w-full" />

              {/* Infinite scroll status indicators */}
              {isLoadingMore && (
                <div className="flex justify-center py-6">
                  <div className="flex items-center gap-2 text-saree-maroon font-semibold text-sm">
                    <Loader size="small" color="maroon" />
                    <span>Loading more products...</span>
                  </div>
                </div>
              )}

              {error && (
                <div className="text-center py-6 space-y-2">
                  <p className="text-sm text-red-500 font-semibold">{error}</p>
                  <button
                    onClick={() => fetchPage(localPage + 1, false)}
                    className="px-4 py-1.5 bg-saree-maroon text-white text-xs font-semibold uppercase tracking-wider rounded shadow hover:bg-saree-gold hover:text-saree-charcoal transition"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!hasMore && products.length > 0 && (
                <div className="text-center py-8">
                  <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold">You have viewed all sarees</p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* 3. Mobile Filters Slide-over/Modal */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end md:hidden">
          {/* Overlay background */}
          <div
            className="absolute inset-0 bg-black/50 transition-opacity"
            onClick={() => setMobileFilterOpen(false)}
          ></div>

          {/* Sidebar Drawer */}
          <div className="relative w-80 max-w-full bg-[#FFFDF9] h-full flex flex-col p-6 shadow-xl z-10 overflow-y-auto">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
              <span className="font-playfair text-lg font-bold text-saree-maroon flex items-center gap-1.5">
                <Filter size={18} /> Filters
              </span>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="text-gray-400 hover:text-gray-600 focus:outline-none p-1"
              >
                <X size={24} />
              </button>
            </div>
            
            {/* Filter Contents */}
            <FiltersContent />
          </div>
        </div>
      )}

    </div>
  );
};

export default Shop;
