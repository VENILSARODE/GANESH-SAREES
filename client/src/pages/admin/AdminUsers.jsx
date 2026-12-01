import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { useToast } from '../../context/ToastContext';
import {
  Users,
  UserPlus,
  Edit2,
  Trash2,
  Shield,
  Mail,
  Phone,
  X,
  Search,
  CheckCircle,
  Plus
} from 'lucide-react';

const AdminUsers = () => {
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Modals / forms states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('cashier');
  const [formLoading, setFormLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (roleFilter) params.append('role', roleFilter);
      
      const res = await api.get(`/users?${params.toString()}`);
      if (res.data.success) {
        setUsers(res.data.users);
      }
    } catch (err) {
      toast.showToast('Failed to load user list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      toast.showToast('Please fill in all required fields.', 'warning');
      return;
    }

    setFormLoading(true);
    try {
      const res = await api.post('/users', { name, email, password, phone, role });
      if (res.data.success) {
        toast.showToast('Staff member added successfully!', 'success');
        setShowAddModal(false);
        // Reset states
        setName('');
        setEmail('');
        setPassword('');
        setPhone('');
        setRole('cashier');
        fetchUsers();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to add staff member.', 'error');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditOpen = (userItem) => {
    setSelectedUser(userItem);
    setName(userItem.name || '');
    setEmail(userItem.email || '');
    setPhone(userItem.phone || '');
    setRole(userItem.role || 'cashier');
    setPassword('');
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const payload = { name, email, phone, role };
      if (password) payload.password = password;

      const res = await api.put(`/users/${selectedUser._id}`, payload);
      if (res.data.success) {
        toast.showToast('User profile updated successfully!', 'success');
        setShowEditModal(false);
        // Reset states
        setSelectedUser(null);
        setName('');
        setEmail('');
        setPhone('');
        setPassword('');
        fetchUsers();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to update user profile.', 'error');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this staff member? This cannot be undone.')) return;
    try {
      const res = await api.delete(`/users/${id}`);
      if (res.data.success) {
        toast.showToast('User profile deleted successfully', 'success');
        fetchUsers();
      }
    } catch (err) {
      toast.showToast(err.response?.data?.message || 'Failed to delete user profile.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-3xl font-bold font-playfair text-gray-800 flex items-center gap-2">
            <Users className="text-saree-maroon" /> Staff & User Directory
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Manage cashier logins, POS manager credentials, and roles authorization.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal px-5 py-2.5 font-bold text-xs uppercase tracking-wider rounded-lg shadow-md flex items-center gap-1.5 self-start sm:self-auto transition"
        >
          <UserPlus size={15} /> Add Staff Member
        </button>
      </div>

      {/* FILTER & SEARCH PANEL */}
      <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Role Filters */}
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto py-1">
          <button
            onClick={() => setRoleFilter('')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              roleFilter === '' ? 'bg-saree-maroon text-white font-bold' : 'bg-gray-100 hover:bg-gray-200 text-gray-500'
            }`}
          >
            All Roles
          </button>
          <button
            onClick={() => setRoleFilter('admin')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              roleFilter === 'admin' ? 'bg-saree-maroon text-white font-bold' : 'bg-gray-100 hover:bg-gray-200 text-gray-500'
            }`}
          >
            Admins
          </button>
          <button
            onClick={() => setRoleFilter('pos_manager')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              roleFilter === 'pos_manager' ? 'bg-saree-maroon text-white font-bold' : 'bg-gray-100 hover:bg-gray-200 text-gray-500'
            }`}
          >
            POS Managers
          </button>
          <button
            onClick={() => setRoleFilter('cashier')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              roleFilter === 'cashier' ? 'bg-saree-maroon text-white font-bold' : 'bg-gray-100 hover:bg-gray-200 text-gray-500'
            }`}
          >
            Cashiers
          </button>
        </div>

        {/* Text Search form */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-grow md:w-64">
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-saree-gold"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
          <button
            type="submit"
            className="bg-gray-800 hover:bg-saree-gold text-white hover:text-saree-charcoal px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition"
          >
            Search
          </button>
        </form>
      </div>

      {/* STAFF LIST TABLE */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center"><Loader size="large" /></div>
        ) : users.length === 0 ? (
          <div className="p-16 text-center text-gray-400 italic text-xs">
            No registered users found matching the search criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-gray-400 uppercase tracking-wider font-bold text-[10px]">
                  <th className="p-4">Name / Contact</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4 text-center">System Role</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50/50">
                    <td className="p-4 font-bold text-gray-800 text-sm">
                      {item.name}
                    </td>
                    <td className="p-4 text-gray-600">
                      <div className="flex items-center gap-1.5">
                        <Mail size={12} className="text-gray-400" />
                        {item.email}
                      </div>
                    </td>
                    <td className="p-4 text-gray-600">
                      {item.phone ? (
                        <div className="flex items-center gap-1.5">
                          <Phone size={12} className="text-gray-400" />
                          {item.phone}
                        </div>
                      ) : (
                        <span className="text-gray-300 italic">No number</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        item.role === 'admin' 
                          ? 'bg-red-100 text-red-800' 
                          : item.role === 'pos_manager' 
                            ? 'bg-purple-100 text-purple-800' 
                            : item.role === 'cashier' 
                              ? 'bg-emerald-100 text-emerald-800' 
                              : 'bg-gray-100 text-gray-500'
                      }`}>
                        {item.role === 'pos_manager' ? 'POS Manager' : item.role}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-1.5">
                      <button
                        onClick={() => handleEditOpen(item)}
                        className="p-1.5 bg-gray-50 hover:bg-saree-gold/15 text-gray-500 hover:text-saree-gold rounded-lg transition"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(item._id)}
                        className="p-1.5 bg-gray-50 hover:bg-red-50 text-gray-500 hover:text-red-600 rounded-lg transition"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD STAFF MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleAddSubmit} className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus size={16} className="text-saree-gold" /> Add New Staff Member
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-gray-100 rounded text-gray-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ritesh Kumar"
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="cashier@ganeshsarees.com"
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Minimum 6 characters..."
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Phone Number (Optional)</label>
                <input
                  type="text"
                  placeholder="Enter 10-digit mobile..."
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Authorized Role *</label>
                <select
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="cashier">Cashier</option>
                  <option value="pos_manager">POS Manager</option>
                  <option value="admin">System Admin</option>
                </select>
              </div>
            </div>

            <div className="border-t pt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 font-bold uppercase tracking-wider text-[10px] text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={formLoading}
                className="px-5 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded-lg font-bold uppercase tracking-wider text-[10px]"
              >
                {formLoading ? 'Saving...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT STAFF MODAL */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleEditSubmit} className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <Edit2 size={16} className="text-saree-gold" /> Edit User Profile
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedUser(null);
                }}
                className="p-1 hover:bg-gray-100 rounded text-gray-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Reset Password (Optional)</label>
                <input
                  type="password"
                  placeholder="Enter only if you want to reset..."
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Phone Number</label>
                <input
                  type="text"
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Authorized Role</label>
                <select
                  className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded-lg p-2.5 focus:outline-none focus:border-saree-gold"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="cashier">Cashier</option>
                  <option value="pos_manager">POS Manager</option>
                  <option value="admin">System Admin</option>
                  <option value="customer">Customer</option>
                </select>
              </div>
            </div>

            <div className="border-t pt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedUser(null);
                }}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 font-bold uppercase tracking-wider text-[10px] text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={formLoading}
                className="px-5 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded-lg font-bold uppercase tracking-wider text-[10px]"
              >
                {formLoading ? 'Saving...' : 'Update Details'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
