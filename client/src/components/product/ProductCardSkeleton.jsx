import React from 'react';

export const ProductCardSkeleton = () => {
  return (
    <div className="bg-[#FFFDF9] border border-saree-goldLight/30 rounded-lg overflow-hidden shadow-sm flex flex-col h-full animate-pulse">
      {/* Aspect Ratio 3/4 Image Skeleton */}
      <div className="relative overflow-hidden aspect-[3/4] bg-gradient-to-r from-gray-200 via-saree-gold/10 to-gray-200">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full animate-[shimmer_1.8s_infinite]" />
      </div>

      {/* Details Skeleton */}
      <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          {/* Subtitle / Category Placeholder */}
          <div className="h-2.5 w-1/2 bg-gray-200/80 rounded" />
          
          {/* Product Name Placeholder */}
          <div className="h-4 w-5/6 bg-gray-200 rounded" />
        </div>

        {/* Price & Rating Placeholder */}
        <div className="space-y-2 pt-2 border-t border-saree-goldLight/10">
          <div className="flex items-center justify-between">
            <div className="h-4 w-1/3 bg-saree-maroon/20 rounded" />
            <div className="h-3 w-1/4 bg-saree-gold/20 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProductGridSkeleton = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
};

export const ProductDetailSkeleton = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-pulse">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Gallery Image Skeleton */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[3/4] w-full bg-gradient-to-r from-gray-200 via-saree-gold/10 to-gray-200 rounded-xl overflow-hidden shadow-sm" />
          <div className="flex gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="w-20 h-24 bg-gray-200 rounded-lg flex-shrink-0" />
            ))}
          </div>
        </div>

        {/* Product Meta Details Skeleton */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="h-3 w-1/3 bg-saree-gold/30 rounded" />
            <div className="h-8 w-5/6 bg-gray-200 rounded" />
            <div className="h-4 w-1/2 bg-gray-200 rounded" />
          </div>

          <div className="h-10 w-2/3 bg-saree-maroon/20 rounded-lg" />
          
          <div className="space-y-3 pt-4 border-t border-gray-150">
            <div className="h-4 w-1/3 bg-gray-200 rounded" />
            <div className="flex gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="w-16 h-20 bg-gray-200 rounded-lg" />
              ))}
            </div>
          </div>

          <div className="h-12 w-full bg-saree-gold/40 rounded-xl" />
        </div>
      </div>
    </div>
  );
};

export default ProductCardSkeleton;
