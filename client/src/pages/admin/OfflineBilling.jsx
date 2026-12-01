import React, { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import { getImageUrl, DEFAULT_SAREE_FALLBACK, isPlaceholderImage } from '../../utils/imageHelper';
import { getAllProductColorOptions } from '../../utils/colorHelper';
import ReceiptPrint from '../../components/pos/ReceiptPrint';
import { calculateClientGST } from '../../utils/taxHelper';
import {
  Search,
  ScanLine,
  Trash2,
  Plus,
  Minus,
  User,
  Phone,
  Receipt,
  Sparkles,
  X,
  FolderOpen,
  Coins,
  CreditCard,
  QrCode,
  Banknote,
  Percent,
  IndianRupee,
  RotateCcw,
  Tag
} from 'lucide-react';

const OfflineBilling = () => {
  const toast = useToast();
  const { user } = useAuth();
  
  // POS Cart State
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [discountPercentage, setDiscountPercentage] = useState('');
  const [discountMode, setDiscountMode] = useState('flat'); // 'none' | 'flat' | 'pct'
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [cashReceived, setCashReceived] = useState('');

  // Cashier Active Shift State (optional)
  const [activeShift, setActiveShift] = useState(null);

  // Customer Info (Always visible, optional)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [isSearchingCustomer, setIsSearchingCustomer] = useState(false);
  const customerDropdownRef = useRef(null);
  const customerDebounceRef = useRef(null);
  const customerPhoneInputRef = useRef(null);

  // Search & Barcode Lookup
  const [scanInput, setScanInput] = useState('');
  const [manualSearch, setManualSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);

  // Holding Bills State
  const [heldBills, setHeldBills] = useState([]);

  // Modals / Overlays
  const [colorSelectorData, setColorSelectorData] = useState(null); // { product, variants }
  const [generatedBill, setGeneratedBill] = useState(null); // holds generated bill details for printing

  // Direct Manual Item Sale State (Quick Bill unregistered item)
  const [selectedSareeType, setSelectedSareeType] = useState('Saree');
  const [customSareeType, setCustomSareeType] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const manualAmountInputRef = useRef(null);
  const customItemInputRef = useRef(null);

  // Loading States
  const [submitLoading, setSubmitLoading] = useState(false);

  // Centralized Tax & GST Config
  const [taxConfig, setTaxConfig] = useState(null);

  // Refs for auto-focusing
  const scanInputRef = useRef(null);
  const discountInputRef = useRef(null);

  const fetchActiveShift = async () => {
    try {
      const res = await api.get('/pos/shift/active');
      if (res.data.success) {
        setActiveShift(res.data.shift);
      }
    } catch (err) {
      console.error('Failed to load active shift', err);
    } finally {
      setShiftLoading(false);
    }
  };

  const fetchTaxConfig = async () => {
    try {
      const res = await api.get('/pos/tax-config');
      if (res.data.success && res.data.config) {
        setTaxConfig(res.data.config);
      }
    } catch (err) {
      console.error('Failed to load tax config for POS billing', err);
    }
  };

  useEffect(() => {
    fetchActiveShift();
    fetchTaxConfig();
    if (scanInputRef.current) {
      scanInputRef.current.focus();
    }
  }, []);

  // Handle click outside customer dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (customerDropdownRef.current && !customerDropdownRef.current.contains(event.target)) {
        setShowCustomerDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Helper to ensure physical Numpad keys (Numpad0-Numpad9, NumpadDecimal, NumpadEnter)
   * and standard top-row number keys (Digit0-Digit9) work seamlessly across all POS input fields.
   */
  const handleNumericKeyDown = (e, allowDecimal = true) => {
    // Standard control and navigation keys
    const controlKeys = [
      'Backspace',
      'Tab',
      'Enter',
      'Escape',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End'
    ];

    if (controlKeys.includes(e.key) || e.code === 'NumpadEnter') {
      return;
    }

    // Allow copy/paste/select shortcuts
    if (e.ctrlKey || e.metaKey) {
      return;
    }

    // Recognize digits from top row (Digit0-Digit9), Numpad (Numpad0-Numpad9), or character '0'-'9'
    const isDigitKey =
      (e.key >= '0' && e.key <= '9') ||
      (e.code && e.code.startsWith('Digit') && e.code.length === 6) ||
      (e.code && e.code.startsWith('Numpad') && /^Numpad[0-9]$/.test(e.code));

    // Recognize decimal point (. or NumpadDecimal)
    const isDecimalKey = allowDecimal && (e.key === '.' || e.code === 'NumpadDecimal');

    if (!isDigitKey && !isDecimalKey) {
      e.preventDefault();
    }
  };

  // Cashier Keyboard Shortcuts (F2: Customer, F3: Discount, F4: Payment, Enter: Submit)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (colorSelectorData || generatedBill) return;

      const activeEl = document.activeElement;
      const isTyping =
        activeEl &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName) ||
          activeEl.isContentEditable);

      if (e.key === 'F2') {
        e.preventDefault();
        if (customerPhoneInputRef.current) customerPhoneInputRef.current.focus();
      } else if (e.key === 'F3') {
        e.preventDefault();
        setDiscountMode(prev => prev === 'none' ? 'flat' : prev);
        setTimeout(() => {
          if (discountInputRef.current) discountInputRef.current.focus();
        }, 50);
      } else if (e.key === 'F4') {
        e.preventDefault();
        const methods = ['Cash', 'UPI', 'Card', 'Other'];
        const nextIdx = (methods.indexOf(paymentMethod) + 1) % methods.length;
        setPaymentMethod(methods[nextIdx]);
      } else if (e.key === 'Enter' || e.code === 'NumpadEnter') {
        if (!isTyping) {
          e.preventDefault();
          if (cart.length > 0) {
            handleGenerateBill();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [colorSelectorData, generatedBill, paymentMethod, cart]);



  // Real-time debounced customer lookup (10 digits max)
  const handlePhoneChange = (e) => {
    const rawVal = e.target.value;
    const cleanDigits = rawVal.replace(/\D/g, '').slice(0, 10);
    setCustomerPhone(cleanDigits);
    setSelectedCustomerId(null);

    if (customerDebounceRef.current) {
      clearTimeout(customerDebounceRef.current);
    }

    const trimmed = cleanDigits.trim();
    if (!trimmed) {
      setCustomerSuggestions([]);
      setShowCustomerDropdown(false);
      setIsSearchingCustomer(false);
      return;
    }

    setIsSearchingCustomer(true);
    setShowCustomerDropdown(true);

    customerDebounceRef.current = setTimeout(async () => {
      try {
        const res = await api.get(`/pos/customer?phone=${encodeURIComponent(trimmed)}`);
        if (res.data.success) {
          const list = res.data.customers || [];
          setCustomerSuggestions(list);
          setShowCustomerDropdown(true);

          if (res.data.exactMatch && trimmed.replace(/\D/g, '').length === 10) {
            setCustomerName(res.data.exactMatch.name || '');
            const cleanEmail = res.data.exactMatch.email;
            setCustomerEmail((cleanEmail && cleanEmail !== 'undefined') ? cleanEmail : '');
            setCustomerGstin(res.data.exactMatch.gstin || '');
            setSelectedCustomerId(res.data.exactMatch._id || null);
          }
        } else {
          setCustomerSuggestions([]);
        }
      } catch (err) {
        console.error('Customer lookup error', err);
        setCustomerSuggestions([]);
      } finally {
        setIsSearchingCustomer(false);
      }
    }, 250);
  };

  const handleSelectCustomer = (cust) => {
    const formattedPhone = (cust.phone || '').replace(/\D/g, '').slice(-10);
    setCustomerPhone(formattedPhone);
    setCustomerName(cust.name || '');
    const cleanEmail = cust.email;
    setCustomerEmail((cleanEmail && cleanEmail !== 'undefined') ? cleanEmail : '');
    setCustomerGstin(cust.gstin || '');
    setSelectedCustomerId(cust._id || cust.customerId || cust.userId || null);
    setShowCustomerDropdown(false);
    toast.showToast(`Customer loaded: ${cust.name}`, 'success');
  };

  // Handle Barcode Scan / Enter Key Submit
  const handleBarcodeSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!scanInput.trim()) return;

    const query = scanInput.trim();
    setScanInput(''); // clear immediately for continuous hardware scanning
    
    try {
      const res = await api.get(`/pos/lookup?q=${encodeURIComponent(query)}`);
      if (res.data.success) {
        const data = res.data;
        if (data.type === 'exact_variant') {
          addToCart(data.product, data.variant);
        } else if (data.type === 'exact_base') {
          addToCart(data.product, null);
        } else if (data.type === 'base_product_with_variants') {
          const opts = getAllProductColorOptions(data.product);
          setColorSelectorData({ product: data.product, variants: opts.length > 0 ? opts : data.variants });
        } else if (data.type === 'search_results' && data.results.length > 0) {
          if (data.results.length === 1) {
            const prod = data.results[0];
            const opts = getAllProductColorOptions(prod);
            if (opts.length > 1) {
              setColorSelectorData({ product: prod, variants: opts });
            } else {
              addToCart(prod, null);
            }
          } else {
            setSearchResults(data.results);
            toast.showToast(`Found ${data.results.length} sarees in catalog.`, 'info');
          }
        } else {
          toast.showToast('Product SKU/Barcode not found.', 'warning');
        }
      } else {
        toast.showToast('Product not found.', 'warning');
      }
    } catch (err) {
      toast.showToast('Lookup request failed.', 'error');
    } finally {
      setTimeout(() => {
        if (scanInputRef.current) scanInputRef.current.focus();
      }, 50);
    }
  };

  // Handle manual product text search
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (manualSearch.trim().length > 2) {
        setIsSearchingProducts(true);
        try {
          const res = await api.get(`/pos/lookup?q=${encodeURIComponent(manualSearch)}`);
          if (res.data.success && res.data.type === 'search_results') {
            setSearchResults(res.data.results);
          } else if (res.data.success && res.data.product) {
            setSearchResults([res.data.product]);
          } else {
            setSearchResults([]);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setIsSearchingProducts(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [manualSearch]);

  // Core Add to Cart logic
  const addToCart = (product, variant) => {
    const isBase = !variant || variant.isBase;
    const variantId = isBase ? null : variant._id;
    const colorName = isBase ? (product.color || null) : variant.colorName;
    const itemSku = isBase ? product.sku : variant.sku;
    const price = isBase ? product.sellingPrice : (variant.price || product.sellingPrice);
    const stockQty = isBase ? product.stockQuantity : variant.stockQuantity;

    // Check if already in cart
    const existingIndex = cart.findIndex(
      item => item.product === product._id && item.variantId === variantId
    );

    if (existingIndex > -1) {
      const currentQty = cart[existingIndex].quantity;
      if (currentQty + 1 > stockQty) {
        toast.showToast(`Only ${stockQty} units available in inventory.`, 'warning');
        return;
      }
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
      toast.showToast(`Quantity incremented (${updated[existingIndex].quantity}).`, 'success');
    } else {
      if (stockQty < 1) {
        toast.showToast('This item is currently out of stock.', 'warning');
        return;
      }
      const targetCover = isBase
        ? product.coverImage
        : ((variant.coverImage && !isPlaceholderImage(variant.coverImage)) ? variant.coverImage : product.coverImage);
      const newItem = {
        product: product._id,
        variantId,
        colorName,
        sku: itemSku,
        price,
        name: product.name,
        coverImage: targetCover,
        quantity: 1,
        maxStock: stockQty
      };
      setCart([...cart, newItem]);
      toast.showToast(`${product.name}${colorName ? ' (' + colorName + ')' : ''} added to bill.`, 'success');
    }

    // Refocus scanner field
    setTimeout(() => {
      if (scanInputRef.current) scanInputRef.current.focus();
    }, 50);
  };

  // Handle direct inline item addition (Quick bill / Unregistered / Non-inventory item)
  const handleAddManualSaree = (e) => {
    if (e) e.preventDefault();
    const isOther = selectedSareeType === 'Other';
    const cleanCustomName = customSareeType.trim();

    if (isOther && !cleanCustomName) {
      toast.showToast('Please enter a product name.', 'warning');
      if (customItemInputRef.current) customItemInputRef.current.focus();
      return;
    }

    const priceNum = parseFloat(manualAmount);
    if (isNaN(priceNum) || priceNum <= 0) {
      toast.showToast('Please enter a valid amount greater than ₹0.', 'warning');
      if (manualAmountInputRef.current) manualAmountInputRef.current.focus();
      return;
    }

    // Exact name as entered or selected - NEVER append "Saree"
    const displayName = (isOther ? cleanCustomName : selectedSareeType).trim();

    const manualItem = {
      id: `manual_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      product: null,
      isManualSale: true,
      sareeType: displayName,
      colorName: null,
      sku: 'GS-SAREE',
      price: priceNum,
      name: displayName,
      coverImage: '/images/placeholders/saree-placeholder.jpg',
      quantity: 1,
      maxStock: 9999
    };

    setCart(prev => [...prev, manualItem]);
    toast.showToast(`${displayName} added to bill (₹${priceNum.toLocaleString('en-IN')}).`, 'success');

    setManualAmount('');
    if (isOther) setCustomSareeType('');

    setTimeout(() => {
      if (scanInputRef.current) scanInputRef.current.focus();
    }, 50);
  };

  // Quantity updates
  const updateQty = (index, delta) => {
    const updated = [...cart];
    const item = updated[index];
    const targetQty = item.quantity + delta;

    if (targetQty < 1) {
      removeCartItem(index);
      return;
    }

    const maxLimit = item.isManualSale ? 9999 : item.maxStock;
    if (targetQty > maxLimit) {
      toast.showToast(`Only ${item.maxStock} units available in stock.`, 'warning');
      return;
    }

    item.quantity = targetQty;
    setCart(updated);
  };

  const removeCartItem = (index) => {
    const updated = [...cart];
    const removed = updated.splice(index, 1);
    setCart(updated);
    toast.showToast(`${removed[0].name} removed from bill.`, 'info');
    setTimeout(() => {
      if (scanInputRef.current) scanInputRef.current.focus();
    }, 50);
  };

  // Math calculators
  const subTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const grandTotal = Math.max(0, subTotal - discount);
  const taxBreakdown = calculateClientGST(taxConfig, cart, discount, taxConfig?.businessState || 'Karnataka');

  const handleFlatDiscountChange = (val) => {
    const flatVal = Math.max(0, parseFloat(val) || 0);
    const clampedVal = Math.min(subTotal, flatVal);
    setDiscount(clampedVal);
    
    if (subTotal > 0 && clampedVal > 0) {
      setDiscountPercentage(((clampedVal / subTotal) * 100).toFixed(1));
    } else {
      setDiscountPercentage('');
    }
  };

  const handlePercentageDiscountChange = (val) => {
    const pctVal = Math.max(0, parseFloat(val) || 0);
    const clampedPct = Math.min(100, pctVal);
    setDiscountPercentage(val === '' ? '' : clampedPct.toString());
    
    if (subTotal > 0 && clampedPct > 0) {
      setDiscount(Math.round((subTotal * clampedPct) / 100));
    } else {
      setDiscount(0);
    }
  };

  // Auto-adjust flat discount if percentage is active when cart items change
  useEffect(() => {
    if (discountMode === 'pct' && discountPercentage !== '') {
      const pct = parseFloat(discountPercentage);
      if (!isNaN(pct) && pct > 0) {
        const calculatedFlat = Math.min(subTotal, Math.round((subTotal * pct) / 100));
        setDiscount(calculatedFlat);
      }
    } else if (discountMode === 'none') {
      setDiscount(0);
      setDiscountPercentage('');
    }
  }, [subTotal, discountMode]);

  // Cash denomination calculator
  const cashChange = paymentMethod === 'Cash' && parseFloat(cashReceived) > 0
    ? Math.max(0, parseFloat(cashReceived) - grandTotal)
    : 0;

  // POS Hold Bill
  const holdCurrentBill = () => {
    if (cart.length === 0) {
      toast.showToast('Cannot hold an empty bill.', 'warning');
      return;
    }
    const newHold = {
      id: Date.now(),
      cart,
      discount,
      discountPercentage,
      discountMode,
      customerName,
      customerPhone,
      customerEmail,
      customerGstin,
      customerId: selectedCustomerId,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setHeldBills([...heldBills, newHold]);
    startNewBill(false);
    toast.showToast('Bill placed on Hold successfully.', 'info');
  };

  const restoreHeldBill = (held) => {
    setCart(held.cart);
    setDiscount(held.discount);
    setDiscountPercentage(held.discountPercentage || '');
    setDiscountMode(held.discountMode || 'none');
    setCustomerName(held.customerName || '');
    setCustomerPhone(held.customerPhone || '');
    setCustomerEmail(held.customerEmail || '');
    setCustomerGstin(held.customerGstin || '');
    setSelectedCustomerId(held.customerId || null);
    setCustomerSuggestions([]);
    setShowCustomerDropdown(false);
    setHeldBills(heldBills.filter(h => h.id !== held.id));
    toast.showToast('Held bill restored.', 'success');
    setTimeout(() => {
      if (scanInputRef.current) scanInputRef.current.focus();
    }, 50);
  };

  // Start / Reset New Bill
  const startNewBill = (showToastNotice = true) => {
    setCart([]);
    setDiscount(0);
    setDiscountPercentage('');
    setDiscountMode('flat');
    setPaymentMethod('Cash');
    setCashReceived('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setCustomerGstin('');
    setSelectedCustomerId(null);
    setCustomerSuggestions([]);
    setShowCustomerDropdown(false);
    setManualSearch('');
    setSearchResults([]);
    setGeneratedBill(null);
    setColorSelectorData(null);
    setSelectedSareeType('Saree');
    setCustomSareeType('');
    setManualAmount('');
    if (showToastNotice) {
      toast.showToast('Ready for new bill. Scanner active.', 'info');
    }
    setTimeout(() => {
      if (scanInputRef.current) scanInputRef.current.focus();
    }, 100);
  };

  // Submit Bill
  const handleGenerateBill = async () => {
    if (cart.length === 0) {
      toast.showToast('Please add at least one item to generate a bill.', 'warning');
      if (scanInputRef.current) scanInputRef.current.focus();
      return;
    }

    setSubmitLoading(true);
    try {
      const payload = {
        items: cart.map(i => ({
          product: i.product || undefined,
          isManualSale: !!i.isManualSale,
          sareeType: i.sareeType,
          variantId: i.variantId,
          quantity: i.quantity,
          price: i.price,
          name: i.name,
          sku: i.sku || 'MANUAL-SALE',
          colorName: i.colorName,
          coverImage: i.coverImage
        })),
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim() || undefined,
        customerEmail: customerEmail.trim() || undefined,
        customerGstin: customerGstin.trim() || undefined,
        customerId: selectedCustomerId || undefined,
        paymentMethod,
        discount: Number(discount)
      };

      const res = await api.post('/pos/bill', payload);
      if (res.data.success) {
        toast.showToast('Bill Generated successfully!', 'success');
        setGeneratedBill(res.data.order);
        setCart([]);
        setDiscount(0);
        setDiscountPercentage('');
        setDiscountMode('flat');
        setCashReceived('');
        setCustomerName('');
        setCustomerPhone('');
        setCustomerEmail('');
        setCustomerGstin('');
        setSelectedCustomerId(null);
        setCustomerSuggestions([]);
        setShowCustomerDropdown(false);
        setManualSearch('');
        setSearchResults([]);
        setSelectedSareeType('Saree');
        setCustomSareeType('');
        setManualAmount('');
        
        window.dispatchEvent(new Event('pos_shift_updated'));
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Unable to generate bill. Please try again.', 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  const cashierDisplayName = user?.name || activeShift?.cashier?.name || 'Ganesh Admin';

  return (
    <div className="min-h-full flex flex-col space-y-2.5 select-none print:hidden pb-6">
      {/* 1. COMPACT HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-200 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold font-playfair text-gray-900 leading-none">New Bill</h1>
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Online
            </span>
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Scan barcode or search saree to add items &bull; Counter Register &bull; Cashier: <strong className="text-gray-700 font-semibold">{cashierDisplayName}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {heldBills.length > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                <FolderOpen size={12} /> Held ({heldBills.length}):
              </span>
              {heldBills.map((hb) => (
                <button
                  key={hb.id}
                  type="button"
                  onClick={() => restoreHeldBill(hb)}
                  className="bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 text-[10px] font-bold px-2 py-0.5 rounded transition shadow-xs"
                >
                  Restore {hb.createdAt}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => startNewBill(true)}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 text-[11px] font-bold px-2.5 py-1 rounded-lg transition flex items-center gap-1 shadow-xs active:scale-95"
          >
            <RotateCcw size={12} /> New Bill
          </button>
        </div>
      </div>

      {/* 2. MAIN 2-COLUMN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
        
        {/* LEFT COLUMN: SCANNER, SEARCH & BILL ITEMS (7 Cols on Desktop) */}
        <div className="lg:col-span-7 xl:col-span-7 flex flex-col space-y-2.5">
          
          {/* BARCODE SCANNER & MANUAL SAREE SALE INPUT CARD */}
          <div className="bg-white border border-gray-200 p-2.5 rounded-xl shadow-xs space-y-2 flex-shrink-0">
            {/* Top row: Barcode / SKU Scan */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <ScanLine size={14} className="text-saree-maroon" />
                  <span>SCAN BARCODE / ENTER SKU</span>
                </label>
                <span className="text-[9px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Scanner Ready
                </span>
              </div>

              <form onSubmit={handleBarcodeSubmit} className="flex gap-1.5">
                <div className="relative flex-grow">
                  <input
                    ref={scanInputRef}
                    type="text"
                    placeholder="Scan barcode or enter SKU..."
                    className="w-full bg-[#FFFDF9] border border-gray-300 focus:border-saree-maroon rounded-lg pl-8 pr-3 py-1.5 text-xs font-mono font-bold text-gray-900 focus:outline-none focus:ring-1 focus:ring-saree-maroon transition shadow-inner"
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.code === 'NumpadEnter') {
                        e.preventDefault();
                        handleBarcodeSubmit();
                      }
                    }}
                  />
                  <ScanLine size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-saree-maroon" />
                </div>
                <button
                  type="submit"
                  className="bg-saree-maroon hover:bg-saree-maroon/90 text-white px-3 py-1.5 font-bold text-xs uppercase tracking-wider rounded-lg shadow-xs transition flex items-center gap-1 flex-shrink-0 active:scale-95 cursor-pointer"
                >
                  <Plus size={13} /> SCAN / ADD
                </button>
              </form>
            </div>

            {/* Bottom row: Item Dropdown & Amount (Quick Bill unregistered item) */}
            <form onSubmit={handleAddManualSaree} className="pt-2 border-t border-gray-100 flex flex-wrap sm:flex-nowrap items-center gap-1.5">
              <div className="flex items-center gap-1 text-[10px] font-bold text-gray-600 uppercase tracking-wider flex-shrink-0">
                <Tag size={12} className="text-saree-maroon" />
                <span>ITEM:</span>
              </div>

              {/* Product Name Dropdown */}
              <div className="flex-1 min-w-[140px]">
                <select
                  value={selectedSareeType}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedSareeType(val);
                    if (val === 'Other') {
                      setTimeout(() => customItemInputRef.current?.focus(), 50);
                    } else {
                      if (manualAmountInputRef.current) manualAmountInputRef.current.focus();
                    }
                  }}
                  className="w-full bg-[#FFFDF9] border border-amber-300 focus:border-amber-600 rounded-lg px-2.5 py-1.5 text-xs font-bold text-gray-900 focus:outline-none focus:ring-1 focus:ring-amber-500 transition shadow-inner cursor-pointer"
                >
                  <option value="Saree">Saree</option>
                  <option value="Banarasi Saree">Banarasi Saree</option>
                  <option value="Chiffon Saree">Chiffon Saree</option>
                  <option value="Cotton Saree">Cotton Saree</option>
                  <option value="Designer Saree">Designer Saree</option>
                  <option value="Georgette Saree">Georgette Saree</option>
                  <option value="Kanjivaram Saree">Kanjivaram Saree</option>
                  <option value="Linen Saree">Linen Saree</option>
                  <option value="Mysore Silk Saree">Mysore Silk Saree</option>
                  <option value="Organza Saree">Organza Saree</option>
                  <option value="Paithani Saree">Paithani Saree</option>
                  <option value="Printed Saree">Printed Saree</option>
                  <option value="Silk Saree">Silk Saree</option>
                  <option value="Bridal Saree">Bridal Saree</option>
                  <option value="Embroidered Saree">Embroidered Saree</option>
                  <option value="Petticoat">Petticoat</option>
                  <option value="Blouse">Blouse</option>
                  <option value="Blouse Piece">Blouse Piece</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Custom Product Name Input if 'Other' */}
              {selectedSareeType === 'Other' && (
                <input
                  ref={customItemInputRef}
                  type="text"
                  placeholder="Enter product name (e.g. Lehenga)..."
                  value={customSareeType}
                  onChange={(e) => setCustomSareeType(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.code === 'NumpadEnter') {
                      e.preventDefault();
                      manualAmountInputRef.current?.focus();
                    }
                  }}
                  className="w-28 sm:w-36 bg-[#FFFDF9] border border-amber-300 focus:border-amber-600 rounded-lg px-2 py-1.5 text-xs font-semibold text-gray-900 focus:outline-none transition shadow-inner"
                  required
                />
              )}

              {/* Amount Input */}
              <div className="relative w-24 sm:w-28 flex-shrink-0">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-bold text-gray-500 text-xs">₹</span>
                <input
                  ref={manualAmountInputRef}
                  type="number"
                  min="1"
                  step="any"
                  placeholder="Amount"
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  onKeyDown={(e) => handleNumericKeyDown(e, true)}
                  className="w-full bg-[#FFFDF9] border border-amber-300 focus:border-amber-600 rounded-lg pl-6 pr-2 py-1.5 text-xs font-bold text-saree-maroon focus:outline-none focus:ring-1 focus:ring-amber-500 transition shadow-inner font-mono no-spinners"
                  required
                />
              </div>

              {/* Add to Bill Button */}
              <button
                type="submit"
                disabled={
                  !selectedSareeType ||
                  (selectedSareeType === 'Other' && !customSareeType.trim()) ||
                  !manualAmount ||
                  parseFloat(manualAmount) <= 0
                }
                className="bg-amber-600 hover:bg-amber-700 disabled:opacity-40 disabled:hover:bg-amber-600 text-white px-3 py-1.5 font-bold text-xs uppercase tracking-wider rounded-lg shadow-xs transition flex items-center gap-1 flex-shrink-0 active:scale-95 cursor-pointer"
                title="Add quick sale item to current bill"
              >
                <Plus size={13} /> ADD TO BILL
              </button>
            </form>
          </div>

          {/* CATALOG SEARCH */}
          <div className="bg-white border border-gray-200 p-2 rounded-xl shadow-xs relative flex-shrink-0">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by saree name, SKU, color, fabric..."
                className="w-full bg-[#FFFDF9] border border-gray-200 focus:border-saree-gold rounded-lg pl-7 pr-3 py-1 text-xs focus:outline-none transition"
                value={manualSearch}
                onChange={(e) => setManualSearch(e.target.value)}
              />
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              {isSearchingProducts && (
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                  <Loader size="small" />
                </div>
              )}
            </div>

            {/* SEARCH RESULTS DROPDOWN OVERLAY */}
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 border border-gray-200 rounded-lg overflow-hidden divide-y divide-gray-100 max-h-52 overflow-y-auto bg-white shadow-xl z-30">
                {searchResults.map((prod) => {
                  const opts = getAllProductColorOptions(prod);
                  const hasMultipleColors = opts.length > 1;
                  return (
                    <div key={prod._id} className="p-2 hover:bg-gray-50 flex items-center justify-between gap-2 transition">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={getImageUrl(prod.coverImage || prod.images?.[0] || prod.variants?.[0]?.coverImage)}
                          alt={prod.name}
                          className="w-7 h-9 object-cover rounded bg-gray-100 flex-shrink-0"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_SAREE_FALLBACK;
                          }}
                        />
                        <div className="min-w-0">
                          <h4 className="font-bold text-xs text-gray-900 truncate">{prod.name}</h4>
                          <p className="text-[10px] text-gray-500 font-mono">SKU: {prod.sku} &bull; <span className="font-bold text-saree-maroon font-sans">₹{prod.sellingPrice}</span></p>
                        </div>
                      </div>

                      {hasMultipleColors ? (
                        <button
                          type="button"
                          onClick={() => {
                            setColorSelectorData({ product: prod, variants: opts });
                            setSearchResults([]);
                            setManualSearch('');
                          }}
                          className="text-[10px] font-bold text-saree-maroon hover:text-white hover:bg-saree-maroon border border-saree-maroon px-2 py-0.5 rounded transition flex-shrink-0"
                        >
                          Colors ({opts.length})
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(prod, null);
                            setSearchResults([]);
                            setManualSearch('');
                          }}
                          className="text-[10px] font-bold bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-2.5 py-0.5 rounded transition flex items-center gap-1 flex-shrink-0"
                        >
                          <Plus size={10} /> Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* BILL ITEMS (MAIN CONTENT AREA) */}
          <div className="flex flex-col bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden min-h-[280px]">
            <div className="bg-gray-50 border-b border-gray-200 px-3 py-1.5 flex justify-between items-center flex-shrink-0">
              <h2 className="font-bold text-xs uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                <Receipt size={13} className="text-saree-maroon" />
                <span>Bill Items ({cart.length})</span>
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => startNewBill(true)}
                  className="text-[10px] font-bold text-gray-500 hover:text-red-600 transition"
                >
                  Clear List
                </button>
              )}
            </div>

            {/* Bill Items Table */}
            <div className="overflow-y-auto divide-y divide-gray-100 min-h-[200px] max-h-[500px]">
              {cart.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center p-6 text-center text-gray-400 space-y-1.5">
                  <div className="w-9 h-9 rounded-full bg-gray-50 flex items-center justify-center mx-auto text-gray-400 border border-gray-200">
                    <ScanLine size={18} />
                  </div>
                  <p className="text-xs font-semibold text-gray-600">No items in current bill</p>
                  <p className="text-[10px] text-gray-400">Scan product barcode or search catalog above to add sarees.</p>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div key={item.id || `${item.product}_${item.variantId || 'base'}`} className="p-2 sm:p-2.5 flex items-center justify-between gap-2.5 transition hover:bg-gray-50/50">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {item.isManualSale ? (
                        <div className="w-9 h-11 rounded bg-saree-cream/60 border border-gray-200 flex items-center justify-center text-saree-maroon flex-shrink-0">
                          <Tag size={16} />
                        </div>
                      ) : (
                        <img
                          src={getImageUrl(item.coverImage)}
                          alt={item.name}
                          className="w-9 h-11 object-cover rounded bg-gray-50 flex-shrink-0 border border-gray-200"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_SAREE_FALLBACK;
                          }}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-xs text-gray-900 truncate">
                            {item.name ? item.name.replace(/\s*\(Manual Sale\)/gi, '').trim() : (item.sareeType || 'Item')}
                          </h4>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {item.colorName && (
                            <span className="text-[9px] font-bold text-saree-maroon bg-saree-maroon/10 px-1 py-0.2 rounded">
                              {item.colorName}
                            </span>
                          )}
                          {!item.isManualSale && item.sku && item.sku !== 'MANUAL-SALE' && item.sku !== 'GS-SAREE' && (
                            <span className="text-[10px] text-gray-500 font-mono">
                              SKU: {item.sku}
                            </span>
                          )}
                          <span className="text-[10px] text-gray-500 font-mono">₹{item.price.toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quantity Selector & Item Total */}
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white shadow-xs">
                        <button
                          type="button"
                          onClick={() => updateQty(idx, -1)}
                          className="bg-gray-50 hover:bg-gray-200 text-gray-700 px-1.5 py-1 transition active:scale-95"
                          title="Decrease quantity"
                        >
                          <Minus size={11} />
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-gray-900 select-none">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(idx, 1)}
                          className="bg-gray-50 hover:bg-gray-200 text-gray-700 px-1.5 py-1 transition active:scale-95"
                          title="Increase quantity"
                        >
                          <Plus size={11} />
                        </button>
                      </div>

                      <div className="text-right min-w-[65px]">
                        <p className="text-xs font-bold text-saree-maroon font-sans">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeCartItem(idx)}
                          className="text-[10px] text-red-500 hover:text-red-700 hover:underline font-semibold mt-0.5 inline-block"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: CUSTOMER, DISCOUNT, PAYMENT & BILL SUMMARY (5 Cols on Desktop) */}
        <div className="lg:col-span-5 xl:col-span-5 flex flex-col space-y-2.5">
          
          {/* 1. CUSTOMER DETAILS (ALWAYS VISIBLE DIRECTLY) */}
          <div className="bg-white border border-gray-200 rounded-xl p-2.5 shadow-xs space-y-1.5 flex-shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1">
                <User size={13} className="text-saree-maroon" /> CUSTOMER DETAILS
              </span>
              {selectedCustomerId && (
                <span className="text-[9px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                  ✓ Profile Linked
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <div>
                <label className="block text-[9px] font-bold text-gray-500 uppercase">Customer Name</label>
                <input
                  type="text"
                  placeholder="Walk-in Customer / Name"
                  className="w-full bg-[#FFFDF9] border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:border-saree-gold"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.code === 'NumpadEnter') {
                      e.preventDefault();
                      customerPhoneInputRef.current?.focus();
                    }
                  }}
                />
              </div>

              {/* Phone with autocomplete lookup */}
              <div className="relative" ref={customerDropdownRef}>
                <label className="block text-[9px] font-bold text-gray-500 uppercase">Phone Number</label>
                <div className="relative">
                  <input
                    ref={customerPhoneInputRef}
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter mobile number"
                    className="w-full bg-[#FFFDF9] border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:border-saree-gold font-mono"
                    value={customerPhone}
                    onFocus={() => {
                      if (customerPhone.trim().length >= 1) setShowCustomerDropdown(true);
                    }}
                    onChange={handlePhoneChange}
                    onKeyDown={(e) => handleNumericKeyDown(e, false)}
                  />
                  {isSearchingCustomer && (
                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
                      <Loader size="small" />
                    </div>
                  )}
                </div>

                {/* Suggestions dropdown */}
                {showCustomerDropdown && customerPhone.trim().length >= 1 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-40 overflow-hidden divide-y divide-gray-100 max-h-40 overflow-y-auto">
                    {isSearchingCustomer ? (
                      <div className="p-2 text-center text-xs text-gray-400">Searching directory...</div>
                    ) : customerSuggestions.length > 0 ? (
                      customerSuggestions.map((cust) => (
                        <button
                          key={cust._id || cust.phone}
                          type="button"
                          onClick={() => handleSelectCustomer(cust)}
                          className="w-full text-left p-1.5 hover:bg-gray-50 flex items-center justify-between gap-1 text-xs"
                        >
                          <div>
                            <p className="font-bold text-gray-800 leading-tight">{cust.name}</p>
                            <p className="text-[9px] text-gray-500 font-mono">{cust.phone}</p>
                          </div>
                          {cust.totalSpent > 0 && (
                            <span className="text-[9px] font-bold text-saree-maroon">
                              ₹{cust.totalSpent.toLocaleString('en-IN')}
                            </span>
                          )}
                        </button>
                      ))
                    ) : (
                      <div className="p-2 text-center text-[10px] text-gray-400">New Customer Profile</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2. DISCOUNT SECTION (COMPACT 3-OPTION SELECTOR) */}
          <div className="bg-white border border-gray-200 rounded-xl p-2.5 shadow-xs space-y-1.5 flex-shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1">
                <Tag size={12} className="text-gray-500" /> DISCOUNT
              </span>
              <div className="flex items-center bg-gray-100 p-0.5 rounded border border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setDiscountMode('none');
                    setDiscount(0);
                    setDiscountPercentage('');
                  }}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded transition ${
                    discountMode === 'none' ? 'bg-white text-gray-800 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  NONE
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountMode('flat')}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded transition ${
                    discountMode === 'flat' ? 'bg-white text-saree-maroon shadow-xs' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  FLAT (₹)
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountMode('pct')}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded transition ${
                    discountMode === 'pct' ? 'bg-white text-saree-maroon shadow-xs' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  PERCENTAGE (%)
                </button>
              </div>
            </div>

            {discountMode === 'flat' && (
              <div className="relative pt-0.5">
                <input
                  ref={discountInputRef}
                  type="number"
                  min={0}
                  max={subTotal}
                  step="any"
                  placeholder="Enter discount amount in ₹..."
                  className="w-full bg-[#FFFDF9] border border-gray-200 rounded pl-6 pr-2 py-1 text-xs font-bold text-saree-pink focus:outline-none focus:border-saree-gold no-spinners"
                  value={discount || ''}
                  onChange={(e) => handleFlatDiscountChange(e.target.value)}
                  onKeyDown={(e) => handleNumericKeyDown(e, true)}
                />
                <IndianRupee size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-saree-pink mt-0.2" />
              </div>
            )}

            {discountMode === 'pct' && (
              <div className="relative pt-0.5">
                <input
                  ref={discountInputRef}
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  placeholder="Enter discount percentage..."
                  className="w-full bg-[#FFFDF9] border border-gray-200 rounded pl-6 pr-2 py-1 text-xs font-bold text-saree-pink focus:outline-none focus:border-saree-gold no-spinners"
                  value={discountPercentage}
                  onChange={(e) => handlePercentageDiscountChange(e.target.value)}
                  onKeyDown={(e) => handleNumericKeyDown(e, true)}
                />
                <Percent size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-saree-pink mt-0.2" />
              </div>
            )}
          </div>

          {/* 3. PAYMENT METHOD */}
          <div className="bg-white border border-gray-200 rounded-xl p-2.5 shadow-xs space-y-1.5 flex-shrink-0">
            <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider block">
              PAYMENT METHOD
            </span>
            
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { mode: 'Cash', icon: Banknote },
                { mode: 'UPI', icon: QrCode },
                { mode: 'Card', icon: CreditCard },
                { mode: 'Other', icon: Coins }
              ].map(({ mode, icon: IconComponent }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMethod(mode)}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-lg text-[11px] font-bold transition border ${
                    paymentMethod === mode
                      ? 'bg-saree-maroon text-white border-saree-maroon shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <IconComponent size={14} className="mb-0.5" />
                  <span>{mode}</span>
                </button>
              ))}
            </div>

            {/* Cash Tendering Assistance */}
            {paymentMethod === 'Cash' && (
              <div className="pt-1.5 border-t border-gray-100 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-600 text-[11px]">Amount Received:</span>
                  <div className="w-28">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      placeholder="₹0"
                      className="w-full bg-[#FFFDF9] border border-gray-300 rounded px-2 py-0.5 text-xs font-mono font-bold text-gray-900 focus:outline-none focus:border-saree-gold text-right no-spinners"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      onKeyDown={(e) => handleNumericKeyDown(e, true)}
                    />
                  </div>
                </div>

                {/* Quick denomination chips */}
                <div className="flex flex-wrap gap-1 justify-end">
                  <button
                    type="button"
                    onClick={() => setCashReceived(grandTotal.toString())}
                    className="text-[9px] bg-gray-100 hover:bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded font-mono font-semibold"
                  >
                    Exact
                  </button>
                  {[500, 1000, 2000, 5000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashReceived(amt.toString())}
                      className="text-[9px] bg-gray-100 hover:bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded font-mono font-semibold"
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>

                {parseFloat(cashReceived) > 0 && (
                  <div className="flex items-center justify-between p-1.5 rounded bg-emerald-50 border border-emerald-200 text-[11px]">
                    <span className="font-bold text-emerald-800">Change to Return:</span>
                    <span className="font-bold font-mono text-emerald-800 text-xs">
                      ₹{cashChange.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4. BILL SUMMARY & PRIMARY ACTIONS */}
          <div className="bg-[#FFFDF9] border-2 border-saree-goldLight/70 rounded-xl p-3 shadow-xs space-y-2 flex-shrink-0">
            <div className="space-y-1 text-xs font-medium text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-bold text-gray-900 font-mono">₹{subTotal.toLocaleString('en-IN')}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-saree-pink">
                  <span>Discount:</span>
                  <span className="font-bold font-mono">
                    -₹{discount.toLocaleString('en-IN')} {parseFloat(discountPercentage) > 0 && `(${discountPercentage}%)`}
                  </span>
                </div>
              )}

              {/* MOST PROMINENT CUSTOMER PAYABLE (GST INCLUSIVE) */}
              <div className="border-t border-dashed border-gray-300 pt-1.5 flex items-baseline justify-between">
                <div>
                  <span className="text-[11px] font-black text-gray-900 uppercase tracking-wider block">CUSTOMER PAYS</span>
                  <span className="text-[9px] text-gray-400 font-normal">All taxes included</span>
                </div>
                <span className="text-2xl sm:text-3xl font-black text-saree-maroon font-serif leading-none">
                  ₹{grandTotal.toLocaleString('en-IN')}
                </span>
              </div>

              {/* Informational GST calculation for business records */}
              {taxConfig?.gstEnabled && grandTotal > 0 && taxBreakdown && (
                <div className="bg-white border border-gray-200 rounded p-1 text-[9px] text-gray-500 flex justify-between mt-1">
                  <span>GST Included: ₹{taxBreakdown.totalGst.toFixed(2)}</span>
                  <span>Taxable: ₹{taxBreakdown.taxableAmount.toFixed(2)}</span>
                </div>
              )}
            </div>

            {/* GENERATE BILL & PRINT BUTTON */}
            <button
              type="button"
              onClick={handleGenerateBill}
              disabled={submitLoading || cart.length === 0}
              className="w-full bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm hover:shadow transition disabled:opacity-40 flex items-center justify-center gap-1.5 active:scale-[0.99]"
            >
              {submitLoading ? (
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>GENERATE BILL & PRINT</span>
                </>
              )}
            </button>

            {/* Secondary Actions */}
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={holdCurrentBill}
                disabled={cart.length === 0}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider transition disabled:opacity-40 flex items-center justify-center gap-1"
              >
                <FolderOpen size={11} /> Hold Bill
              </button>
              <button
                type="button"
                onClick={() => startNewBill(true)}
                className="w-full border border-gray-200 hover:bg-red-50 text-red-500 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider transition flex items-center justify-center gap-1"
              >
                <Trash2 size={11} /> Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: VARIANT SELECTOR */}
      {colorSelectorData && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-4 shadow-2xl space-y-3 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center border-b pb-2">
              <div>
                <h3 className="font-playfair text-base font-bold text-saree-maroon">Select Saree Color</h3>
                <p className="text-[11px] text-gray-500 font-medium">{colorSelectorData.product.name}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setColorSelectorData(null);
                  if (scanInputRef.current) scanInputRef.current.focus();
                }}
                className="p-1 hover:bg-gray-100 rounded text-gray-500"
              >
                <X size={18} />
              </button>
            </div>

            <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
              {colorSelectorData.variants.map((v) => (
                <div key={v._id || v.colorName} className="py-2 flex items-center justify-between gap-2.5 hover:bg-gray-50/50 p-1.5 rounded transition">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={getImageUrl(v.coverImage || colorSelectorData.product.coverImage)}
                      alt={v.colorName}
                      className="w-8 h-11 object-cover rounded bg-gray-100 flex-shrink-0"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_SAREE_FALLBACK;
                      }}
                    />
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full border border-gray-300 block flex-shrink-0 shadow-xs"
                        style={{ backgroundColor: v.colorCode }}
                      />
                      <div>
                        <p className="text-xs font-bold text-gray-900">{v.colorName}</p>
                        <p className="text-[9px] text-gray-400 font-mono">SKU: {v.sku}</p>
                        <span className={`text-[8px] font-bold px-1 py-0.1 rounded ${v.stockQuantity > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                          {v.stockQuantity > 0 ? `${v.stockQuantity} In Stock` : 'Out of Stock'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addToCart(colorSelectorData.product, v);
                      setColorSelectorData(null);
                    }}
                    disabled={v.stockQuantity < 1}
                    className="text-[10px] font-bold bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-2.5 py-1 rounded-lg disabled:opacity-40 transition shadow-xs"
                  >
                    Select
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BILL GENERATED & RECEIPT PRINT */}
      {generatedBill && (
        <ReceiptPrint
          sale={generatedBill}
          autoPrint={true}
          onClose={() => {
            setGeneratedBill(null);
            startNewBill(true);
          }}
          customTitle="Bill Generated Successfully!"
        />
      )}
    </div>
  );
};

export default OfflineBilling;
