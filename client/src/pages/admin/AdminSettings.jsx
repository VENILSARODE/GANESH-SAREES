import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import Loader from '../../components/common/Loader';
import {
  Store,
  Globe,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Save,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Building2,
  ShoppingCart,
  IndianRupee,
  Eye,
  EyeOff,
  Tag
} from 'lucide-react';
import { Link } from 'react-router-dom';

const AdminSettings = () => {
  const { settings, loading, updateStoreSettings } = useStore();
  const { showToast } = useToast();

  const [onlineSellingEnabled, setOnlineSellingEnabled] = useState(false);
  const [showProductPrice, setShowProductPrice] = useState(true);
  const [storeName, setStoreName] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [storeEmail, setStoreEmail] = useState('');
  const [storeWhatsApp, setStoreWhatsApp] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setOnlineSellingEnabled(Boolean(settings.onlineSellingEnabled));
      setShowProductPrice(settings.showProductPrice !== false);
      setStoreName(settings.storeName || 'Ganesh Sarees');
      setStoreAddress(settings.storeAddress || 'Ganesh Sarees Palace, Main Bazar, Chandni Chowk, New Delhi, 110006, India');
      setStorePhone(settings.storePhone || '+91 98765 43210');
      setStoreEmail(settings.storeEmail || 'support@ganeshsarees.com');
      setStoreWhatsApp(settings.storeWhatsApp || '+919876543210');
      setGoogleMapsUrl(settings.googleMapsUrl || 'https://maps.google.com/?q=Chandni+Chowk+Delhi');
    }
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateStoreSettings({
      onlineSellingEnabled,
      showProductPrice,
      storeName,
      storeAddress,
      storePhone,
      storeEmail,
      storeWhatsApp,
      googleMapsUrl
    });
    setSaving(false);

    if (res.success) {
      showToast(res.message || 'Store settings saved successfully', 'success');
    } else {
      showToast(res.message || 'Failed to save store settings', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader size="large" color="gold" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-playfair text-saree-charcoal flex items-center gap-2.5">
            <Store className="text-saree-maroon" size={26} />
            Store Settings & Selling Mode
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Control global store mode, customer purchasing behavior, and offline showcase settings.
          </p>
        </div>

        {/* Live Status Badge */}
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border shadow-xs ${
              onlineSellingEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-amber-50 text-amber-800 border-amber-300'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                onlineSellingEnabled ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {onlineSellingEnabled ? 'ONLINE SELLING ENABLED' : 'OFFLINE CATALOGUE MODE'}
          </span>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Online Selling Global Toggle */}
        <div className="bg-white rounded-xl border border-saree-goldLight/40 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Globe size={18} className="text-saree-maroon" />
                Online Store Mode
              </h2>
              <p className="text-xs text-gray-500">
                Global setting that dictates whether customers can purchase online or browse as an offline catalogue.
              </p>
            </div>
          </div>

          {/* Toggle Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* OFFLINE CATALOGUE MODE CARD */}
            <div
              onClick={() => setOnlineSellingEnabled(false)}
              className={`cursor-pointer rounded-lg p-5 border-2 transition-all duration-200 relative ${
                !onlineSellingEnabled
                  ? 'border-saree-maroon bg-saree-maroon/5 shadow-sm'
                  : 'border-gray-200 hover:border-gray-300 bg-gray-50/50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Building2
                      size={20}
                      className={!onlineSellingEnabled ? 'text-saree-maroon' : 'text-gray-400'}
                    />
                    <span className="font-bold text-sm text-gray-900">
                      OFFLINE STORE MODE (Current)
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Website is currently a catalogue. Customers can view products and visit the physical store to purchase.
                  </p>
                </div>
                <input
                  type="radio"
                  name="sellingMode"
                  checked={!onlineSellingEnabled}
                  onChange={() => setOnlineSellingEnabled(false)}
                  className="mt-1 text-saree-maroon focus:ring-saree-maroon h-4 w-4"
                />
              </div>

              <div className="mt-4 pt-3 border-t border-gray-200/60 text-[11px] text-gray-500 space-y-1">
                <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <CheckCircle size={14} className="text-emerald-600" />
                  Product Detail shows <strong>"VISIT STORE TO PURCHASE"</strong>
                </div>
                <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <CheckCircle size={14} className="text-emerald-600" />
                  Offline POS counter billing & inventory 100% active
                </div>
              </div>
            </div>

            {/* ONLINE SELLING ENABLED CARD */}
            <div
              onClick={() => setOnlineSellingEnabled(true)}
              className={`cursor-pointer rounded-lg p-5 border-2 transition-all duration-200 relative ${
                onlineSellingEnabled
                  ? 'border-emerald-600 bg-emerald-50/40 shadow-sm'
                  : 'border-gray-200 hover:border-gray-300 bg-gray-50/50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <ShoppingCart
                      size={20}
                      className={onlineSellingEnabled ? 'text-emerald-600' : 'text-gray-400'}
                    />
                    <span className="font-bold text-sm text-gray-900">
                      ONLINE + OFFLINE SELLING (Future)
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Customers can purchase products directly through the website using the integrated checkout.
                  </p>
                </div>
                <input
                  type="radio"
                  name="sellingMode"
                  checked={onlineSellingEnabled}
                  onChange={() => setOnlineSellingEnabled(true)}
                  className="mt-1 text-emerald-600 focus:ring-emerald-600 h-4 w-4"
                />
              </div>

              <div className="mt-4 pt-3 border-t border-gray-200/60 text-[11px] text-gray-500 space-y-1">
                <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <CheckCircle size={14} className="text-emerald-600" />
                  Product Detail shows <strong>"BUY NOW"</strong> and <strong>"ADD TO BAG"</strong>
                </div>
                <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <CheckCircle size={14} className="text-emerald-600" />
                  Online orders synchronize with unified central stock
                </div>
              </div>
            </div>
          </div>

          {/* Mode Summary Alert */}
          <div
            className={`p-4 rounded-lg flex items-start gap-3 text-xs leading-relaxed ${
              onlineSellingEnabled
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <ShieldCheck size={18} className="flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Active Mode: {onlineSellingEnabled ? 'ONLINE + PHYSICAL STORE' : 'CATALOGUE / PHYSICAL STORE'}
              </p>
              <p className="mt-0.5">
                {onlineSellingEnabled
                  ? 'E-commerce features are active. Customers can place online orders with home delivery. POS counter billing continues to operate on the same unified inventory.'
                  : 'E-commerce checkout is disabled. Product pages display "VISIT STORE TO PURCHASE" and WhatsApp enquiry actions. Customers are directed to the Chandni Chowk store.'}
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Product Price Display & Visibility Settings */}
        <div className="bg-white rounded-xl border border-saree-goldLight/40 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-4 gap-2">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Tag size={18} className="text-saree-maroon" />
                Product Price Display Settings
              </h2>
              <p className="text-xs text-gray-500">
                Control whether product prices and MRP are visible to online customers or displayed as 'Price on Request'.
              </p>
            </div>

            {/* Quick Toggle Switch Button */}
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-gray-700">
                {showProductPrice ? 'Prices Visible' : 'Prices Hidden'}
              </span>
              <button
                type="button"
                onClick={() => setShowProductPrice(prev => !prev)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  showProductPrice ? 'bg-emerald-600' : 'bg-gray-300'
                }`}
                title="Toggle Show/Hide Product Prices"
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    showProductPrice ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Price Toggle Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SHOW PRODUCT PRICES CARD */}
            <div
              onClick={() => setShowProductPrice(true)}
              className={`cursor-pointer rounded-lg p-5 border-2 transition-all duration-200 relative ${
                showProductPrice
                  ? 'border-emerald-600 bg-emerald-50/40 shadow-sm'
                  : 'border-gray-200 hover:border-gray-300 bg-gray-50/50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Eye
                      size={20}
                      className={showProductPrice ? 'text-emerald-600' : 'text-gray-400'}
                    />
                    <span className="font-bold text-sm text-gray-900">
                      SHOW PRODUCT PRICES (Active)
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Product selling prices, MRP, and discount badges are displayed across all customer-facing store pages.
                  </p>
                </div>
                <input
                  type="radio"
                  name="priceVisibility"
                  checked={showProductPrice}
                  onChange={() => setShowProductPrice(true)}
                  className="mt-1 text-emerald-600 focus:ring-emerald-600 h-4 w-4"
                />
              </div>

              <div className="mt-4 pt-3 border-t border-gray-200/60 text-[11px] text-gray-500 space-y-1">
                <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <CheckCircle size={14} className="text-emerald-600" />
                  Prices shown on Home, Shop, and Product Details (e.g. <strong>₹2,500</strong>)
                </div>
                <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <CheckCircle size={14} className="text-emerald-600" />
                  Discount % badges and MRP savings visible
                </div>
              </div>
            </div>

            {/* HIDE PRODUCT PRICES (PRICE ON REQUEST) CARD */}
            <div
              onClick={() => setShowProductPrice(false)}
              className={`cursor-pointer rounded-lg p-5 border-2 transition-all duration-200 relative ${
                !showProductPrice
                  ? 'border-saree-maroon bg-saree-maroon/5 shadow-sm'
                  : 'border-gray-200 hover:border-gray-300 bg-gray-50/50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <EyeOff
                      size={20}
                      className={!showProductPrice ? 'text-saree-maroon' : 'text-gray-400'}
                    />
                    <span className="font-bold text-sm text-gray-900">
                      HIDE PRICES / PRICE ON REQUEST
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Hides prices from online visitors and displays "Price on Request". Ideal for luxury bridal couture and showroom inquiries.
                  </p>
                </div>
                <input
                  type="radio"
                  name="priceVisibility"
                  checked={!showProductPrice}
                  onChange={() => setShowProductPrice(false)}
                  className="mt-1 text-saree-maroon focus:ring-saree-maroon h-4 w-4"
                />
              </div>

              <div className="mt-4 pt-3 border-t border-gray-200/60 text-[11px] text-gray-500 space-y-1">
                <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <CheckCircle size={14} className="text-saree-maroon" />
                  Product cards display <strong>"Price on Request"</strong>
                </div>
                <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                  <CheckCircle size={14} className="text-saree-maroon" />
                  Customers enquire via WhatsApp or visit the showroom for quotes
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Physical Store Location & Contact Information */}
        <div className="bg-white rounded-xl border border-saree-goldLight/40 p-6 shadow-sm space-y-5">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <MapPin size={18} className="text-saree-maroon" />
              Physical Store & Contact Details
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              These details are displayed in the footer and used by the "Visit Store" action on product pages.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Store / Brand Name</label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
                placeholder="Ganesh Sarees"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Store Physical Address</label>
              <textarea
                rows={2}
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
                placeholder="Store address..."
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                <Phone size={14} className="text-saree-gold" /> Contact Phone
              </label>
              <input
                type="text"
                value={storePhone}
                onChange={(e) => setStorePhone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
                placeholder="+91 98765 43210"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                <MessageCircle size={14} className="text-emerald-600" /> WhatsApp Number (for customer enquiries)
              </label>
              <input
                type="text"
                value={storeWhatsApp}
                onChange={(e) => setStoreWhatsApp(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
                placeholder="+919876543210"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                <Mail size={14} className="text-saree-gold" /> Support Email
              </label>
              <input
                type="email"
                value={storeEmail}
                onChange={(e) => setStoreEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
                placeholder="support@ganeshsarees.com"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1 flex items-center gap-1">
                <MapPin size={14} className="text-saree-maroon" /> Google Maps Link
              </label>
              <input
                type="text"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-saree-maroon focus:border-saree-maroon"
                placeholder="https://maps.google.com/..."
              />
            </div>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex items-center justify-between pt-2">
          <Link
            to="/shop"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs text-saree-maroon hover:underline font-semibold"
          >
            <ExternalLink size={14} /> Preview Customer Store
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-bold text-xs uppercase tracking-wider rounded shadow transition duration-200 active:scale-95 disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminSettings;
