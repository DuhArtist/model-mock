import { useMutation, useQuery } from '@tanstack/react-query';
import {
  checkoutResponseSchema,
  checkoutConfigSchema,
  type CheckoutRequest,
  type CheckoutResponse,
  type CheckoutConfig,
} from '@duhartist/shared';
import { api } from '@/lib/api';

export function useCreateCheckoutSession() {
  return useMutation<CheckoutResponse, Error, CheckoutRequest>({
    mutationFn: async (payload) => {
      const res = await api.post('/checkout/create-session', payload);
      return checkoutResponseSchema.parse(res.data);
    },
  });
}

export function useCheckoutConfig() {
  return useQuery<CheckoutConfig>({
    queryKey: ['checkout', 'config'],
    queryFn: async () => {
      const res = await api.get('/checkout/config');
      return checkoutConfigSchema.parse(res.data);
    },
    staleTime: 5 * 60 * 1000, // constants change rarely
  });
}