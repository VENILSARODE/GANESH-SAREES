import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Instagram, Facebook, Award, ChevronDown, ChevronUp } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const Footer = () => {
  const { settings } = useStore();
  const [openSections, setOpenSections] = useState({
    categories: false,
    links: false,
    contact: false,
  });
  const [isHighlighted, setIsHighlighted] = useState(false);
  const contactSectionRef = useRef(null);
  const userManuallyToggledRef = useRef(false);

  const toggleSection = (section) => {
    if (section === 'contact') {
      userManuallyToggledRef.current = true;
    }
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  useEffect(() => {
    const targetElement = contactSectionRef.current;
    if (!targetElement) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          // If customer has not manually toggled it during this visit to the bottom, auto-expand and highlight
          if (!userManuallyToggledRef.current) {
            setOpenSections(prev => ({ ...prev, contact: true }));
            setIsHighlighted(true);
          }
        } else {
          // Reset manual toggle flag when user scrolls away so it can re-trigger on next return to the bottom
          userManuallyToggledRef.current = false;
          setIsHighlighted(false);
        }
      },
      {
        root: null,
        rootMargin: '0px 0px -20px 0px',
        threshold: 0.15
      }
    );

    observer.observe(targetElement);

    return () => {
      observer.disconnect();
    };
  }, []);

  const storeName = settings?.storeName || 'GANESH SAREES';
  const storeAddress = settings?.storeAddress || 'Ganesh Sarees Palace, Main Bazar, Chandni Chowk, New Delhi, 110006, India';
  const storePhone = settings?.storePhone || '+91 98765 43210';
  const storeEmail = settings?.storeEmail || 'support@ganeshsarees.com';
  const googleMapsUrl = settings?.googleMapsUrl || 'https://maps.google.com/?q=Chandni+Chowk+Delhi';

  return (
    <footer className="bg-saree-charcoal text-white pt-10 md:pt-16 pb-8 border-t-4 border-saree-gold">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-10">
        
        {/* About & Brand Info (Always visible, spans full on mobile) */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="Ganesh Sarees Logo" className="w-10 h-10 filter brightness-150" />
            <div>
              <span className="font-playfair text-lg font-bold tracking-wider text-saree-gold">
                {storeName.toUpperCase()}
              </span>
              <p className="text-[9px] text-gray-400 uppercase tracking-widest -mt-1">Pure Silk Heritage</p>
            </div>
          </div>
          <p className="text-gray-300 text-sm leading-relaxed max-w-sm">
            Visit our store and discover beautiful sarees for every special occasion. Enjoy exclusive in-store discounts, explore our latest collections, and experience the elegance of authentic Indian ethnic wear.
          </p>
          <div className="flex gap-4 pt-1">
            <a 
              href="https://www.instagram.com/_shree_ganesh_saree_centre_?xtok=bW1hMjNiMGV5cjYx" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-saree-gold hover:text-white transition-colors p-1" 
              aria-label="Visit our Instagram profile"
            >
              <Instagram size={20} />
            </a>
            <a 
              href="#" 
              className="text-saree-gold hover:text-white transition-colors p-1" 
              aria-label="Visit our Facebook page"
            >
              <Facebook size={20} />
            </a>
          </div>
        </div>

        {/* Categories Section (Collapsible on Mobile) */}
        <div className="border-t border-gray-800 pt-4 md:border-t-0 md:pt-0">
          <button 
            type="button"
            onClick={() => toggleSection('categories')}
            className="w-full md:pointer-events-none flex justify-between items-center text-left focus:outline-none"
          >
            <h3 className="font-playfair text-saree-gold text-base md:text-lg font-semibold tracking-wide md:mb-4">
              Shop By Category
            </h3>
            <span className="md:hidden text-saree-gold">
              {openSections.categories ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </span>
          </button>
          
          <ul className={`space-y-2.5 text-sm text-gray-300 mt-3 md:mt-0 transition-all duration-300 ${
            openSections.categories ? 'block' : 'hidden md:block'
          }`}>
            <li><Link to="/shop?category=banarasi-sarees" className="hover:text-saree-gold transition-colors block py-0.5">Banarasi Sarees</Link></li>
            <li><Link to="/shop?category=kanjivaram-sarees" className="hover:text-saree-gold transition-colors block py-0.5">Kanjivaram Sarees</Link></li>
            <li><Link to="/shop?category=silk-sarees" className="hover:text-saree-gold transition-colors block py-0.5">Pure Silk Sarees</Link></li>
            <li><Link to="/shop?category=organza-sarees" className="hover:text-saree-gold transition-colors block py-0.5">Organza Sarees</Link></li>
            <li><Link to="/shop?category=designer-sarees" className="hover:text-saree-gold transition-colors block py-0.5">Designer Sarees</Link></li>
          </ul>
        </div>

        {/* Information Links (Collapsible on Mobile) */}
        <div className="border-t border-gray-800 pt-4 md:border-t-0 md:pt-0">
          <button 
            type="button"
            onClick={() => toggleSection('links')}
            className="w-full md:pointer-events-none flex justify-between items-center text-left focus:outline-none"
          >
            <h3 className="font-playfair text-saree-gold text-base md:text-lg font-semibold tracking-wide md:mb-4">
              Quick Links
            </h3>
            <span className="md:hidden text-saree-gold">
              {openSections.links ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </span>
          </button>

          <ul className={`space-y-2.5 text-sm text-gray-300 mt-3 md:mt-0 transition-all duration-300 ${
            openSections.links ? 'block' : 'hidden md:block'
          }`}>
            <li><Link to="/shop" className="hover:text-saree-gold transition-colors block py-0.5">All Collections</Link></li>
            <li><Link to="/profile" className="hover:text-saree-gold transition-colors block py-0.5">My Account</Link></li>
            <li><Link to="/orders" className="hover:text-saree-gold transition-colors block py-0.5">Order Tracking</Link></li>
            <li><Link to="/wishlist" className="hover:text-saree-gold transition-colors block py-0.5">My Wishlist</Link></li>
            <li><Link to="/shop?collection=wedding-collection" className="hover:text-saree-gold transition-colors block py-0.5">Wedding Store</Link></li>
            <li className="pt-1"><Link to="/pos/login" className="text-saree-gold hover:text-white transition-colors block py-0.5 font-bold">POS Counter Login →</Link></li>
          </ul>
        </div>

        {/* Store Location / Contact (Collapsible on Mobile, Auto-expands and highlights near bottom) */}
        <div 
          id="store-contact-footer" 
          ref={contactSectionRef}
          className={`border-t border-gray-800 pt-4 pb-4 md:border-t-0 md:pt-0 md:pb-0 scroll-mt-20 rounded-xl transition-all duration-500 ${
            isHighlighted 
              ? 'md:bg-transparent bg-saree-maroon/15 p-3.5 sm:p-4 ring-1 ring-saree-gold/50 shadow-[0_0_25px_rgba(212,175,55,0.15)]' 
              : ''
          }`}
        >
          <button 
            type="button"
            onClick={() => toggleSection('contact')}
            className="w-full md:pointer-events-none flex justify-between items-center text-left focus:outline-none group"
          >
            <div className="flex items-center gap-2">
              <h3 className={`font-playfair text-base md:text-lg font-semibold tracking-wide md:mb-4 transition-all duration-300 ${
                isHighlighted ? 'text-saree-gold font-bold drop-shadow-[0_1px_4px_rgba(212,175,55,0.4)]' : 'text-saree-gold'
              }`}>
                Contact Store
              </h3>
              {isHighlighted && (
                <span className="md:hidden inline-flex items-center text-[9px] uppercase tracking-wider font-bold bg-saree-gold text-saree-charcoal px-2 py-0.5 rounded-full shadow-xs animate-pulse">
                  Showroom Info
                </span>
              )}
            </div>
            <span className="md:hidden text-saree-gold transition-transform duration-300">
              {openSections.contact ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </span>
          </button>

          <div className={`space-y-3.5 text-sm text-gray-300 mt-4 md:mt-0 transition-all duration-500 ease-in-out ${
            openSections.contact ? 'block animate-fade-in' : 'hidden md:block'
          }`}>
            <a 
              href={googleMapsUrl} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="flex gap-2.5 items-start hover:text-saree-gold transition-colors group"
            >
              <MapPin size={18} className="text-saree-gold flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
              <span className="leading-relaxed">{storeAddress}</span>
            </a>
            <a 
              href={`tel:${storePhone.replace(/\s+/g, '')}`} 
              className="flex gap-2.5 items-center hover:text-saree-gold transition-colors"
            >
              <Phone size={18} className="text-saree-gold" />
              <span>{storePhone}</span>
            </a>
            <a 
              href={`mailto:${storeEmail}`} 
              className="flex gap-2.5 items-center hover:text-saree-gold transition-colors"
            >
              <Mail size={18} className="text-saree-gold" />
              <span>{storeEmail}</span>
            </a>
            <div className="flex gap-2.5 items-center text-xs text-saree-gold bg-saree-maroon/20 p-2.5 rounded border border-saree-gold/20">
              <Award size={18} className="flex-shrink-0" />
              <span>100% Genuine Handloom Quality Certified</span>
            </div>
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-gray-800 text-center text-[10px] sm:text-xs text-gray-400">
        <p>&copy; {new Date().getFullYear()} Ganesh Sarees. All Rights Reserved. Designed for elegance.</p>
      </div>
    </footer>
  );
};

export default Footer;
