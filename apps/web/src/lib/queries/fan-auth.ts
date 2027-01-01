import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fanApi } from '@/lib/fan-api';
import { useFanAuthStore } from '@/stores/fan-auth.store';
import type { FanAuthResponse } from '@duhartist/shared';

export function useFanMe() {
  const token = useFanAuthStore((s) => s.token);
  return useQuery({
    queryKey: ['fan-me'],
    enabled: !!token,
    queryFn: async () => {
      const { data } = await fanApi.get<{ fan: FanAuthResponse['fan'] }>('/fan-auth/me');
      return data.fan;
    },
  });
}

export function useRequestMagicLink() {
  return useMutation({
    mutationFn: async (email: string) => {
      await fanApi.post('/fan-auth/magic-link', { email });
    },
  });
}

export function useVerifyMagicLink() {
  const setFanAuth = useFanAuthStore((s) => s.setFanAuth);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (token: string) => {
      const { data } = await fanApi.post<FanAuthResponse>('/fan-auth/magic-verify', { token });
      return data;
    },
    onSuccess: (data) => {
      setFanAuth(data.token, data.fan);
      qc.invalidateQueries({ queryKey: ['fan-me'] });
    },
  });
}

export function useFanRegister() {
  const setFanAuth = useFanAuthStore((s) => s.setFanAuth);
  return useMutation({
    mutationFn: async (input: { email: string; password: string; name?: string }) => {
      const { data } = await fanApi.post<FanAuthResponse>('/fan-auth/register', input);
      return data;
    },
    onSuccess: (data) => setFanAuth(data.token, data.fan),
  });
}

export function useFanLogin() {
  const setFanAuth = useFanAuthStore((s) => s.setFanAuth);
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const { data } = await fanApi.post<FanAuthResponse>('/fan-auth/login', input);
      return data;
    },
    onSuccess: (data) => setFanAuth(data.token, data.fan),
  });
}