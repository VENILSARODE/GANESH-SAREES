import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { Plus, Edit2, Trash2, ArrowLeft, Image, X, Search } from 'lucide-react';
import { getImageUrl } from '../../utils/imageHelper';

const AdminCollections = () => {
  const toast = useToast();

  const [collections, setCollections] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [formMode, setFormMode] = useState('list'); // 'list', 'add', 'edit'
  const [currentId, setCurrentId] = useState(null);

  // Inputs
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);

  // File uploads
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');

  const fetchCollectionsData = async () => {
    setLoading(true);
    try {
      const [collRes, prodRes] = await Promise.all([
        api.get('/collections?isActive=all'),
        api.get('/products?limit=100&isActive=all')
      ]);

      if (collRes.data.success) setCollections(collRes.data.collections);
      if (prodRes.data.success) setProducts(prodRes.data.products);
    } catch (err) {
      toast.showToast('Failed to load collections', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCollectionsData();
  }, []);

  // Sync slug
  useEffect(() => {
    if (formMode === 'add') {
      const generatedSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-');
      setSlug(generatedSlug);
    }
  }, [name, formMode]);

  const resetForm = () => {
    setName('');
    setSlug('');
    setDescription('');
    setIsFeatured(false);
    setIsActive(true);
    setDisplayOrder(0);
    setStartDate('');
    setEndDate('');
    setSelectedProducts([]);
    setCoverFile(null);
    setCoverPreview('');
    setBannerFile(null);
    setBannerPreview('');
    setCurrentId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setFormMode('add');
  };

  const handleOpenEdit = (coll) => {
    resetForm();
    setCurrentId(coll._id);
    setName(coll.name);
    setSlug(coll.slug);
    setDescription(coll.description || '');
    setIsFeatured(coll.isFeatured);
    setIsActive(coll.isActive);
    setDisplayOrder(coll.displayOrder || 0);
    setStartDate(coll.startDate ? coll.startDate.split('T')[0] : '');
    setEndDate(coll.endDate ? coll.endDate.split('T')[0] : '');
    
    // Set associated products
    const prodIds = coll.products?.map(p => p._id || p) || [];
    setSelectedProducts(prodIds);

    setCoverPreview(getImageUrl(coll.coverImage));
    setBannerPreview(getImageUrl(coll.bannerImage));
    setFormMode('edit');
  };

  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleBannerChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const handleProductCheckboxChange = (prodId) => {
    setSelectedProducts(prev => {
      if (prev.includes(prodId)) {
        return prev.filter(id => id !== prodId);
      } else {
        return [...prev, prodId];
      }
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('name', name);
    formData.append('slug', slug);
    formData.append('description', description);
    formData.append('isFeatured', isFeatured);
    formData.append('isActive', isActive);
    formData.append('displayOrder', displayOrder);
    if (startDate) formData.append('startDate', startDate);
    if (endDate) formData.append('endDate', endDate);
    formData.append('products', JSON.stringify(selectedProducts));

    if (coverFile) formData.append('collectionCover', coverFile);
    if (bannerFile) formData.append('collectionBanner', bannerFile);

    try {
      let res;
      if (formMode === 'add') {
        res = await api.post('/collections', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await api.put(`/collections/${currentId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (res.data.success) {
        toast.showToast(
          formMode === 'add' ? 'Collection created successfully!' : 'Collection updated successfully!',
          'success'
        );
        setFormMode('list');
        fetchCollectionsData();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to save collection.', 'error');
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this collection? Products will not be deleted.')) {
      setLoading(true);
      try {
        const res = await api.delete(`/collections/${id}`);
        if (res.data.success) {
          toast.showToast('Collection deleted successfully.', 'success');
          fetchCollectionsData();
        }
      } catch (err) {
        toast.showToast(err.response?.data?.message || 'Failed to delete collection', 'error');
        setLoading(false);
      }
    }
  };

  const filteredCollections = collections.filter(coll =>
    coll.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  if (loading && formMode === 'list' && collections.length === 0) return <Loader size="large" color="gold" />;

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex justify-between items-center border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800">
            {formMode === 'list' ? 'Store Collections' : formMode === 'add' ? 'Add Collection' : 'Edit Collection'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">Manage seasonal curations and product listings associations.</p>
        </div>

        {formMode === 'list' ? (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded shadow transition"
          >
            <Plus size={16} /> Add Collection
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
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-lg border border-gray-100 shadow-sm">
            <span className="text-xs font-semibold text-gray-500">Collections Catalog</span>
            <div className="relative max-w-xs w-full">
              <input
                type="text"
                placeholder="Search collection name..."
                className="w-full bg-white border border-gray-200 rounded-full py-2 pl-4 pr-10 text-xs focus:outline-none focus:border-saree-gold"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden">
            {filteredCollections.length === 0 ? (
              <p className="text-sm text-gray-500 italic text-center py-20">No matching collections found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-gray-50 text-xs text-saree-maroon uppercase tracking-wider font-bold">
                    <tr>
                      <th className="px-6 py-4 border-b">Cover Image</th>
                      <th className="px-6 py-4 border-b">Name</th>
                      <th className="px-6 py-4 border-b">Associated Sarees</th>
                      <th className="px-6 py-4 border-b">Featured</th>
                      <th className="px-6 py-4 border-b">Status</th>
                      <th className="px-6 py-4 border-b text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredCollections.map(coll => (
                    <tr key={coll._id} className="hover:bg-saree-cream/10">
                      <td className="px-6 py-4">
                        <img
                          src={getImageUrl(coll.coverImage)}
                          alt=""
                          className="w-16 h-10 object-cover rounded bg-gray-50"
                          onError={(e) => {
                            e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=150&q=80';
                          }}
                        />
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-800">
                        {coll.name}
                        <span className="text-[10px] text-gray-400 block font-normal">{coll.slug}</span>
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-700">{coll.products?.length || 0} Saree(s)</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full ${coll.isFeatured ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-500'}`}>
                          {coll.isFeatured ? 'Featured' : 'Regular'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full ${coll.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                          {coll.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleOpenEdit(coll)}
                            className="p-1.5 text-gray-500 hover:text-saree-gold hover:bg-gray-50 rounded"
                            title="Edit Collection"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(coll._id)}
                            className="p-1.5 text-gray-500 hover:text-saree-maroon hover:bg-gray-50 rounded"
                            title="Delete Collection"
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
        </div>
      )}

      {/* FORM */}
      {(formMode === 'add' || formMode === 'edit') && (
        <form onSubmit={handleFormSubmit} className="bg-white border border-gray-100 p-8 rounded-lg shadow-sm space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Collection Name *</label>
              <input type="text" required placeholder="e.g. Wedding Collection" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Slug *</label>
              <input type="text" required className="w-full bg-gray-50 border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold text-gray-500" value={slug} onChange={(e) => setSlug(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
              <textarea rows={2} placeholder="Description about the collection look-and-feel..." className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            
            {/* Image Files */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Cover Image File</label>
              <input type="file" accept="image/*" onChange={handleCoverChange} className="text-xs block w-full text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-saree-maroon/15 file:text-saree-maroon hover:file:bg-saree-maroon/25" />
              {coverPreview && (
                <div className="relative w-32 h-20 border rounded mt-3 overflow-hidden">
                  <img src={coverPreview} className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Banner Image File</label>
              <input type="file" accept="image/*" onChange={handleBannerChange} className="text-xs block w-full text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-saree-maroon/15 file:text-saree-maroon hover:file:bg-saree-maroon/25" />
              {bannerPreview && (
                <div className="relative w-48 h-20 border rounded mt-3 overflow-hidden">
                  <img src={bannerPreview} className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* Dates */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Start Date (Optional)</label>
              <input type="date" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">End Date (Optional)</label>
              <input type="date" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Display Order</label>
              <input type="number" className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} />
            </div>
          </div>

          {/* Status & Featured Checkboxes */}
          <div className="flex gap-4 text-xs font-semibold">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-saree-maroon" />
              Active collection
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="accent-saree-maroon" />
              Featured on Homepage
            </label>
          </div>

          {/* Products Multi-select checklist */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-saree-gold border-b pb-2">Associate Products to Collection</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-60 overflow-y-auto border border-gray-100 p-4 rounded-lg bg-gray-50">
              {products.map(prod => (
                <label key={prod._id} className="flex items-center gap-2 text-xs font-medium cursor-pointer p-1.5 hover:bg-white rounded transition select-none">
                  <input
                    type="checkbox"
                    checked={selectedProducts.includes(prod._id)}
                    onChange={() => handleProductCheckboxChange(prod._id)}
                    className="accent-saree-maroon"
                  />
                  <span className="truncate">{prod.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Form footer */}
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
              Save Collection
            </button>
          </div>
        </form>
      )}

    </div>
  );
};

export default AdminCollections;
