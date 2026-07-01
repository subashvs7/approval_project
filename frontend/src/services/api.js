import axios from 'axios';
import { toast } from 'react-toastify';
import { API_BASE_URL, TOKEN_KEY } from '../config/constants';

/**
 * Single shared Axios instance. Attaches the bearer token on every request
 * and normalises error handling for the whole app.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  // Bearer-token auth — no cookies/CSRF, so credentialed requests aren't needed.
  withCredentials: false,
});

// Allow the auth layer to react to a forced logout (401) without circular imports.
let onUnauthorized = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response } = error;

    if (!response) {
      toast.error('Network error. Please check your connection.');
      return Promise.reject(error);
    }

    const { status, data } = response;

    switch (status) {
      case 401:
        // Session expired / invalid token.
        if (onUnauthorized) onUnauthorized();
        break;
      case 403:
        toast.error(data?.message || 'You are not authorised to perform this action.');
        break;
      case 422:
        // Validation errors are surfaced by the form; no global toast.
        break;
      case 429:
        toast.error('Too many attempts. Please try again later.');
        break;
      case 500:
      case 503:
        toast.error(data?.message || 'A server error occurred. Please try again later.');
        break;
      default:
        if (data?.message) toast.error(data.message);
    }

    return Promise.reject(error);
  }
);

/**
 * Helper to extract a flat { field: message } map from a 422 response,
 * for feeding back into react-hook-form.
 */
export const extractValidationErrors = (error) => {
  const errors = error?.response?.data?.errors || {};
  const flat = {};
  Object.keys(errors).forEach((key) => {
    flat[key] = Array.isArray(errors[key]) ? errors[key][0] : errors[key];
  });
  return flat;
};

export default api;
