import React, { useEffect, useState, useRef } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { getImageUrl } from '../../utils/imageHelper';
import { formatDate, formatTime, formatDateForFilename } from '../../utils/dateHelper';
import ReceiptPrint from '../../components/pos/ReceiptPrint';
import {
  Search,
  Calendar,
  Filter,
  RefreshCcw,
  Receipt,
  Trash2,
  Printer,
  ChevronDown,
  X,
  History,
  Download,
  ArrowLeftRight,
  RotateCcw,
  CheckCircle2,
  Package,
  AlertCircle,
  Tag
} from 'lucide-react';

// POS Item Dropdown Options matching Offline POS Billing
const POS_ITEM_OPTIONS = [
  'Saree',
  'Banarasi Saree',
  'Chiffon Saree',
  'Cotton Saree',
  'Designer Saree',
  'Georgette Saree',
  'Kanjivaram Saree',
  'Linen Saree',
  'Mysore Silk Saree',
  'Organza Saree',
  'Paithani Saree',
  'Printed Saree',
  'Silk Saree',
  'Bridal Saree',
  'Embroidered Saree',
  'Petticoat',
  'Blouse',
  'Blouse Piece',
  'Other'
];

/**
 * Ensures clean numeric keystroke handling matching POS billing amount field
 */
const handleNumericKeyDown = (e, allowDecimal = true) => {
  const controlKeys = [
    'Backspace', 'Tab', 'Enter', 'Escape', 'Delete',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'
  ];
  if (controlKeys.includes(e.key) || e.code === 'NumpadEnter') return;
  if (e.ctrlKey || e.metaKey) return;
  const isDigit = (e.key >= '0' && e.key <= '9') ||
    (e.code && e.code.startsWith('Digit') && e.code.length === 6) ||
    (e.code && e.code.startsWith('Numpad') && e.code.length === 7);
  if (isDigit) return;
  if (allowDecimal && (e.key === '.' || e.key === 'Decimal' || e.code === 'NumpadDecimal')) {
    if (!e.target.value.includes('.')) return;
  }
  e.preventDefault();
};

// Helper for channel-aware customer info resolution
const getCustomerDisplay = (sale) => {
  if (!sale) return { name: 'Walk-in Customer', contact: '', isGuest: false };

  const isOnline = sale.source === 'online' || (!sale.source && !sale.cashier && !sale.orderNumber?.startsWith('GS-OFF-') && !sale.orderNumber?.startsWith('GS-POS-') && !sale.orderNumber?.match(/^\d{6}-\d{5}$/));

  if (isOnline) {
    const name = sale.user?.name || (sale.customerName && sale.customerName !== 'Walk-in Customer' ? sale.customerName : null);
    const email = sale.user?.email || sale.customerEmail || '';
    const phone = sale.user?.phone || sale.customerPhone || '';

    if (name) {
      return {
        name,
        contact: email || phone || '',
        isGuest: false
      };
    }
    return {
      name: 'Guest Customer',
      contact: email || phone || '',
      isGuest: true
    };
  } else {
    const name = sale.customerName && sale.customerName !== 'Walk-in Customer'
      ? sale.customerName
      : (sale.user?.name || 'Walk-in Customer');
    const phone = sale.customerPhone || sale.user?.phone || '';

    return {
      name,
      contact: phone,
      isGuest: false
    };
  }
};

