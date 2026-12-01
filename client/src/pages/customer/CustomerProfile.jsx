import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Loader from '../../components/common/Loader';
import { User, MapPin, Key, Plus, Trash2, Edit2, ShieldCheck } from 'lucide-react';

const CustomerProfile = () => {
  const { user, loading, updateProfile, addAddress, updateAddress, deleteAddress } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Profile Edit fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Password fields
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Address Dialog fields
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null); // null if adding new address
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [country, setCountry] = useState('India');
  const [isDefault, setIsDefault] = useState(false);

  const [profileLoading, setProfileLoading] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      toast.showToast('Please login to view profile', 'warning');
      navigate('/login?redirect=profile');
      return;
    }
    // Set fields
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone || '');
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email) {
      toast.showToast('Name and email are required', 'warning');
      return;
    }
    setProfileLoading(true);
    const res = await updateProfile({ name, email, phone });
    if (res.success) {
      toast.showToast('Profile updated successfully!', 'success');
    } else {
      toast.showToast(res.message, 'error');
    }
    setProfileLoading(false);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!password) {
      toast.showToast('Please enter a password', 'warning');
      return;
    }
    if (password !== confirmPassword) {
      toast.showToast('Passwords do not match', 'warning');
      return;
    }
    setProfileLoading(true);
    const res = await updateProfile({ password });
    if (res.success) {
      toast.showToast('Password updated successfully!', 'success');
      setPassword('');
      setConfirmPassword('');
    } else {
      toast.showToast(res.message, 'error');
    }
    setProfileLoading(false);
  };

  // Address CRUD triggers
  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setStreet('');
    setCity('');
    setState('');
    setPinCode('');
    setIsDefault(false);
    setAddressModalOpen(true);
  };

  const handleOpenEditAddress = (addr) => {
    setEditingAddressId(addr._id);
    setStreet(addr.street);
    setCity(addr.city);
    setState(addr.state);
    setPinCode(addr.pinCode);
    setIsDefault(addr.isDefault);
    setAddressModalOpen(true);
  };

  const handleAddressSubmit = async (e) => {
    e.preventDefault();
    if (!street || !city || !state || !pinCode) {
      toast.showToast('Please fill all address fields', 'warning');
      return;
    }

    setAddressLoading(true);
    let res;

    if (editingAddressId) {
      // Edit
      res = await updateAddress(editingAddressId, { street, city, state, pinCode, country, isDefault });
    } else {
      // Add
      res = await addAddress({ street, city, state, pinCode, country, isDefault });
    }

    if (res.success) {
      toast.showToast(
        editingAddressId ? 'Address updated successfully!' : 'Address added successfully!',
        'success'
      );
      setAddressModalOpen(false);
    } else {
      toast.showToast(res.message, 'error');
    }
    setAddressLoading(false);
  };

  const handleDeleteAddress = async (id) => {
    if (window.confirm('Are you sure you want to delete this address?')) {
      const res = await deleteAddress(id);
      if (res.success) {
        toast.showToast('Address deleted successfully.', 'success');
      } else {
        toast.showToast(res.message, 'error');
      }
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <h1 className="text-3xl font-bold font-playfair text-saree-charcoal mb-4">My Account</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* Left Grid: Profile Edit & Password Update */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* 1. PERSONAL INFORMATION */}
          <div className="bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-saree-charcoal border-b border-gray-100 pb-3 flex items-center gap-1.5">
              <User size={20} className="text-saree-maroon" /> Personal Profile
            </h2>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address</label>
                  <input
                    type="email"
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={profileLoading}
                className="px-6 py-2.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal text-xs font-semibold uppercase tracking-wider rounded shadow transition duration-300 disabled:opacity-50"
              >
                {profileLoading ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </div>

          {/* 2. PASSWORD UPDATE */}
          <div className="bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-saree-charcoal border-b border-gray-100 pb-3 flex items-center gap-1.5">
              <Key size={20} className="text-saree-maroon" /> Change Password
            </h2>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">New Password</label>
                  <input
                    type="password"
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    className="w-full bg-[#FFFDF9] border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={profileLoading}
                className="px-6 py-2.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal text-xs font-semibold uppercase tracking-wider rounded shadow transition duration-300 disabled:opacity-50"
              >
                {profileLoading ? 'Updating...' : 'Change Password'}
              </button>
            </form>
          </div>

        </div>

        {/* Right Grid: Addresses list */}
        <div className="space-y-6">
          <div className="bg-white border border-saree-goldLight/20 p-6 rounded-lg shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-saree-charcoal flex items-center gap-1.5">
                <MapPin size={20} className="text-saree-maroon" /> Shipping Addresses
              </h2>
              <button
                onClick={handleOpenAddAddress}
                className="p-1 bg-saree-maroon/5 hover:bg-saree-maroon text-saree-maroon hover:text-white rounded border border-saree-maroon/20 transition-colors"
                title="Add address"
              >
                <Plus size={16} />
              </button>
            </div>

            {/* List addresses */}
            <div className="space-y-4">
              {user.addresses && user.addresses.length > 0 ? (
                user.addresses.map((addr) => (
                  <div key={addr._id} className="border border-gray-100 p-4 rounded-lg space-y-3 relative group">
                    <div className="text-xs text-gray-600 space-y-1 pr-12">
                      <p className="font-bold text-gray-800 flex items-center gap-1.5">
                        Shipping Address {addr.isDefault && <span className="bg-saree-gold/20 text-saree-gold text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">Default</span>}
                      </p>
                      <p className="leading-relaxed">{addr.street}</p>
                      <p>{addr.city}, {addr.state} - {addr.pinCode}</p>
                      <p>{addr.country}</p>
                    </div>

                    {/* Edit/Delete overlay buttons */}
                    <div className="absolute top-4 right-4 flex gap-1 items-center opacity-70 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleOpenEditAddress(addr)}
                        className="p-1.5 text-gray-500 hover:text-saree-gold hover:bg-gray-50 rounded"
                        title="Edit Address"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteAddress(addr._id)}
                        className="p-1.5 text-gray-500 hover:text-saree-maroon hover:bg-gray-50 rounded"
                        title="Delete Address"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-400 italic text-center py-6">No shipping addresses saved. Add one now!</p>
              )}
            </div>

          </div>
        </div>

      </div>

      {/* Address Form Dialog modal */}
      {addressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setAddressModalOpen(false)}></div>
          
          <div className="relative bg-[#FFFDF9] rounded-lg shadow-xl max-w-md w-full z-10 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-saree-maroon text-white p-5">
              <h3 className="font-playfair text-base sm:text-lg font-bold">
                {editingAddressId ? 'Edit Shipping Address' : 'Add New Address'}
              </h3>
            </div>

            {/* Modal Body form */}
            <form onSubmit={handleAddressSubmit}>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Street Address</label>
                  <input
                    type="text"
                    className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">City</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">State</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Pin Code</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      required
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Country</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-saree-goldLight rounded p-2 text-sm focus:outline-none focus:border-saree-gold"
                      value={country}
                      readOnly
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="modalDefault"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />
                  <label htmlFor="modalDefault" className="text-xs text-gray-600">Set as default shipping address</label>
                </div>
              </div>

              {/* Modal footer */}
              <div className="bg-gray-50 px-5 py-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(false)}
                  className="px-4 py-2 border rounded text-xs uppercase font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addressLoading}
                  className="px-4 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded text-xs uppercase font-semibold shadow transition disabled:opacity-50"
                >
                  {addressLoading ? 'Saving...' : 'Save Address'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};

export default CustomerProfile;
