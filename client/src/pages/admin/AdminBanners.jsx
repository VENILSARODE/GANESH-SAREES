import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { Plus, Edit2, Trash2, ArrowLeft, Image } from 'lucide-react';
import { getImageUrl } from '../../utils/imageHelper';

const AdminBanners = () => {
  const toast = useToast();

  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [formMode, setFormMode] = useState('list'); // 'list', 'add', 'edit'
  const [currentId, setCurrentId] = useState(null);

  // Inputs
  const [heading, setHeading] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [ctaText, setCtaText] = useState('');
  const [ctaLink, setCtaLink] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  // Files
  const [desktopFile, setDesktopFile] = useState(null);
  const [desktopPreview, setDesktopPreview] = useState('');
  const [mobileFile, setMobileFile] = useState(null);
  const [mobilePreview, setMobilePreview] = useState('');

  const fetchBannersList = async () => {
    setLoading(true);
    try {
      const res = await api.get('/banners?isActive=all');
      if (res.data.success) {
        setBanners(res.data.banners);
      }
    } catch (err) {
      toast.showToast('Failed to load banners list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBannersList();
  }, []);

  const resetForm = () => {
    setHeading('');
    setSubtitle('');
    setCtaText('');
    setCtaLink('');
    setDisplayOrder(0);
    setIsActive(true);
    setDesktopFile(null);
    setDesktopPreview('');
    setMobileFile(null);
    setMobilePreview('');
    setCurrentId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setFormMode('add');
  };

  const handleOpenEdit = (b) => {
    resetForm();
    setCurrentId(b._id);
    setHeading(b.heading || '');
    setSubtitle(b.subtitle || '');
    setCtaText(b.ctaText || '');
    setCtaLink(b.ctaLink || '');
    setDisplayOrder(b.displayOrder || 0);
    setIsActive(b.isActive);
    setDesktopPreview(getImageUrl(b.desktopImage));
    setMobilePreview(getImageUrl(b.mobileImage));
    setFormMode('edit');
  };

  const handleDesktopChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setDesktopFile(file);
      setDesktopPreview(URL.createObjectURL(file));
    }
  };

  const handleMobileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMobileFile(file);
      setMobilePreview(URL.createObjectURL(file));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('heading', heading);
    formData.append('subtitle', subtitle);
    formData.append('ctaText', ctaText);
    formData.append('ctaLink', ctaLink);
    formData.append('displayOrder', displayOrder);
    formData.append('isActive', isActive);

    if (desktopFile) formData.append('bannerDesktop', desktopFile);
    if (mobileFile) formData.append('bannerMobile', mobileFile);

    try {
      let res;
      if (formMode === 'add') {
        res = await api.post('/banners', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await api.put(`/banners/${currentId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (res.data.success) {
        toast.showToast(
          formMode === 'add' ? 'Banner created successfully!' : 'Banner updated successfully!',
          'success'
        );
        setFormMode('list');
        fetchBannersList();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to save homepage banner.', 'error');
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to permanently delete this homepage banner?')) {
      setLoading(true);
      try {
        const res = await api.delete(`/banners/${id}`);
        if (res.data.success) {
          toast.showToast('Banner deleted successfully.', 'success');
          fetchBannersList();
        }
      } catch (err) {
        toast.showToast(err.response?.data?.message || 'Failed to delete banner', 'error');
        setLoading(false);
      }
    }
  };

  if (loading && formMode === 'list' && banners.length === 0) return <Loader size="large" color="gold" />;

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex justify-between items-center border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800">
            {formMode === 'list' ? 'Homepage Banners' : formMode === 'add' ? 'Add Banner' : 'Edit Banner'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">Configure slides shown in customer hero carousels.</p>
        </div>

        {formMode === 'list' ? (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded shadow transition"
          >
            <Plus size={16} /> Add Banner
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {banners.length === 0 ? (
            <p className="text-sm text-gray-500 italic text-center py-10 sm:col-span-2">No banners configured.</p>
          ) : (
            banners.map(b => (
              <div key={b._id} className="bg-white border border-gray-100 rounded-lg overflow-hidden shadow-sm flex flex-col justify-between">
                {/* Banner Thumbnail */}
                <div className="relative aspect-[16/9] bg-gray-50 overflow-hidden">
                  <img
                    src={getImageUrl(b.desktopImage)}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  <div className="absolute top-3 left-3 bg-black/40 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                    Slide #{b.displayOrder}
                  </div>
                  <div className="absolute top-3 right-3 flex gap-1">
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded shadow ${b.isActive ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'}`}>
                      {b.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                {/* Banner Info */}
                <div className="p-4 space-y-2 flex-grow flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="font-playfair font-bold text-gray-800 text-sm line-clamp-1">{b.heading || 'No Heading'}</h3>
                    <p className="text-xs text-gray-500 line-clamp-2">{b.subtitle || 'No Subtitle'}</p>
                    {b.ctaText && (
                      <p className="text-[10px] text-saree-gold font-semibold uppercase tracking-wider">CTA: {b.ctaText} &rarr; {b.ctaLink}</p>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 border-t border-gray-50 pt-3 mt-4">
                    <button
                      onClick={() => handleOpenEdit(b)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-600 hover:text-saree-gold border border-gray-200 rounded px-2.5 py-1.5 transition bg-white"
                    >
                      <Edit2 size={12} /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(b._id)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-saree-maroon hover:text-white hover:bg-saree-maroon border border-saree-maroon/20 rounded px-2.5 py-1.5 transition bg-white"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </div>

              </div>
            ))
          )}
        </div>
      )}

      {/* FORM */}
      {(formMode === 'add' || formMode === 'edit') && (
        <form onSubmit={handleFormSubmit} className="bg-white border border-gray-100 p-8 rounded-lg shadow-sm space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Banner Heading</label>
              <input type="text" placeholder="e.g. Royal Banarasi Silks Collection" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={heading} onChange={(e) => setHeading(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Subtitle / Promo description</label>
              <input type="text" placeholder="e.g. Pure handloom zari weaves at flat 10% off today." className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">CTA Button Label</label>
              <input type="text" placeholder="e.g. Shop Now" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={ctaText} onChange={(e) => setCtaText(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">CTA Button Redirect Link (Route/URL)</label>
              <input type="text" placeholder="e.g. /shop?category=silk-sarees" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={ctaLink} onChange={(e) => setCtaLink(e.target.value)} />
            </div>

            {/* Banner Desktop Image */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Desktop Banner Image (16:9 ratio recommended) *</label>
              <input type="file" accept="image/*" onChange={handleDesktopChange} required={formMode === 'add'} className="text-xs block w-full text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-saree-maroon/15 file:text-saree-maroon hover:file:bg-saree-maroon/25" />
              {desktopPreview && (
                <div className="relative w-48 h-24 border rounded overflow-hidden mt-3">
                  <img src={desktopPreview} className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* Banner Mobile Image */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Mobile Banner Image (4:3 ratio recommended) *</label>
              <input type="file" accept="image/*" onChange={handleMobileChange} required={formMode === 'add'} className="text-xs block w-full text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-saree-maroon/15 file:text-saree-maroon hover:file:bg-saree-maroon/25" />
              {mobilePreview && (
                <div className="relative w-28 h-20 border rounded overflow-hidden mt-3">
                  <img src={mobilePreview} className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Display Order</label>
              <input type="number" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} />
            </div>
          </div>

          <div className="flex gap-4 text-xs font-semibold">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-saree-maroon" />
              Active banner (Visible in slider)
            </label>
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
              Save Banner
            </button>
          </div>
        </form>
      )}

    </div>
  );
};

export default AdminBanners;
