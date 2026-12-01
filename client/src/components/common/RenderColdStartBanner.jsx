import React from 'react';

export const RenderColdStartBanner = ({ isDataLoading = true }) => {
  if (!isDataLoading) return null;

  return (
    <div className="w-full bg-gradient-to-r from-[#FFFDF9] via-[#FAF5E8] to-[#FFFDF9] border border-saree-gold/40 rounded-xl p-3 sm:p-4 text-center shadow-xs animate-fade-in my-4">
      <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-saree-charcoal font-medium">
        <span className="text-base sm:text-lg animate-pulse" role="img" aria-label="saree">🥻</span>
        <span>
          <strong className="text-saree-maroon font-playfair font-bold">Your collection is being ready 🥻</strong>
        </span>
        <div className="flex items-center gap-1 ml-1">
          <span className="w-1.5 h-1.5 rounded-full bg-saree-gold animate-ping" />
          <span className="w-1.5 h-1.5 rounded-full bg-saree-gold animate-ping delay-150" />
          <span className="w-1.5 h-1.5 rounded-full bg-saree-gold animate-ping delay-300" />
        </div>
      </div>
    </div>
  );
};

export default RenderColdStartBanner;
