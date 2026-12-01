import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const StoreContext = createContext();

export const StoreProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    onlineSellingEnabled: false,
    storeName: 'Ganesh Sarees',
    storeAddress: 'Ganesh Sarees Palace, Main Bazar, Chandni Chowk, New Delhi, 110006, India',
    storePhone: '+91 98765 43210',
    storeEmail: 'support@ganeshsarees.com',
    storeWhatsApp: '+919876543210',
    googleMapsUrl: 'https://maps.google.com/?q=Chandni+Chowk+Delhi'
  });
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      if (res.data && res.data.success && res.data.settings) {
        setSettings(res.data.settings);
      }
    } catch (err) {
      console.error('Failed to fetch store settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const updateStoreSettings = async (newSettings) => {
    try {
      const res = await api.put('/settings', newSettings);
      if (res.data && res.data.success && res.data.settings) {
        setSettings(res.data.settings);
        return { success: true, message: res.data.message, settings: res.data.settings };
      }
      return { success: false, message: res.data?.message || 'Failed to update settings' };
    } catch (err) {
      console.error('Error updating store settings:', err);
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to update store settings'
      };
    }
  };

  const isOnlineSellingEnabled = Boolean(settings?.onlineSellingEnabled);
  const isShowProductPrice = settings?.showProductPrice !== false;

  return (
    <StoreContext.Provider
      value={{
        settings,
        isOnlineSellingEnabled,
        isShowProductPrice,
        loading,
        refreshSettings: fetchSettings,
        updateStoreSettings
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};

export default StoreContext;
