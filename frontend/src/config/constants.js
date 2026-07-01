// Centralised, environment-driven configuration. Nothing hardcoded.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Approval System';

// localStorage keys
export const TOKEN_KEY = 'aps_token';
export const USER_KEY = 'aps_user';
