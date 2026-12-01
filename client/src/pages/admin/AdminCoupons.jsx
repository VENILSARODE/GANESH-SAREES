import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/dateHelper';
import { Plus, Edit2, Trash2, ArrowLeft } from 'lucide-react';

const AdminCoupons = () => {
  const toast = useToast();

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [formMode, setFormMode] = useState('list'); // 'list', 'add', 'edit'
  const [currentId, setCurrentId] = useState(null);

  // Inputs
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [minPurchase, setMinPurchase] = useState('');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [usageLimit, setUsageLimit] = useState(100);
  const [isActive, setIsActive] = useState(true);

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const res = await api.get('/coupons?isActive=all');
      if (res.data.success) {
        setCoupons(res.data.coupons);
      }
    } catch (err) {
      toast.showToast('Failed to load coupons list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const resetForm = () => {
    setCode('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue('');
    setMinPurchase('');
    setMaxDiscount('');
    setExpiryDate('');
    setUsageLimit(100);
    setIsActive(true);
    setCurrentId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setFormMode('add');
  };

  const handleOpenEdit = (c) => {
    resetForm();
    setCurrentId(c._id);
    setCode(c.code);
    setDescription(c.description || '');
    setDiscountType(c.discountType);
    setDiscountValue(c.discountValue);
    setMinPurchase(c.minPurchase || '');
    setMaxDiscount(c.maxDiscount || '');
    setExpiryDate(c.expiryDate ? c.expiryDate.split('T')[0] : '');
    setUsageLimit(c.usageLimit || 100);
    setIsActive(c.isActive);
    setFormMode('edit');
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      code,
      description,
      discountType,
      discountValue: Number(discountValue),
      minPurchase: minPurchase ? Number(minPurchase) : 0,
      maxDiscount: maxDiscount ? Number(maxDiscount) : undefined,
      expiryDate,
      usageLimit: Number(usageLimit),
      isActive
    };

    try {
      let res;
      if (formMode === 'add') {
        res = await api.post('/coupons', payload);
      } else {
        res = await api.put(`/coupons/${currentId}`, payload);
      }

      if (res.data.success) {
        toast.showToast(
          formMode === 'add' ? 'Coupon created successfully!' : 'Coupon updated successfully!',
          'success'
        );
        setFormMode('list');
        fetchCoupons();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to save coupon details.', 'error');
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this coupon?')) {
      setLoading(true);
      try {
        const res = await api.delete(`/coupons/${id}`);
        if (res.data.success) {
          toast.showToast('Coupon deleted successfully.', 'success');
          fetchCoupons();
        }
      } catch (err) {
        toast.showToast(err.response?.data?.message || 'Failed to delete coupon', 'error');
        setLoading(false);
      }
    }
  };

  if (loading && formMode === 'list' && coupons.length === 0) return <Loader size="large" color="gold" />;

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex justify-between items-center border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800">
            {formMode === 'list' ? 'Manage Coupons' : formMode === 'add' ? 'Add Coupon' : 'Edit Coupon'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">Configure discounts and checkout promotions.</p>
        </div>

        {formMode === 'list' ? (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded shadow transition"
          >
            <Plus size={16} /> Add Coupon
          </button>
        ) : (
          <button
            onClick={() => setFormMode('list')}
            className="flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-saree-maroon border border-gray-200 hover:border-saree-maroon bg-white rounded px-3 py-2 transition"
          >
            <ArrowLeft size={14} /> Back to List
          </button>
        )}
      </div>

      {/* LIST */}
      {formMode === 'list' && (
        <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden">
          {coupons.length === 0 ? (
            <p className="text-sm text-gray-500 italic text-center py-20">No coupons configured.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-gray-50 text-xs text-saree-maroon uppercase tracking-wider font-bold">
                  <tr>
                    <th className="px-6 py-4 border-b">Code</th>
                    <th className="px-6 py-4 border-b">Description</th>
                    <th className="px-6 py-4 border-b">Discount Value</th>
                    <th className="px-6 py-4 border-b">Min Purchase</th>
                    <th className="px-6 py-4 border-b">Uses / Limit</th>
                    <th className="px-6 py-4 border-b">Expiry</th>
                    <th className="px-6 py-4 border-b">Status</th>
                    <th className="px-6 py-4 border-b text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {coupons.map(c => (
                    <tr key={c._id} className="hover:bg-saree-cream/10">
                      <td className="px-6 py-4 font-bold text-gray-800 tracking-wide uppercase">{c.code}</td>
                      <td className="px-6 py-4 text-xs text-gray-500 max-w-[200px] truncate">{c.description}</td>
                      <td className="px-6 py-4 font-bold text-saree-maroon">
                        {c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                      </td>
                      <td className="px-6 py-4 text-gray-700">₹{c.minPurchase}</td>
                      <td className="px-6 py-4 text-xs text-gray-600 font-semibold">{c.usesCount} / {c.usageLimit}</td>
                      <td className="px-6 py-4 text-xs text-gray-500">{formatDate(c.expiryDate)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full ${c.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                          {c.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleOpenEdit(c)}
                            className="p-1.5 text-gray-500 hover:text-saree-gold hover:bg-gray-50 rounded"
                            title="Edit Coupon"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(c._id)}
                            className="p-1.5 text-gray-500 hover:text-saree-maroon hover:bg-gray-50 rounded"
                            title="Delete Coupon"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* FORM */}
      {(formMode === 'add' || formMode === 'edit') && (
        <form onSubmit={handleFormSubmit} className="bg-white border border-gray-100 p-8 rounded-lg shadow-sm space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Coupon Code *</label>
              <input type="text" required placeholder="e.g. WELCOME20" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold uppercase" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Discount Type *</label>
              <select className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Discount Value *</label>
              <input type="number" required placeholder={discountType === 'percentage' ? '%' : '₹'} className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Minimum Purchase Requirement (₹)</label>
              <input type="number" placeholder="e.g. 1000" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={minPurchase} onChange={(e) => setMinPurchase(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Maximum Discount Capping (₹ - Optional)</label>
              <input type="number" placeholder="Only for percentage discounts" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Expiry Date *</label>
              <input type="date" required className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Usage Limit *</label>
              <input type="number" required className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Description / Promo Message</label>
              <input type="text" placeholder="e.g. Flat 15% discount on all silk sarees above ₹2000" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="isActive" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-saree-maroon" />
            <label htmlFor="isActive" className="text-xs text-gray-600 font-semibold cursor-pointer">Active coupon (usable at checkout)</label>
          </div>

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-5">
            <button
              type="button"
              onClick={() => setFormMode('list')}
              className="px-5 py-2 border rounded text-xs uppercase font-bold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded text-xs uppercase font-bold tracking-wider shadow"
            >
              Save Coupon
            </button>
          </div>
        </form>
      )}

    </div>
  );
};

export default AdminCoupons;