const SalesHistory = () => {
  const toast = useToast();

  // Main navigation tab: 'sales' | 'returns'
  const [activeMainTab, setActiveMainTab] = useState('sales');

  // Sales list & pagination
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Filters - Default to 'offline' (Walk-in Sales)
  const [source, setSource] = useState('offline');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dateRangePreset, setDateRangePreset] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [count, setCount] = useState(0);

  // Returns & Exchanges list & pagination
  const [returnLogs, setReturnLogs] = useState([]);
  const [returnsLoading, setReturnsLoading] = useState(false);
  const [returnTypeFilter, setReturnTypeFilter] = useState('all'); // 'all' | 'RETURN' | 'EXCHANGE'
  const [returnSearch, setReturnSearch] = useState('');
  const [returnPage, setReturnPage] = useState(1);
  const [returnTotalPages, setReturnTotalPages] = useState(1);
  const [returnTotalCount, setReturnTotalCount] = useState(0);

  // Return / Exchange Modals state
  const [returnOrderModal, setReturnOrderModal] = useState(null); // Selected order for item list modal
  const [returnOrder, setReturnOrder] = useState(null); // Selected order for return processing
  const [returnItem, setReturnItem] = useState(null); // Selected item for return processing
  const [returnType, setReturnType] = useState('RETURN'); // 'RETURN' | 'EXCHANGE'
  const [returnQty, setReturnQty] = useState(1);
  const [returnReason, setReturnReason] = useState('Customer Return');
  const [returnNotes, setReturnNotes] = useState('');
  const [refundMethod, setRefundMethod] = useState('Cash');
  const [exchangePaymentMethod, setExchangePaymentMethod] = useState('Cash');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  // Exchange replacement item & amount states matching POS billing
  const [replSareeType, setReplSareeType] = useState('Saree');
  const [replCustomType, setReplCustomType] = useState('');
  const [replAmount, setReplAmount] = useState('');
  const replCustomInputRef = useRef(null);
  const replAmountInputRef = useRef(null);
  const [autoPrintExchange, setAutoPrintExchange] = useState(false);

  // Delete Sale states
  const [activeDeleteSaleId, setActiveDeleteSaleId] = useState(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  // Print Invoice / Return Receipt states
  const [printBill, setPrintBill] = useState(null);
  const [printReturnReceipt, setPrintReturnReceipt] = useState(null);

  // Local date helper
  const formatDateLocal = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const fetchSales = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (source) params.append('source', source);
      if (paymentMethod) params.append('paymentMethod', paymentMethod);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (search) params.append('search', search);
      params.append('page', page.toString());
      params.append('limit', '20');

      const res = await api.get(`/pos/sales?${params.toString()}`);
      if (res.data.success) {
        setSales(res.data.sales);
        setTotalPages(res.data.pages);
        setCount(res.data.count);
      }
    } catch (err) {
      toast.showToast('Failed to load sales history', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchReturns = async () => {
    setReturnsLoading(true);
    try {
      const params = new URLSearchParams();
      if (returnTypeFilter && returnTypeFilter !== 'all') params.append('type', returnTypeFilter);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (returnSearch) params.append('search', returnSearch);
      params.append('page', returnPage.toString());
      params.append('limit', '20');

      const res = await api.get(`/pos/returns?${params.toString()}`);
      if (res.data.success) {
        setReturnLogs(res.data.returns || []);
        setReturnTotalPages(res.data.pages || 1);
        setReturnTotalCount(res.data.count || 0);
      }
    } catch (err) {
      toast.showToast('Failed to load returns & exchanges history', 'error');
    } finally {
      setReturnsLoading(false);
    }
  };

  useEffect(() => {
    if (activeMainTab === 'sales') {
      fetchSales();
    } else {
      fetchReturns();
    }
  }, [activeMainTab, source, paymentMethod, startDate, endDate, page, returnTypeFilter, returnPage]);

  // Search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (activeMainTab === 'sales') {
      setPage(1);
      fetchSales();
    } else {
      setReturnPage(1);
      fetchReturns();
    }
  };

  // Preset Date range selection
  const handlePresetChange = (preset) => {
    setDateRangePreset(preset);
    const today = new Date();
    let start = '';
    let end = formatDateLocal(today);

    if (preset === 'today') {
      start = formatDateLocal(today);
    } else if (preset === 'yesterday') {
      const yes = new Date();
      yes.setDate(today.getDate() - 1);
      start = formatDateLocal(yes);
      end = formatDateLocal(yes);
    } else if (preset === 'week') {
      const week = new Date();
      week.setDate(today.getDate() - 7);
      start = formatDateLocal(week);
    } else if (preset === 'month') {
      const month = new Date();
      month.setDate(today.getDate() - 30);
      start = formatDateLocal(month);
    } else {
      start = '';
      end = '';
    }

    setStartDate(start);
    setEndDate(end);
    setPage(1);
    setReturnPage(1);
  };

  // Open Return item dialog from order item list modal
  const handleOpenReturnItem = (order, item) => {
    setReturnOrder(order);
    setReturnItem(item);
    setReturnType('RETURN');
    setReturnQty(1);
    setReturnReason('Customer Return');
    setReturnNotes('');
    setRefundMethod(order.paymentMethod || 'Cash');
    setExchangePaymentMethod('Cash');
    setReplSareeType('Saree');
    setReplCustomType('');
    setReplAmount('');
  };

  // Submit Return or Exchange
  const handleSubmitReturnOrExchange = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!returnOrder || !returnItem || submittingReturn) return;

    let finalReplName = '';
    let finalReplPrice = 0;
    const numReturnQty = Number(returnQty) || 1;

    if (returnType === 'EXCHANGE') {
      const isOther = replSareeType === 'Other';
      const cleanCustom = replCustomType.trim();
      if (isOther && !cleanCustom) {
        toast.showToast('Please enter the custom replacement product name.', 'warning');
        if (replCustomInputRef.current) replCustomInputRef.current.focus();
        return;
      }
      finalReplName = (isOther ? cleanCustom : replSareeType).trim();
      if (!finalReplName) {
        toast.showToast('Please select a replacement item.', 'warning');
        return;
      }

      const parsedAmount = parseFloat(replAmount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        toast.showToast('Please enter a valid replacement amount greater than ₹0.', 'warning');
        if (replAmountInputRef.current) replAmountInputRef.current.focus();
        return;
      }
      finalReplPrice = parsedAmount;
    }

    setSubmittingReturn(true);
    try {
      const returnVal = (returnItem.price || 0) * numReturnQty;
      const replTotalVal = finalReplPrice * numReturnQty;
      const priceDiff = replTotalVal - returnVal;

      const payload = {
        billNumber: returnOrder.orderNumber,
        itemId: returnItem._id,
        returnQty: numReturnQty,
        transactionType: returnType,
        reason: returnReason || 'Customer Return',
        notes: '',
        refundMethod: priceDiff < 0 ? refundMethod : (returnType === 'RETURN' ? refundMethod : 'None'),
        paymentMethod: priceDiff > 0 ? exchangePaymentMethod : 'None',
        replacementProduct: returnType === 'EXCHANGE' ? {
          name: finalReplName,
          price: finalReplPrice,
          quantity: numReturnQty,
          sku: 'GS-SAREE',
          sareeType: finalReplName
        } : undefined
      };

      const res = await api.post('/pos/return', payload);
      if (res.data.success) {
        const trans = res.data.returnTransaction;
        toast.showToast(
          returnType === 'EXCHANGE'
            ? `Exchange (${trans.returnId}) completed successfully!`
            : `Return (${trans.returnId}) processed and refund recorded!`,
          'success'
        );

        // Automatically open receipt printing dialog
        if (trans) {
          setAutoPrintExchange(true);
          setPrintReturnReceipt(trans);
        }

        setReturnOrder(null);
        setReturnItem(null);
        setReturnOrderModal(null);
        fetchSales();
        if (activeMainTab === 'returns') {
          fetchReturns();
        }
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || err.message || 'Failed to process return/exchange', 'error');
    } finally {
      setSubmittingReturn(false);
    }
  };

  // Delete sale by ID (Admin only)
  const handleDeleteSale = async () => {
    if (!activeDeleteSaleId) return;
    setSubmittingDelete(true);
    try {
      const res = await api.delete(`/pos/sales/${activeDeleteSaleId}`);
      if (res.data.success) {
        toast.showToast('Sale record deleted successfully', 'success');
        setActiveDeleteSaleId(null);
        fetchSales();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to delete sale record', 'error');
    } finally {
      setSubmittingDelete(false);
    }
  };

  // Export Sales Report to CSV
  const handleExportCSV = async () => {
    try {
      toast.showToast('Generating Sales Report...', 'info');
      const params = new URLSearchParams();
      if (source) params.append('source', source);
      if (paymentMethod) params.append('paymentMethod', paymentMethod);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      params.append('limit', '500');

      const res = await api.get(`/pos/sales?${params.toString()}`);
      if (res.data.success) {
        const allSales = res.data.sales;
        if (allSales.length === 0) {
          toast.showToast('No sales data to export', 'warning');
          return;
        }

        const headers = [
          'Date',
          'Bill Number',
          'Channel',
          'Customer Name',
          'Customer Contact',
          'Payment Method',
          'Subtotal',
          'Discount',
          'Returned Amount',
          'Grand Total',
          'Order Status',
          'Cashier'
        ];

        const rows = allSales.map(sale => {
          const cust = getCustomerDisplay(sale);
          return [
            formatDate(sale.createdAt),
            sale.orderNumber,
            sale.source === 'offline' ? 'POS Counter' : 'Online Store',
            cust.name,
            cust.contact || 'N/A',
            sale.paymentMethod,
            sale.subTotal,
            sale.couponDiscount || 0,
            sale.returnedAmount || 0,
            sale.totalAmount,
            sale.orderStatus,
            sale.cashier?.name || 'System'
          ];
        });

        const csvContent = [
          headers.join(','),
          ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `Sales_Report_${formatDateForFilename()}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.showToast('Sales report CSV downloaded!', 'success');
      }
    } catch (err) {
      toast.showToast('Failed to download report', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-5 print:hidden">
        <div>
          <h1 className="font-playfair text-2xl font-bold text-saree-maroon flex items-center gap-2">
            <History className="text-saree-gold" size={24} />
            Sales & Billing History
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Review unified store online orders, counter sales, returns, and saree exchanges.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 border border-saree-gold text-saree-maroon hover:bg-saree-cream/40 px-3.5 py-2 rounded-lg text-xs font-bold uppercase transition shadow-xs"
          >
            <Download size={14} className="text-saree-gold" />
            Export Excel Report
          </button>
        </div>
      </div>

      {/* TOP LEVEL NAVIGATION TABS */}
      <div className="flex border-b border-gray-200 gap-2 print:hidden overflow-x-auto">
        <button
          type="button"
          onClick={() => { setActiveMainTab('sales'); setSource('offline'); setPage(1); }}
          className={`px-5 py-2.5 font-bold text-xs uppercase tracking-wider rounded-t-lg transition border-t-2 border-x-2 flex items-center gap-1.5 ${
            activeMainTab === 'sales'
              ? 'bg-white border-emerald-500 text-emerald-700 shadow-xs'
              : 'bg-gray-100 border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-200/60'
          }`}
        >
          <Receipt size={14} />
          Walk-in Sales (POS Counter)
        </button>

        <button
          type="button"
          onClick={() => { setActiveMainTab('returns'); setReturnPage(1); }}
          className={`px-5 py-2.5 font-bold text-xs uppercase tracking-wider rounded-t-lg transition border-t-2 border-x-2 flex items-center gap-1.5 ${
            activeMainTab === 'returns'
              ? 'bg-white border-purple-500 text-purple-700 shadow-xs'
              : 'bg-gray-100 border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-200/60'
          }`}
        >
          <ArrowLeftRight size={14} className="text-purple-600" />
          Returns & Exchanges History
        </button>
      </div>

      {/* FILTERS PANEL */}
      <div className="bg-white border border-gray-100 p-6 rounded-lg shadow-sm space-y-4 print:hidden">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-4">
          
          {/* Quick Search */}
          <div className="relative">
            <input
              type="text"
              placeholder={activeMainTab === 'sales' ? "Search Bill No, customer name..." : "Search Return ID, Bill No, SKU..."}
              className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-saree-gold"
              value={activeMainTab === 'sales' ? search : returnSearch}
              onChange={(e) => activeMainTab === 'sales' ? setSearch(e.target.value) : setReturnSearch(e.target.value)}
            />
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>

          {activeMainTab === 'sales' ? (
            <>
              {/* Source Filter Dropdown - Walk-in Store (POS) */}
              <select
                className="bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs focus:outline-none focus:border-saree-gold cursor-default"
                value="offline"
                disabled
              >
                <option value="offline">Walk-in Store (POS)</option>
              </select>

              {/* Payment Method Filter */}
              <select
                className="bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs focus:outline-none focus:border-saree-gold"
                value={paymentMethod}
                onChange={(e) => { setPaymentMethod(e.target.value); setPage(1); }}
              >
                <option value="">All Payment Methods</option>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="COD">COD</option>
                <option value="Razorpay">Razorpay</option>
              </select>
            </>
          ) : (
            <>
              {/* Return Type Filter */}
              <select
                className="bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs focus:outline-none focus:border-saree-gold"
                value={returnTypeFilter}
                onChange={(e) => { setReturnTypeFilter(e.target.value); setReturnPage(1); }}
              >
                <option value="all">All (Returns & Exchanges)</option>
                <option value="RETURN">Returns (Refunds Only)</option>
                <option value="EXCHANGE">Exchanges (Swaps Only)</option>
              </select>
            </>
          )}

          {/* Date range presets */}
          <select
            className="bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs focus:outline-none focus:border-saree-gold"
            value={dateRangePreset}
            onChange={(e) => handlePresetChange(e.target.value)}
          >
            <option value="">Select Date Preset</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="week">Past Week</option>
            <option value="month">Past 30 Days</option>
          </select>

          {/* Start Date */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-gray-400">From</span>
            <input
              type="date"
              className="flex-grow bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs focus:outline-none"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1); setReturnPage(1); }}
            />
          </div>

          {/* End Date */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-gray-400">To</span>
            <input
              type="date"
              className="flex-grow bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs focus:outline-none"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(1); setReturnPage(1); }}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 sm:col-span-2">
            <button
              type="submit"
              className="bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-4 py-2 text-xs font-bold uppercase rounded-lg shadow-sm transition"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeMainTab === 'sales') {
                  setSource('offline');
                  setPaymentMethod('');
                  setSearch('');
                } else {
                  setReturnTypeFilter('all');
                  setReturnSearch('');
                }
                setStartDate('');
                setEndDate('');
                setDateRangePreset('');
                setPage(1);
                setReturnPage(1);
              }}
              className="border border-gray-200 text-gray-600 hover:bg-gray-50 px-4 py-2 text-xs font-bold uppercase rounded-lg transition"
            >
              Reset Filters
            </button>
          </div>
        </form>
      </div>

      {/* VIEW 1: SALES TRANSACTIONS TABLE */}
      {activeMainTab === 'sales' && (
        <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden print:border-none print:shadow-none">
          {loading ? (
            <div className="py-20 flex justify-center">
              <Loader size="large" color="gold" />
            </div>
          ) : sales.length === 0 ? (
            <div className="text-center py-20">
              <Receipt size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="font-playfair text-base text-gray-700 font-bold">No sales records found</p>
              <p className="text-xs text-gray-400 mt-1">Try adjusting your filters or date range</p>
            </div>
          ) : (
            <div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse table-fixed min-w-[960px]">
                  <thead className="sticky top-0 z-10 bg-[#FFFDF9] border-b border-gray-200 shadow-2xs">
                    <tr className="text-saree-maroon uppercase font-bold tracking-wider text-[11px]">
                      <th className="px-3 py-3 w-[28%]">Product Details</th>
                      <th className="px-3 py-3 w-[10%]">Date / Time</th>
                      <th className="px-3 py-3 w-[11%]">Bill/Order No</th>
                      <th className="px-2.5 py-3 w-[8%] text-center">Channel</th>
                      <th className="px-3 py-3 w-[12%]">Customer Info</th>
                      <th className="px-2.5 py-3 w-[8%] text-right">Subtotal / Disc</th>
                      <th className="px-2.5 py-3 w-[8%] text-right">Grand Total</th>
                      <th className="px-2.5 py-3 w-[7%] text-center">Payment</th>
                      <th className="px-2 py-3 w-[8%] text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700 bg-white">
                    {sales.map((sale) => {
                      const itemCount = sale.items?.length || 0;
                      return (
                        <tr key={sale._id || sale.orderNumber} className="group hover:bg-gray-50/60 transition">
                          
                          {/* 1. PRODUCT DETAILS COLUMN */}
                          <td className="px-3 py-3.5 align-top">
                            {!sale.items || sale.items.length === 0 ? (
                              <span className="text-gray-400 italic text-[10px]">No product items</span>
                            ) : sale.items.length === 1 ? (
                              // Single item layout
                              (() => {
                                const item = sale.items[0];
                                const coverImg = item.coverImage || item.product?.coverImage;
                                const prodSlug = item.product?.slug || item.product?._id;

                                return (
                                  <div className="flex items-start gap-2.5">
                                    <img
                                      src={getImageUrl(coverImg)}
                                      alt={item.name}
                                      className="w-9 h-12 object-cover rounded border border-gray-100 bg-gray-50 flex-shrink-0 shadow-2xs"
                                      onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=150&auto=format&fit=crop&q=60';
                                      }}
                                    />
                                    <div className="min-w-0 flex-1">
                                      {prodSlug ? (
                                        <a
                                          href={`/product/${prodSlug}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="font-bold text-gray-900 text-[11px] hover:text-saree-maroon transition line-clamp-2 leading-tight"
                                          title={item.name}
                                        >
                                          {item.name}
                                        </a>
                                      ) : (
                                        <p className="font-bold text-gray-900 text-[11px] line-clamp-2 leading-tight" title={item.name}>
                                          {item.name}
                                        </p>
                                      )}
                                      <p className="text-[10px] text-gray-400 font-mono truncate leading-tight mt-0.5" title={`SKU: ${item.sku || 'N/A'}${item.colorName ? ` • ${item.colorName}` : ''}`}>
                                        SKU: {item.sku || 'N/A'}{item.colorName ? ` • ${item.colorName}` : ''}
                                      </p>
                                      <p className="text-[10px] text-saree-maroon font-semibold leading-tight mt-0.5">
                                        Qty: {item.quantity} × ₹{item.price?.toLocaleString()}
                                        {item.returnedQty > 0 && (
                                          <span className="text-[9px] text-red-500 font-bold ml-1 bg-red-50 px-1 py-0.2 rounded border border-red-100">
                                            ({item.returnedQty} ret)
                                          </span>
                                        )}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })()
                            ) : (
                              // Multi-item layout with clear left accent border and item count
                              <div className="space-y-2">
                                <div className="flex items-center gap-1.5 pb-1 border-b border-gray-100">
                                  <span className="text-[9px] font-extrabold uppercase text-saree-maroon bg-saree-gold/15 px-1.5 py-0.5 rounded border border-saree-gold/30">
                                    📦 {itemCount} Items in Bill
                                  </span>
                                  <span className="text-[9px] text-gray-400 font-medium">
                                    (Total {sale.items.reduce((sum, it) => sum + (it.quantity || 1), 0)} pcs)
                                  </span>
                                </div>
                                <div className="space-y-2 border-l-2 border-saree-gold/50 pl-2">
                                  {sale.items.map((item, idx) => {
                                    const coverImg = item.coverImage || item.product?.coverImage;
                                    const prodSlug = item.product?.slug || item.product?._id;

                                    return (
                                      <div key={item._id || idx} className="flex items-start gap-2 pt-1 first:pt-0">
                                        <img
                                          src={getImageUrl(coverImg)}
                                          alt={item.name}
                                          className="w-8 h-11 object-cover rounded border border-gray-200 bg-gray-50 flex-shrink-0 shadow-2xs"
                                          onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=150&auto=format&fit=crop&q=60';
                                          }}
                                        />
                                        <div className="min-w-0 flex-1">
                                          {prodSlug ? (
                                            <a
                                              href={`/product/${prodSlug}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="font-bold text-gray-900 text-[11px] hover:text-saree-maroon transition line-clamp-2 leading-tight"
                                              title={item.name}
                                            >
                                              {item.name}
                                            </a>
                                          ) : (
                                            <p className="font-bold text-gray-900 text-[11px] line-clamp-2 leading-tight" title={item.name}>
                                              {item.name}
                                            </p>
                                          )}
                                          <p className="text-[10px] text-gray-400 font-mono truncate leading-tight mt-0.5" title={`SKU: ${item.sku || 'N/A'}${item.colorName ? ` • ${item.colorName}` : ''}`}>
                                            SKU: {item.sku || 'N/A'}{item.colorName ? ` • ${item.colorName}` : ''}
                                          </p>
                                          <p className="text-[10px] text-saree-maroon font-semibold leading-tight mt-0.5">
                                            Qty: {item.quantity} × ₹{item.price?.toLocaleString()}
                                            {item.returnedQty > 0 && (
                                              <span className="text-[9px] text-red-500 font-bold ml-1 bg-red-50 px-1 py-0.2 rounded border border-red-100">
                                                ({item.returnedQty} ret)
                                              </span>
                                            )}
                                          </p>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* 2. DATE / TIME */}
                          <td className="px-3 py-3.5 align-top">
                            <span className="font-bold text-gray-800 block text-[11px] leading-tight">
                              {formatDate(sale.createdAt)}
                            </span>
                            <span className="text-[10px] text-gray-400 block mt-0.5 leading-tight">
                              {formatTime(sale.createdAt)}
                            </span>
                          </td>

                          {/* 3. BILL / ORDER NO */}
                          <td className="px-3 py-3.5 align-top font-mono leading-tight">
                            <span className="font-bold text-gray-900 text-[11px] block break-all">
                              {sale.orderNumber}
                            </span>
                            {itemCount > 1 && (
                              <span className="inline-flex items-center gap-1 text-[9px] bg-saree-gold/15 text-saree-maroon font-extrabold px-1.5 py-0.5 rounded mt-1 border border-saree-gold/30">
                                📦 {itemCount} Items
                              </span>
                            )}
                          </td>

                          {/* 4. CHANNEL */}
                          <td className="px-2.5 py-3.5 align-top text-center">
                            {sale.source === 'offline' ? (
                              <span className="px-2 py-0.5 text-[9px] font-extrabold uppercase rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 inline-block whitespace-nowrap">
                                &bull; Walk-in
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[9px] font-extrabold uppercase rounded-full bg-blue-100 text-blue-800 border border-blue-200 inline-block whitespace-nowrap">
                                &bull; Online
                              </span>
                            )}
                          </td>

                          {/* 5. CUSTOMER INFO */}
                          <td className="px-3 py-3.5 align-top">
                            {(() => {
                              const cust = getCustomerDisplay(sale);
                              return (
                                <div className="leading-tight">
                                  <p className={`font-semibold text-[11px] line-clamp-2 ${cust.isGuest ? 'text-gray-500 italic' : 'text-gray-800'}`} title={cust.name}>
                                    {cust.name}
                                  </p>
                                  {cust.contact && (
                                    <p className="text-[10px] text-gray-400 mt-0.5 truncate font-mono" title={cust.contact}>
                                      {cust.contact}
                                    </p>
                                  )}
                                </div>
                              );
                            })()}
                          </td>

                          {/* 6. SUBTOTAL / DISCOUNT */}
                          <td className="px-2.5 py-3.5 align-top text-right leading-tight">
                            <p className="text-[11px] font-medium text-gray-700">₹{sale.subTotal?.toLocaleString()}</p>
                            {sale.couponDiscount > 0 && (
                              <p className="text-saree-pink text-[10px] font-semibold mt-0.5">-₹{sale.couponDiscount?.toLocaleString()}</p>
                            )}
                          </td>

                          {/* 7. GRAND TOTAL & GST BADGE */}
                          <td className="px-2.5 py-3.5 align-top text-right leading-tight">
                            <span className="font-extrabold text-saree-maroon text-[11px] block">
                              ₹{sale.totalAmount?.toLocaleString()}
                            </span>
                            {sale.gstDetails?.gstEnabled && (
                              <span className="text-[9px] text-emerald-700 font-semibold block mt-0.5" title={`Taxable: ₹${sale.gstDetails.taxableAmount?.toFixed(2)} | GST: ₹${sale.gstDetails.totalGst?.toFixed(2)}`}>
                                ✓ GST Inc.
                              </span>
                            )}
                            {sale.returnedAmount > 0 && (
                              <span className="text-[9px] text-red-500 font-bold block mt-0.5">
                                -₹{sale.returnedAmount?.toLocaleString()} ret
                              </span>
                            )}
                          </td>

                          {/* 8. PAYMENT METHOD */}
                          <td className="px-2.5 py-3.5 align-top text-center leading-tight">
                            <span className="font-semibold text-gray-700 text-[11px] block">{sale.paymentMethod}</span>
                            <span className={`text-[9px] font-bold block mt-0.5 ${
                              sale.paymentStatus === 'Paid' ? 'text-green-600' : 'text-amber-600'
                            }`}>
                              {sale.paymentStatus}
                            </span>
                          </td>

                          {/* 9. ACTIONS */}
                          <td className="px-2 py-3.5 align-top text-center">
                            <div className="flex flex-col items-center gap-1">
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => setPrintBill(sale)}
                                  className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-saree-maroon transition"
                                  title="Print Receipt"
                                >
                                  <Printer size={13} />
                                </button>
                                <button
                                  onClick={() => setActiveDeleteSaleId(sale._id)}
                                  className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-500 transition"
                                  title="Delete Sale Record"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>

                              {/* Return / Exchange Button with Eligibility Check */}
                              {(() => {
                                const totalPurchased = sale.items?.reduce((sum, it) => sum + (it.quantity || 0), 0) || 0;
                                const totalReturned = sale.items?.reduce((sum, it) => sum + (it.returnedQty || 0), 0) || 0;
                                const isFullyReturned = totalPurchased > 0 && totalReturned >= totalPurchased;

                                if (isFullyReturned || sale.orderStatus === 'Returned') {
                                  return (
                                    <span className="text-[9px] font-bold text-gray-400 italic">
                                      Fully Returned
                                    </span>
                                  );
                                }

                                if (sale.source === 'offline' && sale.orderStatus !== 'Cancelled') {
                                  return (
                                    <button
                                      onClick={() => setReturnOrderModal(sale)}
                                      className="px-1.5 py-0.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-bold text-[9px] uppercase rounded transition shadow-2xs whitespace-nowrap"
                                    >
                                      Return / Exch
                                    </button>
                                  );
                                }

                                return null;
                              })()}
                            </div>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center p-4 border-t border-gray-100">
              <span className="text-[11px] text-gray-500 font-semibold">Total records: {count}</span>
              <div className="flex gap-1.5">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="px-2.5 py-1 border rounded text-xs disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="px-3 py-1 text-xs font-bold text-gray-800 bg-gray-50 rounded">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                  className="px-2.5 py-1 border rounded text-xs disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: RETURNS & EXCHANGES AUDIT TABLE */}
      {activeMainTab === 'returns' && (
        <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden print:border-none print:shadow-none">
          {returnsLoading ? (
            <div className="py-20 flex justify-center">
              <Loader size="large" color="gold" />
            </div>
          ) : returnLogs.length === 0 ? (
            <div className="text-center py-20">
              <ArrowLeftRight size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="font-playfair text-base text-gray-700 font-bold">No returns or exchanges recorded</p>
              <p className="text-xs text-gray-400 mt-1">Processed returns and saree exchanges will appear here</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b bg-[#FFFDF9] text-saree-maroon uppercase font-bold tracking-wider">
                    <th className="px-5 py-3">Return / Exchange ID</th>
                    <th className="px-5 py-3">Original Bill</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Returned Product</th>
                    <th className="px-5 py-3">Replacement Product</th>
                    <th className="px-5 py-3">Financial Adjustment</th>
                    <th className="px-5 py-3">Method</th>
                    <th className="px-5 py-3">Cashier</th>
                    <th className="px-5 py-3 text-center">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-gray-700">
                  {returnLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-gray-50/50 transition">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-gray-900 block">{log.returnId}</span>
                        <span className="text-[10px] text-gray-400">
                          {formatDate(log.createdAt)} {formatTime(log.createdAt)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono font-bold text-saree-maroon">
                        {log.originalBill}
                      </td>
                      <td className="px-5 py-3.5">
                        {log.transactionType === 'EXCHANGE' ? (
                          <span className="px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                            Exchange
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-full bg-red-100 text-red-800 border border-red-200">
                            Return
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {log.items && log.items[0] && (
                          <div>
                            <p className="font-bold text-gray-900">{log.items[0].name || 'Saree'}</p>
                            <p className="text-[10px] text-gray-400">
                              SKU: {log.items[0].sku} &bull; Qty: {log.items[0].quantity} × ₹{log.items[0].price}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {log.replacementItem ? (
                          <div>
                            <p className="font-bold text-blue-900">{log.replacementItem.name || 'Replacement Saree'}</p>
                            <p className="text-[10px] text-gray-400">
                              SKU: {log.replacementItem.sku} &bull; Qty: {log.replacementItem.quantity} × ₹{log.replacementItem.price}
                            </p>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic text-[11px]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-bold">
                        {log.transactionType === 'RETURN' ? (
                          <span className="text-red-600">Refund: ₹{log.refundAmount}</span>
                        ) : log.priceDifference > 0 ? (
                          <span className="text-green-600">Paid +₹{log.additionalPayment}</span>
                        ) : log.priceDifference < 0 ? (
                          <span className="text-red-600">Refund -₹{log.refundAmount}</span>
                        ) : (
                          <span className="text-gray-600">Even Swap (₹0)</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-gray-600 font-semibold">
                        {log.refundAmount > 0 ? log.refundMethod : log.paymentMethod || 'N/A'}
                      </td>
                      <td className="px-5 py-3.5 text-gray-700">
                        {log.cashier?.name || 'Cashier'}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <button
                          onClick={() => {
                            setAutoPrintExchange(false);
                            setPrintReturnReceipt(log);
                          }}
                          className="p-1.5 hover:bg-gray-100 rounded text-gray-500 hover:text-saree-maroon transition inline-block"
                          title="Print Return/Exchange Receipt"
                        >
                          <Printer size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Return pagination controls */}
          {returnTotalPages > 1 && (
            <div className="flex justify-between items-center p-4 border-t border-gray-100">
              <span className="text-[11px] text-gray-500 font-semibold">Total records: {returnTotalCount}</span>
              <div className="flex gap-1.5">
                <button
                  disabled={returnPage === 1}
                  onClick={() => setReturnPage(returnPage - 1)}
                  className="px-2.5 py-1 border rounded text-xs disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="px-3 py-1 text-xs font-bold text-gray-800 bg-gray-50 rounded">
                  Page {returnPage} of {returnTotalPages}
                </span>
                <button
                  disabled={returnPage === returnTotalPages}
                  onClick={() => setReturnPage(returnPage + 1)}
                  className="px-2.5 py-1 border rounded text-xs disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: RETURNABLE ORDER ITEMS LIST */}
      {returnOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-playfair font-bold text-saree-maroon text-base">Select Item to Return or Exchange</h3>
                <p className="text-[10px] text-gray-400">Bill Number: {returnOrderModal.orderNumber}</p>
              </div>
              <button
                onClick={() => setReturnOrderModal(null)}
                className="p-1 hover:bg-gray-100 rounded text-gray-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
              {returnOrderModal.items.map((item) => {
                const alreadyReturned = item.returnedQty || 0;
                const returnable = item.quantity - alreadyReturned;

                return (
                  <div key={item._id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={getImageUrl(item.coverImage)}
                        alt=""
                        className="w-9 h-12 object-cover rounded bg-gray-50"
                      />
                      <div>
                        <p className="text-xs font-bold text-gray-800">{item.name}</p>
                        <p className="text-[10px] text-gray-400">SKU: {item.sku} &bull; Color: {item.colorName || 'Default'}</p>
                        <p className="text-[10px] text-gray-600 font-medium">Price: ₹{item.price}</p>
                        <p className="text-[9px] text-gray-500">Purchased: {item.quantity} | Returned: {alreadyReturned} | Available: {returnable}</p>
                      </div>
                    </div>

                    {returnable > 0 ? (
                      <button
                        onClick={() => handleOpenReturnItem(returnOrderModal, item)}
                        className="text-xs font-bold bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-3.5 py-1.5 rounded-lg transition shadow-sm whitespace-nowrap"
                      >
                        Return / Exchange
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-gray-400 italic">Fully Returned</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end border-t pt-4">
              <button
                type="button"
                onClick={() => setReturnOrderModal(null)}
                className="px-4 py-2 border rounded-lg text-xs uppercase font-bold text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: PROCESS RETURN OR EXCHANGE FORM */}
      {returnItem && returnOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-playfair font-bold text-saree-maroon text-lg">
                  {returnType === 'EXCHANGE' ? 'Process Saree Exchange' : 'Process Saree Return'}
                </h3>
                <p className="text-[10px] text-gray-400">Bill: {returnOrder.orderNumber}</p>
              </div>
              <button
                onClick={() => { setReturnOrder(null); setReturnItem(null); }}
                className="p-1 hover:bg-gray-100 rounded-lg text-gray-500"
              >
                <X size={20} />
              </button>
            </div>

            {/* TRANSACTION TYPE SELECTOR */}
            <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setReturnType('RETURN')}
                className={`py-2 text-xs font-bold uppercase rounded-md transition flex items-center justify-center gap-1.5 ${
                  returnType === 'RETURN'
                    ? 'bg-white text-saree-maroon shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                <RotateCcw size={14} />
                Return & Refund
              </button>
              <button
                type="button"
                onClick={() => setReturnType('EXCHANGE')}
                className={`py-2 text-xs font-bold uppercase rounded-md transition flex items-center justify-center gap-1.5 ${
                  returnType === 'EXCHANGE'
                    ? 'bg-white text-purple-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                <ArrowLeftRight size={14} />
                Exchange Saree
              </button>
            </div>

            {/* ITEM BEING RETURNED INFO */}
            <div className="bg-saree-cream/30 border border-saree-goldLight/60 rounded-lg p-3 text-xs space-y-1">
              <div className="flex justify-between font-bold text-gray-800">
                <span>{returnItem.name}</span>
                <span className="text-saree-maroon">₹{returnItem.price} / unit</span>
              </div>
              <p className="text-[10px] text-gray-500">
                SKU: {returnItem.sku} &bull; Color: {returnItem.colorName || 'Default'}
              </p>
              <p className="text-[10px] text-gray-600 font-semibold">
                Available to return: {returnItem.quantity - (returnItem.returnedQty || 0)} units
              </p>
            </div>

            {/* COMMON FORM INPUTS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Return Quantity</label>
                <input
                  type="number"
                  min={1}
                  max={returnItem.quantity - (returnItem.returnedQty || 0)}
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs font-bold text-center no-spinners"
                  value={returnQty}
                  onChange={(e) => setReturnQty(Math.min(returnItem.quantity - (returnItem.returnedQty || 0), Math.max(1, Number(e.target.value))))}
                  onKeyDown={(e) => handleNumericKeyDown(e, false)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Reason for Return</label>
                <select
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs"
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                >
                  <option value="Customer Return">Customer Return</option>
                  <option value="Defective / Damaged">Defective / Damaged</option>
                  <option value="Wrong Size / Color">Wrong Size / Color</option>
                  <option value="Customer Changed Mind">Customer Changed Mind</option>
                  <option value="Quality Disapproval">Quality Disapproval</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* RETURN MODE: REFUND METHOD SELECTION */}
            {returnType === 'RETURN' && (
              <div className="border-t border-gray-100 pt-3 space-y-3">
                <div className="bg-red-50 border border-red-100 rounded-lg p-3 flex justify-between items-center text-xs">
                  <span className="font-bold text-red-800">Total Refund Amount:</span>
                  <span className="font-extrabold text-sm text-red-700">₹{(returnItem.price * returnQty).toLocaleString()}</span>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Select Refund Method</label>
                  <select
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2 text-xs"
                    value={refundMethod}
                    onChange={(e) => setRefundMethod(e.target.value)}
                  >
                    <option value="Cash">Cash Refund</option>
                    <option value="UPI">UPI Refund</option>
                    <option value="Card">Card Reversal</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            )}

            {/* EXCHANGE MODE: REPLACEMENT ITEM & AMOUNT SELECTION (MATCHES POS BILLING) */}
            {returnType === 'EXCHANGE' && (
              <div className="border-t border-purple-100 pt-3 space-y-3.5">
                {/* Side-by-side Item Dropdown & Amount Entry */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider flex items-center gap-1">
                      <Tag size={11} className="text-saree-maroon" />
                      Replacement Item / Saree
                    </label>
                    <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
                      Amount (₹)
                    </label>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    {/* Item Dropdown */}
                    <div className="flex-1 min-w-[150px]">
                      <select
                        value={replSareeType}
                        onChange={(e) => {
                          const val = e.target.value;
                          setReplSareeType(val);
                          if (val === 'Other') {
                            setTimeout(() => replCustomInputRef.current?.focus(), 50);
                          } else {
                            if (replAmountInputRef.current) replAmountInputRef.current.focus();
                          }
                        }}
                        className="w-full bg-[#FFFDF9] border border-amber-300 focus:border-amber-600 rounded-lg px-2.5 py-2 text-xs font-bold text-gray-900 focus:outline-none focus:ring-1 focus:ring-amber-500 transition shadow-inner cursor-pointer"
                      >
                        {POS_ITEM_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>

                    {/* Custom Product Name Input if 'Other' */}
                    {replSareeType === 'Other' && (
                      <input
                        ref={replCustomInputRef}
                        type="text"
                        placeholder="Enter product name (e.g. Lehenga)..."
                        value={replCustomType}
                        onChange={(e) => setReplCustomType(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.code === 'NumpadEnter') {
                            e.preventDefault();
                            replAmountInputRef.current?.focus();
                          }
                        }}
                        className="w-32 sm:w-40 bg-[#FFFDF9] border border-amber-300 focus:border-amber-600 rounded-lg px-2.5 py-2 text-xs font-semibold text-gray-900 focus:outline-none transition shadow-inner"
                        required
                      />
                    )}

                    {/* Amount Input */}
                    <div className="relative w-28 sm:w-36 flex-shrink-0">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-bold text-gray-500 text-xs">₹</span>
                      <input
                        ref={replAmountInputRef}
                        type="number"
                        min="1"
                        step="any"
                        placeholder="Amount"
                        value={replAmount}
                        onChange={(e) => setReplAmount(e.target.value)}
                        onKeyDown={(e) => handleNumericKeyDown(e, true)}
                        className="w-full bg-[#FFFDF9] border border-amber-300 focus:border-amber-600 rounded-lg pl-6 pr-2.5 py-2 text-xs font-bold text-saree-maroon focus:outline-none focus:ring-1 focus:ring-amber-500 transition shadow-inner font-mono no-spinners"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Financial Calculation Breakdown */}
                {(() => {
                  const returnVal = (returnItem.price || 0) * (Number(returnQty) || 1);
                  const replPrice = parseFloat(replAmount) || 0;
                  const replQuantity = Number(returnQty) || 1;
                  const replTotalVal = replPrice * replQuantity;
                  const diff = replTotalVal - returnVal;

                  return (
                    <div className="bg-white border border-purple-100 rounded-xl p-3.5 space-y-2.5">
                      <h5 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                        Exchange Settlement Summary
                      </h5>

                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between text-gray-600">
                          <span>Returned Item Credit ({returnQty} × ₹{returnItem.price}):</span>
                          <span className="font-semibold text-gray-800">₹{returnVal.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>Replacement Item ({replQuantity} × ₹{replPrice}):</span>
                          <span className="font-semibold text-gray-800">₹{replTotalVal.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div className="border-t border-dashed border-gray-200 pt-2 flex justify-between items-center">
                        {diff > 0 ? (
                          <>
                            <div>
                              <span className="block text-xs font-bold text-emerald-800">Additional Amount to Pay</span>
                              <span className="text-[10px] text-emerald-600">Customer pays price difference</span>
                            </div>
                            <span className="font-extrabold text-base text-emerald-700">
                              +₹{diff.toLocaleString('en-IN')}
                            </span>
                          </>
                        ) : diff < 0 ? (
                          <>
                            <div>
                              <span className="block text-xs font-bold text-red-800">Refund / Credit Due</span>
                              <span className="text-[10px] text-red-600">Store refunds price difference</span>
                            </div>
                            <span className="font-extrabold text-base text-red-700">
                              -₹{Math.abs(diff).toLocaleString('en-IN')}
                            </span>
                          </>
                        ) : (
                          <>
                            <div>
                              <span className="block text-xs font-bold text-gray-800">Even Exchange</span>
                              <span className="text-[10px] text-gray-500">Equal value swap</span>
                            </div>
                            <span className="font-extrabold text-sm text-gray-700">
                              ₹0 (No Balance)
                            </span>
                          </>
                        )}
                      </div>

                      {/* Payment Method for Additional Amount */}
                      {diff > 0 && (
                        <div className="pt-2 border-t border-gray-100">
                          <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">
                            Payment Method for Additional ₹{diff.toLocaleString('en-IN')}
                          </label>
                          <select
                            className="w-full bg-emerald-50/50 border border-emerald-300 rounded-lg p-2 text-xs font-semibold text-emerald-900"
                            value={exchangePaymentMethod}
                            onChange={(e) => setExchangePaymentMethod(e.target.value)}
                          >
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="Card">Card</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      )}

                      {/* Refund Method for Balance Difference */}
                      {diff < 0 && (
                        <div className="pt-2 border-t border-gray-100">
                          <label className="block text-[10px] font-bold text-red-800 uppercase mb-1">
                            Refund Method for Balance ₹{Math.abs(diff).toLocaleString('en-IN')}
                          </label>
                          <select
                            className="w-full bg-red-50/50 border border-red-300 rounded-lg p-2 text-xs font-semibold text-red-900"
                            value={refundMethod}
                            onChange={(e) => setRefundMethod(e.target.value)}
                          >
                            <option value="Cash">Cash Refund</option>
                            <option value="UPI">UPI Refund</option>
                            <option value="Card">Card Reversal</option>
                            <option value="Other">Store Credit / Other</option>
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* FORM BUTTONS */}
            <div className="flex justify-end gap-2 border-t pt-4">
              <button
                type="button"
                onClick={() => { setReturnOrder(null); setReturnItem(null); }}
                className="px-4 py-2 border rounded-lg text-xs uppercase font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitReturnOrExchange}
                disabled={submittingReturn}
                className="px-5 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded-lg text-xs uppercase font-bold tracking-wider shadow transition disabled:opacity-50"
              >
                {submittingReturn
                  ? 'Processing...'
                  : returnType === 'EXCHANGE'
                  ? 'Confirm Exchange'
                  : 'Confirm Return & Refund'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: DELETE SALE CONFIRMATION */}
      {activeDeleteSaleId && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-playfair font-bold text-red-600 text-lg">Confirm Delete Sale</h3>
            <p className="text-xs text-gray-500">
              Are you sure you want to permanently delete this sale record? This action is irreversible and will remove the record from MongoDB.
            </p>
            <div className="flex justify-end gap-2 border-t pt-4">
              <button
                type="button"
                onClick={() => setActiveDeleteSaleId(null)}
                className="px-4 py-2 border rounded text-xs uppercase font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteSale}
                disabled={submittingDelete}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-xs uppercase font-bold tracking-wider shadow"
              >
                {submittingDelete ? 'Deleting...' : 'Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: PRINT POS BILL RECEIPT */}
      {printBill && (
        <ReceiptPrint
          sale={printBill}
          onClose={() => setPrintBill(null)}
        />
      )}

      {/* MODAL 5: PRINT RETURN / EXCHANGE RECEIPT */}
      {printReturnReceipt && (
        <ReceiptPrint
          returnTx={printReturnReceipt}
          isReturn={true}
          autoPrint={autoPrintExchange}
          onClose={() => {
            setPrintReturnReceipt(null);
            setAutoPrintExchange(false);
          }}
        />
      )}
    </div>
  );
};

export default SalesHistory;
