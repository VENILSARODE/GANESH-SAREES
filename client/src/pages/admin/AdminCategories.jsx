import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import { Plus, Edit2, Trash2, ArrowLeft, Image, Search } from 'lucide-react';

const AdminCategories = () => {
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [formMode, setFormMode] = useState('list'); // 'list', 'add', 'edit'
  const [currentId, setCurrentId] = useState(null);
  
  // Inputs
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await api.get('/categories?isActive=all');
      if (res.data.success) {
        setCategories(res.data.categories);
      }
    } catch (err) {
      toast.showToast('Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Sync Slug and default Code from name dynamically
  useEffect(() => {
    if (formMode === 'add') {
      const generatedSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-');
      setSlug(generatedSlug);

      if (!code) {
        const cleanLetters = name.replace(/[^a-zA-Z]/g, '').toUpperCase();
        if (cleanLetters.length >= 3) {
          setCode(cleanLetters.slice(0, 3));
        }
      }
    }
  }, [name, formMode]);

  const resetForm = () => {
    setName('');
    setCode('');
    setSlug('');
    setDescription('');
    setDisplayOrder(0);
    setIsActive(true);
    setImageFile(null);
    setImagePreview('');
    setCurrentId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setFormMode('add');
  };

  const handleOpenEdit = (cat) => {
    resetForm();
    setCurrentId(cat._id);
    setName(cat.name);
    setCode(cat.code || '');
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setDisplayOrder(cat.displayOrder || 0);
    setIsActive(cat.isActive);
    setImagePreview(cat.image);
    setFormMode('edit');
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('name', name);
    formData.append('code', code.trim().toUpperCase());
    formData.append('slug', slug);
    formData.append('description', description);
    formData.append('displayOrder', displayOrder);
    formData.append('isActive', isActive);
    
    if (imageFile) {
      formData.append('categoryImage', imageFile);
    }

    try {
      let res;
      if (formMode === 'add') {
        res = await api.post('/categories', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await api.put(`/categories/${currentId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (res.data.success) {
        toast.showToast(
          formMode === 'add' ? 'Category created successfully!' : 'Category updated successfully!',
          'success'
        );
        setFormMode('list');
        fetchCategories();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to save category details.', 'error');
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this category? Make sure no products are associated with it.')) {
      setLoading(true);
      try {
        const res = await api.delete(`/categories/${id}`);
        if (res.data.success) {
          toast.showToast('Category deleted successfully.', 'success');
          fetchCategories();
        }
      } catch (err) {
        toast.showToast(err.response?.data?.message || 'Failed to delete category', 'error');
        setLoading(false);
      }
    }
  };

  const filteredCategories = categories.filter(cat =>
    cat.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  if (loading && formMode === 'list' && categories.length === 0) return <Loader size="large" color="gold" />;

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex justify-between items-center border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800">
            {formMode === 'list' ? 'Store Categories' : formMode === 'add' ? 'Add Category' : 'Edit Category'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">Manage product categorization structures.</p>
        </div>

        {formMode === 'list' ? (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded shadow transition"
          >
            <Plus size={16} /> Add Category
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
            <span className="text-xs font-semibold text-gray-500">Categories Catalog</span>
            <div className="relative max-w-xs w-full">
              <input
                type="text"
                placeholder="Search category name..."
                className="w-full bg-white border border-gray-200 rounded-full py-2 pl-4 pr-10 text-xs focus:outline-none focus:border-saree-gold"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-lg shadow-sm overflow-hidden">
            {filteredCategories.length === 0 ? (
              <p className="text-sm text-gray-500 italic text-center py-20">No matching categories found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-gray-50 text-xs text-saree-maroon uppercase tracking-wider font-bold">
                    <tr>
                      <th className="px-6 py-4 border-b">Image</th>
                      <th className="px-6 py-4 border-b">Name</th>
                      <th className="px-6 py-4 border-b">Code</th>
                      <th className="px-6 py-4 border-b">Slug</th>
                      <th className="px-6 py-4 border-b">Display Order</th>
                      <th className="px-6 py-4 border-b">Status</th>
                      <th className="px-6 py-4 border-b text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredCategories.map(cat => (
                    <tr key={cat._id} className="hover:bg-saree-cream/10">
                      <td className="px-6 py-4">
                        <img
                          src={cat.image}
                          alt=""
                          className="w-12 h-12 object-cover rounded-full bg-gray-50"
                          onError={(e) => {
                            e.target.src = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=100&q=80';
                          }}
                        />
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-800">{cat.name}</td>
                      <td className="px-6 py-4">
                        <span className="font-mono font-extrabold text-xs bg-saree-maroon/10 text-saree-maroon px-2 py-0.5 rounded border border-saree-maroon/20">
                          {cat.code || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500">{cat.slug}</td>
                      <td className="px-6 py-4 font-semibold text-gray-700">{cat.displayOrder}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full ${cat.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                          {cat.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleOpenEdit(cat)}
                            className="p-1.5 text-gray-500 hover:text-saree-gold hover:bg-gray-50 rounded"
                            title="Edit Category"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(cat._id)}
                            className="p-1.5 text-gray-500 hover:text-saree-maroon hover:bg-gray-50 rounded"
                            title="Delete Category"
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Category Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Silk Sarees"
                className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Category Code (SKU Prefix) *
              </label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="e.g. SLK, BAN, CT"
                className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm font-mono font-bold uppercase focus:outline-none focus:border-saree-gold"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
              <span className="text-[10px] text-gray-400 mt-1 block">Used to generate SKUs (e.g. GS-{code || 'XXX'}-001)</span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Slug *</label>
              <input
                type="text"
                required
                className="w-full bg-gray-50 border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold text-gray-500"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
              <input
                type="text"
                placeholder="Brief description..."
                className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Display Order</label>
              <input
                type="number"
                className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2.5 text-sm focus:outline-none focus:border-saree-gold"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Category Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="text-xs block w-full text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-saree-maroon/15 file:text-saree-maroon hover:file:bg-saree-maroon/25"
              />
              {imagePreview && (
                <div className="relative w-24 h-24 border rounded-full overflow-hidden mt-3 p-1">
                  <img src={imagePreview} className="w-full h-full object-cover rounded-full" />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-saree-maroon"
            />
            <label htmlFor="isActive" className="text-xs text-gray-600 font-semibold cursor-pointer">Active category (Visible on site)</label>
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
              Save Category
            </button>
          </div>
        </form>
      )}

    </div>
  );
};

export default AdminCategories;
