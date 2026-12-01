import axios from 'axios';

const OFFICIAL_PRODUCTION_BACKEND = 'https://ganeshsarees-backend.onrender.com/api';
const OFFICIAL_DEVELOPMENT_BACKEND = 'http://localhost:5000/api';

/**
 * Strict Environment-Aware API URL Resolver.
 * In production (Vercel builds), guarantees that if VITE_API_URL is missing or empty,
 * it safely defaults to the live Render backend URL and NEVER connects to localhost.
 */
const getBaseApiUrl = () => {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim();

  let targetUrl = envUrl;

  if (!targetUrl) {
    if (import.meta.env.PROD) {
      targetUrl = OFFICIAL_PRODUCTION_BACKEND;
    } else {
      targetUrl = OFFICIAL_DEVELOPMENT_BACKEND;
    }
  }

  const cleanUrl = targetUrl.replace(/\/+$/, '');
  if (!cleanUrl.endsWith('/api')) {
    return `${cleanUrl}/api`;
  }
  return cleanUrl;
};

const api = axios.create({
  baseURL: getBaseApiUrl(),
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ganesh_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// Response interceptor to log API failures clearly in browser console
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response ? error.response.status : 'NETWORK_ERROR';
    const message = error.response?.data?.message || error.message;
    console.error(`[API Response Error] ${status} - ${error.config?.method?.toUpperCase()} ${error.config?.url}:`, message);
    return Promise.reject(error);
  }
);

export default api;
