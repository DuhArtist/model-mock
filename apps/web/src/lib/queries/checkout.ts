import { useMutation } from '@tanstack/react-query';
import {
  checkoutResponseSchema,
  type CheckoutRequest,
  type CheckoutResponse,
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