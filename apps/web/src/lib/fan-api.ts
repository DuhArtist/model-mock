import axios from 'axios';
import { useFanAuthStore } from '@/stores/fan-auth.store';

const baseURL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '') + '/api';

export const fanApi = axios.create({ baseURL });

fanApi.interceptors.request.use((config) => {
  const token = useFanAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

fanApi.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      useFanAuthStore.getState().clearFanAuth();
    }
    return Promise.reject(err);
  },
);