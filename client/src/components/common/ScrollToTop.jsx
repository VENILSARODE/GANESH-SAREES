import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// In-memory scroll position storage
const pageScrollPositions = new Map();

// Enable manual scroll restoration in browser history API so React has full control
if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual';
}

const ScrollToTop = () => {
  const location = useLocation();
  const navType = useNavigationType();
  const locationKey = `${location.pathname}${location.search}`;

  // 1. Capture scroll position continuously and on clicks
  useEffect(() => {
    let ticking = false;
    const savePos = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      pageScrollPositions.set(locationKey, y);
      try {
        sessionStorage.setItem(`pos_${locationKey}`, y.toString());
      } catch (e) {}
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          savePos();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('click', savePos, { capture: true, passive: true });
    window.addEventListener('beforeunload', savePos);

    return () => {
      savePos();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('click', savePos);
      window.removeEventListener('beforeunload', savePos);
    };
  }, [locationKey]);

  // 2. Handle navigation: PUSH -> Scroll to Top; POP -> Precise Restoration
  useEffect(() => {
    if (navType === 'POP') {
      const restoreId = sessionStorage.getItem('gs_restore_product_id') || window.__last_clicked_product?.id;
      const restoreSlug = sessionStorage.getItem('gs_restore_product_slug') || window.__last_clicked_product?.slug;
      const cardTopOffset = parseFloat(sessionStorage.getItem('gs_restore_card_offset') || (window.__last_clicked_product ? String(window.__last_clicked_product.cardTopOffset) : '100'));
      
      let targetY = pageScrollPositions.get(locationKey);
      if (targetY === undefined) {
        const stored = sessionStorage.getItem(`pos_${locationKey}`);
        if (stored !== null) targetY = parseInt(stored, 10);
      }
      if (targetY === undefined) {
        const lastScrollY = sessionStorage.getItem('gs_restore_scroll_y') || (window.__last_clicked_product ? String(window.__last_clicked_product.scrollY) : null);
        if (lastScrollY !== null) targetY = parseInt(lastScrollY, 10);
      }

      let restored = false;
      let attempts = 0;
      const maxAttempts = 20;

      const performRestoration = () => {
        let el = null;
        if (restoreId) el = document.getElementById(`product-card-${restoreId}`);
        if (!el && restoreSlug) el = document.querySelector(`[data-product-slug="${restoreSlug}"]`);

        if (el) {
          const rect = el.getBoundingClientRect();
          const currentY = window.scrollY || window.pageYOffset || 0;
          const computedY = rect.top + currentY - (cardTopOffset > 0 ? cardTopOffset : 100);
          window.scrollTo({
            top: Math.max(0, Math.round(computedY)),
            left: 0,
            behavior: 'instant'
          });
          restored = true;
        } else if (targetY !== undefined && targetY !== null && targetY >= 0) {
          const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          window.scrollTo({
            top: Math.min(targetY, maxScroll),
            left: 0,
            behavior: 'instant'
          });
          if (maxScroll >= targetY * 0.9) {
            restored = true;
          }
        }

        attempts++;
        if (!restored && attempts < maxAttempts) {
          requestAnimationFrame(performRestoration);
        }
      };

      // Execute restoration immediately on first paint
      requestAnimationFrame(performRestoration);

      // Follow-up verification timers as images, layout & fonts settle
      const t1 = setTimeout(performRestoration, 50);
      const t2 = setTimeout(performRestoration, 150);
      const t3 = setTimeout(performRestoration, 350);
      const t4 = setTimeout(performRestoration, 700);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
      };
    } else {
      // New link clicked (PUSH) -> Scroll to top immediately
      // (Do NOT delete gs_restore markers if navigating to product detail page)
      const isNavigatingToProduct = location.pathname.startsWith('/product/');
      if (!isNavigatingToProduct) {
        try {
          sessionStorage.removeItem('gs_restore_product_id');
          sessionStorage.removeItem('gs_restore_product_slug');
          sessionStorage.removeItem('gs_restore_card_offset');
          sessionStorage.removeItem('gs_restore_scroll_y');
          sessionStorage.removeItem('gs_restore_from_path');
          window.__last_clicked_product = null;
        } catch (e) {}
      }

      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant'
      });
    }
  }, [location.pathname, location.search, navType, locationKey]);

  return null;
};

export default ScrollToTop;
