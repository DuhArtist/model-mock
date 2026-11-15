import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  loginResponseSchema,
  meResponseSchema,
  type LoginInput,
  type LoginResponse,
} from '@duhartist/shared';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export function useLoginMutation() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LoginInput): Promise<LoginResponse> => {
      const { data } = await api.post('/auth/login', input);
      return loginResponseSchema.parse(data);
    },
    onSuccess: (data) => {
      setAuth(data.token, data.user);
      queryClient.setQueryData(['auth', 'me'], { user: data.user });
    },
  });
}

export function useMeQuery() {
  const token = useAuthStore((s) => s.token);

  return useQuery({
    queryKey: ['auth', 'me'],
    enabled: Boolean(token),
    queryFn: async () => {
      const { data } = await api.get('/auth/me');
      return meResponseSchema.parse(data);
    },
  });
}

export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const queryClient = useQueryClient();

  return () => {
    clearAuth();
    queryClient.clear();
  };
}