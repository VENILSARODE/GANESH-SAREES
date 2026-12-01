import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';

const FASHION_ICONS = ['🥻', '✨', '🪷', '✨'];

export const Loader = ({ size = 'medium', color = 'maroon' }) => {
  const sizeClasses = {
    small: 'w-5 h-5 border-2',
    medium: 'w-9 h-9 border-2',
    large: 'w-12 h-12 border-3'
  };

  const colorClasses = {
    maroon: 'border-saree-maroon/20 border-t-saree-maroon',
    gold: 'border-saree-gold/20 border-t-saree-gold',
    white: 'border-white/20 border-t-white'
  };

  return (
    <div className="flex justify-center items-center py-6">
      <div className={`animate-spin rounded-full ${sizeClasses[size]} ${colorClasses[color]}`}></div>
    </div>
  );
};

export const PageLoader = ({ fullScreen = false }) => {
  const [iconIdx, setIconIdx] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Cycle subtle saree/silk fashion icons smoothly every 700ms
  useEffect(() => {
    const iconInterval = setInterval(() => {
      setIconIdx(prev => (prev + 1) % FASHION_ICONS.length);
    }, 700);

    const timer = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);

    return () => {
      clearInterval(iconInterval);
      clearInterval(timer);
    };
  }, []);

  return (
    <div
      className={`${
        fullScreen ? 'fixed inset-0 z-50' : 'min-h-[60vh] w-full'
      } bg-[#FAF8F5] flex flex-col items-center justify-center p-4 transition-all duration-300`}
    >
      {/* Compact Central Fashion Emblem */}
      <div className="flex flex-col items-center space-y-3">
        
        {/* Animated Icon Ring */}
        <div className="relative w-14 h-14 flex items-center justify-center">
          {/* Subtle spinning gold ring border */}
          <div className="absolute inset-0 rounded-full border border-saree-gold/30 border-t-saree-maroon animate-spin" style={{ animationDuration: '1.2s' }} />
          
          {/* Gentle pulsing inner halo */}
          <div className="absolute inset-2 rounded-full bg-saree-gold/10 animate-pulse" />

          {/* Central Fashion Icon */}
          <span className="text-lg transition-transform duration-300 transform scale-110">
            {FASHION_ICONS[iconIdx]}
          </span>
        </div>

        {/* Minimal Premium Caption */}
        <div className="text-center space-y-1">
          <p className="font-playfair text-xs font-semibold tracking-wider text-saree-maroon">
            Your collection is being ready 🥻
          </p>
        </div>

        {/* Soft Reload Fallback (only if backend takes >45s) */}
        {elapsedSeconds > 45 && (
          <button
            onClick={() => window.location.reload()}
            className="text-[10px] text-saree-maroon underline font-medium hover:text-saree-gold transition cursor-pointer pt-1 flex items-center gap-1"
          >
            <RefreshCw size={10} />
            <span>Reload</span>
          </button>
        )}

      </div>
    </div>
  );
};

export default Loader;
