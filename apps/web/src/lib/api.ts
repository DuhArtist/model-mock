import axios from 'axios';
import { useAuthStore } from '@/stores/auth.store';

const baseURL =
  (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '') + '/api';

export const api = axios.create({
  baseURL,
  // No default Content-Type — axios infers it per request:
  //   - plain object body → application/json
  //   - FormData body → multipart/form-data (browser sets boundary)
  //   - no body → no Content-Type header
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().clearAuth();
    }
    return Promise.reject(error);
  },
);