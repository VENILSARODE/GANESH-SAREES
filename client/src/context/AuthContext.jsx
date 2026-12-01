import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load user profile on mount if token exists
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('ganesh_token');
      if (token) {
        try {
          const res = await api.get('/auth/profile');
          if (res.data.success) {
            setUser(res.data);
          } else {
            logout();
          }
        } catch (err) {
          console.error('Failed to load user profile', err);
          logout();
        }
      }
      setLoading(false);
    };

    fetchUser();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('ganesh_token', res.data.token);
        setUser(res.data);
        setLoading(false);
        return { success: true, user: res.data };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      setError(msg);
      setLoading(false);
      return { success: false, message: msg };
    }
  };

  const register = async ({ name, email, password, phone, role, adminRegisterKey }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/register', { name, email, password, phone, role, adminRegisterKey });
      if (res.data.success) {
        localStorage.setItem('ganesh_token', res.data.token);
        setUser(res.data);
        setLoading(false);
        return { success: true, user: res.data };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      setError(msg);
      setLoading(false);
      return { success: false, message: msg };
    }
  };

  const logout = () => {
    localStorage.removeItem('ganesh_token');
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    setLoading(true);
    try {
      const res = await api.put('/auth/profile', profileData);
      if (res.data.success) {
        setUser(prev => ({
          ...prev,
          name: res.data.name,
          email: res.data.email,
          phone: res.data.phone
        }));
        if (res.data.token) {
          localStorage.setItem('ganesh_token', res.data.token);
        }
        setLoading(false);
        return { success: true };
      }
    } catch (err) {
      setLoading(false);
      return { success: false, message: err.response?.data?.message || 'Failed to update profile' };
    }
  };

  const addAddress = async (addressData) => {
    try {
      const res = await api.post('/auth/addresses', addressData);
      if (res.data.success) {
        setUser(prev => ({ ...prev, addresses: res.data.addresses }));
        return { success: true };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to add address' };
    }
  };

  const updateAddress = async (id, addressData) => {
    try {
      const res = await api.put(`/auth/addresses/${id}`, addressData);
      if (res.data.success) {
        setUser(prev => ({ ...prev, addresses: res.data.addresses }));
        return { success: true };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to update address' };
    }
  };

  const deleteAddress = async (id) => {
    try {
      const res = await api.delete(`/auth/addresses/${id}`);
      if (res.data.success) {
        setUser(prev => ({ ...prev, addresses: res.data.addresses }));
        return { success: true };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to delete address' };
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      error,
      login,
      register,
      logout,
      updateProfile,
      addAddress,
      updateAddress,
      deleteAddress
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
