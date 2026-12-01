import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { Link } from 'react-router-dom';
import { 
  RefreshCw, 
  Search, 
  ChevronDown, 
  ChevronUp, 
  Boxes, 
  History, 
  PlusCircle, 
  SlidersHorizontal,
  X,
  AlertTriangle
} from 'lucide-react';

const AdminInventory = () => {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // 'all', 'low', 'out'
  
  // Dashboard Summary stats
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalUnits: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    todayOnlineSales: 0,
    todayOfflineSales: 0,
    totalSales: 0
  });

  // Expanded rows state list
  const [expandedRows, setExpandedRows] = useState([]);

  // Modals active states
  const [activeRestockModal, setActiveRestockModal] = useState(null); // { product, variant }
  const [activeAdjustModal, setActiveAdjustModal] = useState(null);   // { product, variant }

  // Modal Inputs
  const [restockQty, setRestockQty] = useState(10);
  const [supplier, setSupplier] = useState('');
  const [purchaseCost, setPurchaseCost] = useState('');
  const [sellingPriceOverride, setSellingPriceOverride] = useState('');
  const [restockNotes, setRestockNotes] = useState('');

  const [adjustQty, setAdjustQty] = useState(-1);
  const [adjustReason, setAdjustReason] = useState('Damaged');
  const [adjustNotes, setAdjustNotes] = useState('');

  const [submittingModal, setSubmittingModal] = useState(false);

  const fetchInventoryData = async () => {
    try {
      const [prodRes, statsRes] = await Promise.all([
        api.get('/products?limit=100&isActive=all'),
        api.get('/inventory/stats')
      ]);

      if (prodRes.data.success) {
        setProducts(prodRes.data.products);
      }
      if (statsRes.data.success) {
        setStats(statsRes.data.stats);
      }
    } catch (err) {
      toast.showToast('Failed to load inventory details', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const toggleExpandRow = (productId) => {
    setExpandedRows(prev =>
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  };

  const openRestockModal = (product, variant) => {
    setActiveRestockModal({ product, variant });
    setRestockQty(0);
    setSupplier('');
    setPurchaseCost('');
    setSellingPriceOverride(variant ? (variant.price || product.sellingPrice) : product.sellingPrice);
    setRestockNotes('');
  };

  const openAdjustModal = (product, variant) => {
    setActiveAdjustModal({ product, variant });
    setAdjustQty(-1);
    setAdjustReason('Damaged');
    setAdjustNotes('');
  };

  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (Number(restockQty) <= 0) {
      toast.showToast('Please enter a quantity greater than 0.', 'warning');
      return;
    }

    setSubmittingModal(true);
    try {
      const { product, variant } = activeRestockModal;
      const res = await api.post('/inventory/add-stock', {
        productId: product._id,
        variantId: variant ? variant._id : undefined,
        quantityReceived: Number(restockQty),
        supplier,
        purchaseCost: Number(purchaseCost) || 0,
        sellingPrice: Number(sellingPriceOverride) || undefined,
        notes: restockNotes
      });

      if (res.data.success) {
        toast.showToast('Inventory restocked successfully!', 'success');
        setActiveRestockModal(null);
        fetchInventoryData(); // reload stats & products table
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to add stock', 'error');
    } finally {
      setSubmittingModal(false);
    }
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (adjustQty === 0) {
      toast.showToast('Adjustment quantity cannot be zero.', 'warning');
      return;
    }

    setSubmittingModal(true);
    try {
      const { product, variant } = activeAdjustModal;
      const res = await api.post('/inventory/adjust', {
        productId: product._id,
        variantId: variant ? variant._id : undefined,
        adjustment: Number(adjustQty),
        reason: adjustReason,
        notes: adjustNotes
      });

      if (res.data.success) {
        toast.showToast('Stock adjustment logged successfully!', 'success');
        setActiveAdjustModal(null);
        fetchInventoryData(); // reload
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to adjust stock', 'error');
    } finally {
      setSubmittingModal(false);
    }
  };

  const getStockStatusBadge = (qty, threshold = 2) => {
    if (qty <= 0) {
      return <span className="bg-red-100 text-red-800 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">OUT OF STOCK</span>;
    }
    if (qty <= threshold) {
      return <span className="bg-amber-100 text-amber-800 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">LOW STOCK</span>;
    }
    return <span className="bg-green-100 text-green-800 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">IN STOCK</span>;
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                          (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()));
    if (!matchesSearch) return false;

    if (stockFilter === 'all') return true;

    const hasVars = p.variants && p.variants.length > 0;
    const qty = hasVars
      ? p.variants.reduce((acc, v) => v.isActive ? acc + v.stockQuantity : acc, 0)
      : p.stockQuantity;
    const threshold = p.lowStockThreshold || 5;

    if (stockFilter === 'low') {
      return qty > 0 && qty <= threshold;
    }
    if (stockFilter === 'out') {
      return qty <= 0;
    }
    return true;
  });

  if (loading && products.length === 0) return <Loader size="large" color="gold" />;

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800 flex items-center gap-2">
            <Boxes className="text-saree-maroon" /> Central Inventory
          </h1>
          <p className="text-xs text-gray-500 mt-1">Review stock alert thresholds, restock items, and process catalog corrections.</p>
        </div>

        {/* Navigation actions */}
        <div className="flex gap-2">
          <Link
            to="/admin/inventory-history"
            className="flex items-center gap-1.5 px-4 py-2 border border-saree-goldLight hover:border-saree-gold text-saree-gold hover:text-saree-maroon font-semibold text-xs uppercase tracking-wider rounded shadow-sm transition bg-[#FFFDF9]"
          >
            <History size={16} /> Audit Trail History
          </Link>
        </div>
      </div>

      {/* METRIC SUMMARIES (Requirement 16) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {/* Total Products (Clickable Filter) */}
        <div 
          onClick={() => setStockFilter('all')}
          className={`p-4 rounded-lg shadow-sm cursor-pointer transition border select-none ${
            stockFilter === 'all' 
              ? 'bg-saree-cream/15 border-saree-gold shadow-md' 
              : 'bg-white border-gray-100 hover:shadow-md hover:border-saree-gold'
          }`}
        >
          <p className="text-[9px] uppercase font-bold text-gray-400">Total Products</p>
          <p className="text-lg font-bold text-gray-800 mt-1">{stats.totalProducts}</p>
        </div>
        <div className="bg-white border border-gray-100 p-4 rounded-lg shadow-sm">
          <p className="text-[9px] uppercase font-bold text-gray-400">Total Units</p>
          <p className="text-lg font-bold text-gray-800 mt-1">{stats.totalUnits.toLocaleString()}</p>
        </div>
        {/* Low Stock (Clickable Filter) */}
        <div 
          onClick={() => setStockFilter('low')}
          className={`p-4 rounded-lg shadow-sm flex items-center gap-2 cursor-pointer transition border select-none ${
            stockFilter === 'low' 
              ? 'bg-amber-500/5 border-amber-400 shadow-md' 
              : 'bg-white border-gray-100 hover:shadow-md hover:border-amber-400'
          }`}
        >
          <div className="flex-1">
            <p className="text-[9px] uppercase font-bold text-amber-500">Low Stock</p>
            <p className="text-lg font-bold text-amber-600 mt-1">{stats.lowStockCount}</p>
          </div>
          {stats.lowStockCount > 0 && <AlertTriangle size={18} className="text-amber-500 animate-pulse" />}
        </div>
        {/* Out of Stock (Clickable Filter) */}
        <div 
          onClick={() => setStockFilter('out')}
          className={`p-4 rounded-lg shadow-sm cursor-pointer transition border select-none ${
            stockFilter === 'out' 
              ? 'bg-red-500/5 border-red-400 shadow-md' 
              : 'bg-white border-gray-100 hover:shadow-md hover:border-red-400'
          }`}
        >
          <p className="text-[9px] uppercase font-bold text-red-500">Out of Stock</p>
          <p className="text-lg font-bold text-red-600 mt-1">{stats.outOfStockCount}</p>
        </div>
        <div className="bg-white border border-gray-100 p-4 rounded-lg shadow-sm">
          <p className="text-[9px] uppercase font-bold text-gray-400">Today Online Sales</p>
          <p className="text-lg font-bold text-blue-600 mt-1">₹{stats.todayOnlineSales.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-gray-100 p-4 rounded-lg shadow-sm">
          <p className="text-[9px] uppercase font-bold text-gray-400">Today POS Counter</p>
          <p className="text-lg font-bold text-amber-600 mt-1">₹{stats.todayOfflineSales.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-gray-100 p-4 rounded-lg shadow-sm bg-saree-maroon/5 border-saree-maroon/10">
          <p className="text-[9px] uppercase font-bold text-saree-maroon">Total Sales Today</p>
          <p className="text-lg font-bold text-saree-maroon mt-1">₹{stats.totalSales.toLocaleString()}</p>
        </div>
      </div>

      {/* FILTER SEARCH */}
      <div className="flex justify-between items-center bg-white p-4 rounded-lg border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-gray-500">Catalog Inventory List</span>
          {stockFilter !== 'all' && (
            <span className="flex items-center gap-1 bg-saree-cream text-saree-maroon px-2 py-0.5 rounded text-[9px] font-bold uppercase select-none">
              {stockFilter === 'low' ? 'Low Stock Filtered' : 'Out of Stock Filtered'}
              <button 
                onClick={() => setStockFilter('all')} 
                className="hover:text-red-500 transition text-[8px] font-extrabold ml-1.5 bg-white/70 p-0.5 rounded-full"
              >
                <X size={8} />
              </button>
            </span>
          )}
        </div>
        <div className="relative max-w-xs w-full">
          <input
            type="text"
            placeholder="Search Saree name..."
            className="w-full bg-white border border-gray-200 rounded-full py-2 pl-4 pr-10 text-xs focus:outline-none focus:border-saree-gold"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden">
        {filteredProducts.length === 0 ? (
          <p className="text-sm text-gray-500 italic text-center py-20">No matching products found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-gray-50 text-xs text-saree-maroon uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4 border-b w-8"></th>
                  <th className="px-6 py-4 border-b">Saree Info</th>
                  <th className="px-6 py-4 border-b">Category / Fabric</th>
                  <th className="px-6 py-4 border-b">Status</th>
                  <th className="px-6 py-4 border-b">Price</th>
                  <th className="px-6 py-4 border-b">Available Stock</th>
                  <th className="px-6 py-4 border-b text-center">Counter Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredProducts.map(p => {
                  const hasVars = p.variants && p.variants.length > 0;
                  const isExpanded = expandedRows.includes(p._id);
                  
                  // Calculate total stock
                  const totalStockVal = hasVars
                    ? p.variants.reduce((acc, v) => v.isActive ? acc + v.stockQuantity : acc, 0)
                    : p.stockQuantity;

                  return (
                    <React.Fragment key={p._id}>
                      {/* Product Row */}
                      <tr className="hover:bg-saree-cream/10">
                        {/* Toggle Arrow Column */}
                        <td className="px-4 py-4 text-center">
                          {hasVars && (
                            <button
                              onClick={() => toggleExpandRow(p._id)}
                              className="p-1 hover:bg-gray-100 rounded text-gray-500"
                            >
                              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>
                          )}
                        </td>

                        <td className="px-6 py-4 flex items-center gap-3">
                          <img
                            src={p.coverImage}
                            alt=""
                            className="w-10 h-14 object-cover rounded bg-gray-50 flex-shrink-0"
                            onError={(e) => {
                              e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=100&q=80';
                            }}
                          />
                          <div>
                            <p className="font-bold text-gray-800 truncate max-w-[200px]">{p.name}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">SKU: {p.sku}</p>
                            {hasVars && (
                              <p className="text-[10px] text-saree-gold font-bold mt-0.5 cursor-pointer hover:underline" onClick={() => toggleExpandRow(p._id)}>
                                {p.variants.length} Color Variants (Click to View)
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="text-xs font-semibold text-gray-700 block">{p.category?.name}</span>
                          <span className="text-[10px] text-gray-400 block mt-0.5">{p.fabric}</span>
                        </td>

                        <td className="px-6 py-4">
                          {getStockStatusBadge(totalStockVal, p.lowStockThreshold)}
                        </td>

                        <td className="px-6 py-4 font-bold text-saree-charcoal">
                          ₹{p.sellingPrice}
                        </td>

                        <td className="px-6 py-4 font-bold text-gray-800">
                          {totalStockVal} {hasVars && '(Total)'}
                        </td>

                        <td className="px-6 py-4 text-center">
                          {hasVars ? (
                            <button
                              onClick={() => toggleExpandRow(p._id)}
                              className="text-xs font-bold text-saree-gold hover:text-saree-maroon border border-saree-goldLight rounded px-2.5 py-1.5 transition bg-[#FFFDF9]"
                            >
                              Expand Variants
                            </button>
                          ) : (
                            <div className="flex justify-center gap-1.5">
                              <button
                                onClick={() => openRestockModal(p, null)}
                                className="inline-flex items-center gap-1 text-[10px] font-bold bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-2.5 py-1.5 rounded shadow transition"
                              >
                                <PlusCircle size={12} /> Add Stock
                              </button>
                              <button
                                onClick={() => openAdjustModal(p, null)}
                                className="inline-flex items-center gap-1 text-[10px] font-bold border border-gray-200 hover:bg-gray-50 text-gray-600 px-2.5 py-1.5 rounded transition bg-white"
                              >
                                <SlidersHorizontal size={12} /> Adjust
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>

                      {/* Expandable Variants Sub-Table */}
                      {hasVars && isExpanded && (
                        <tr className="bg-gray-50/50">
                          <td colSpan={7} className="px-8 py-4 border-b border-gray-100">
                            <div className="bg-white border border-gray-100 rounded-lg p-4 shadow-inner space-y-3">
                              <h4 className="text-xs font-bold text-saree-maroon uppercase tracking-wider">
                                Color Variant Stock Levels
                              </h4>
                              
                              <div className="space-y-2">
                                {p.variants.map((v) => (
                                  <div key={v._id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-2.5 border-b border-gray-50 last:border-b-0">
                                    <div className="flex items-center gap-3">
                                      <span
                                        className="w-4 h-4 rounded-full border border-white ring-1 ring-gray-200 block"
                                        style={{ backgroundColor: v.colorCode }}
                                      />
                                      <div>
                                        <p className="text-xs font-bold text-gray-800">{v.colorName}</p>
                                        <p className="text-[10px] text-gray-400">SKU: {v.sku} &bull; Stock: <span className="font-bold text-gray-700">{v.stockQuantity} units</span> &bull; Price: ₹{v.price || p.sellingPrice}</p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      {getStockStatusBadge(v.stockQuantity, p.lowStockThreshold)}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      <button
                                        onClick={() => openRestockModal(p, v)}
                                        className="inline-flex items-center gap-1 text-[10px] font-bold bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-2.5 py-1.5 rounded shadow transition"
                                      >
                                        <PlusCircle size={10} /> Add Stock
                                      </button>
                                      <button
                                        onClick={() => openAdjustModal(p, v)}
                                        className="inline-flex items-center gap-1 text-[10px] font-bold border border-gray-200 hover:bg-gray-50 text-gray-600 px-2.5 py-1.5 rounded transition bg-white"
                                      >
                                        <SlidersHorizontal size={10} /> Adjust
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: ADD STOCK / RESTOCK */}
      {activeRestockModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleRestockSubmit} className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-playfair text-lg font-bold text-saree-maroon">Stock Receiving</h3>
                <p className="text-[10px] text-gray-400">Product: {activeRestockModal.product.name}</p>
                {activeRestockModal.variant && (
                  <p className="text-[10px] text-saree-gold font-bold">Variant: {activeRestockModal.variant.colorName} ({activeRestockModal.variant.sku})</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveRestockModal(null)}
                className="p-1 hover:bg-gray-100 rounded text-gray-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Quantity Received *</label>
                <input
                  type="number"
                  required
                  min={0}
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 font-bold focus:outline-none"
                  value={restockQty}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') {
                      setRestockQty('');
                    } else {
                      setRestockQty(Math.max(0, parseInt(val, 10) || 0));
                    }
                  }}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Supplier / Weaver Name</label>
                <input
                  type="text"
                  placeholder="e.g. ABC Textiles Varanasi"
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 focus:outline-none"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Total Purchase Cost (₹)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Supplier bill cost..."
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 focus:outline-none"
                    value={purchaseCost}
                    onChange={(e) => setPurchaseCost(Math.max(0, Number(e.target.value)))}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Selling Price Override (₹)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Leave blank to keep current..."
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 focus:outline-none"
                    value={sellingPriceOverride}
                    onChange={(e) => setSellingPriceOverride(Math.max(0, Number(e.target.value)))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Restock Notes</label>
                <textarea
                  rows={2}
                  placeholder="Lot details, quality status, weaver bill context..."
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 focus:outline-none"
                  value={restockNotes}
                  onChange={(e) => setRestockNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
              <button
                type="button"
                onClick={() => setActiveRestockModal(null)}
                className="px-4 py-2 border rounded text-xs uppercase font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingModal}
                className="px-5 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded text-xs uppercase font-bold tracking-wider shadow"
              >
                {submittingModal ? 'Saving...' : 'Add Stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: STOCK ADJUSTMENT */}
      {activeAdjustModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleAdjustSubmit} className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-playfair text-lg font-bold text-saree-maroon">Stock Adjustment</h3>
                <p className="text-[10px] text-gray-400">Product: {activeAdjustModal.product.name}</p>
                {activeAdjustModal.variant && (
                  <p className="text-[10px] text-saree-gold font-bold">Variant: {activeAdjustModal.variant.colorName} ({activeAdjustModal.variant.sku})</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveAdjustModal(null)}
                className="p-1 hover:bg-gray-100 rounded text-gray-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                  Adjustment quantity (negative to subtract, positive to add) *
                </label>
                <input
                  type="number"
                  required
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 font-bold focus:outline-none"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Adjustment Reason *</label>
                <select
                  required
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 focus:outline-none"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                >
                  <option value="Damaged">Damaged (reduces stock)</option>
                  <option value="Lost">Lost (reduces stock)</option>
                  <option value="Correction">Correction (reconciliation count)</option>
                  <option value="Found">Found (increases stock)</option>
                  <option value="Sample">Sample (promotional check)</option>
                  <option value="Other">Other reason</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Adjustment Explanation / Context</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Provide audit reason for inventory adjustments..."
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 focus:outline-none"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
              <button
                type="button"
                onClick={() => setActiveAdjustModal(null)}
                className="px-4 py-2 border rounded text-xs uppercase font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingModal}
                className="px-5 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded text-xs uppercase font-bold tracking-wider shadow"
              >
                {submittingModal ? 'Saving...' : 'Apply Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminInventory;
