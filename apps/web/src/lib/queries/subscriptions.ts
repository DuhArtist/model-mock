import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fanApi } from '@/lib/fan-api';

export interface SubscriptionTier {
  id: string;
  name: string;
  months: number;
  priceCents: number;
  active: boolean;
  sortOrder: number;
}

export interface FanSubscription {
  id: string;
  tierId: string | null;
  tier: SubscriptionTier | null;
  months: number;
  status: string;
  priceCents: number;
  currentPeriodEnd: string;
}

export function useSubscriptionTiers() {
  return useQuery({
    queryKey: ['subscription-tiers'],
    queryFn: async () => {
      const { data } = await fanApi.get<{ tiers: SubscriptionTier[] }>('/subscriptions/tiers');
      return data.tiers;
    },
  });
}

export function useMySubscription() {
  return useQuery({
    queryKey: ['my-subscription'],
    queryFn: async () => {
      const { data } = await fanApi.get<{ subscription: FanSubscription | null }>('/subscriptions/me');
      return data.subscription;
    },
  });
}

export function useCreateSubscriptionCheckout() {
  return useMutation({
    mutationFn: async (tierId: string) => {
      const { data } = await fanApi.post<{ url: string }>('/subscriptions/create-checkout', { tierId });
      return data;
    },
    onSuccess: (data) => {
      window.location.href = data.url;
    },
  });
}

export function useClaimFreeSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await fanApi.post<{ subscription: FanSubscription }>('/subscriptions/claim-free');
      return data.subscription;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-subscription'] });
    },
  });
}

export function useCancelSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await fanApi.post('/subscriptions/cancel');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-subscription'] });
    },
  });
}