import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  orderListResponseSchema,
  orderWithItemsSchema,
  orderUpdateSchema,
  type OrderListQuery,
  type OrderListResponse,
  type OrderWithItems,
  type OrderUpdate,
  type Order,
} from '@duhartist/shared';
import { api } from '@/lib/api';

const ORDERS_KEY = ['orders'] as const;

export function useOrders(query: Partial<OrderListQuery> = {}) {
  const params = {
    page: query.page ?? 1,
    limit: query.limit ?? 20,
    ...(query.status ? { status: query.status } : {}),
    ...(query.search ? { search: query.search } : {}),
  };

  return useQuery<OrderListResponse>({
    queryKey: [...ORDERS_KEY, params],
    queryFn: async () => {
      const res = await api.get('/orders', { params });
      return orderListResponseSchema.parse(res.data);
    },
  });
}

export function useOrder(id: string | undefined) {
  return useQuery<{ order: OrderWithItems }>({
    queryKey: [...ORDERS_KEY, 'detail', id],
    enabled: !!id,
    queryFn: async () => {
      const res = await api.get(`/orders/${id}`);
      const parsed = orderWithItemsSchema.safeParse(res.data?.order);
      if (!parsed.success) {
        throw new Error('Invalid order response shape');
      }
      return { order: parsed.data };
    },
  });
}

export function useUpdateOrder(id: string) {
  const qc = useQueryClient();
  return useMutation<Order, Error, OrderUpdate>({
    mutationFn: async (input) => {
      // Validate before sending so the wire matches schema exactly.
      orderUpdateSchema.parse(input);
      const res = await api.patch(`/orders/${id}`, input);
      return res.data.order as Order;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ORDERS_KEY });
    },
  });
}

export function useDeleteOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/orders/${id}`);
      return id;
    },
    onSuccess: (id) => {
      qc.removeQueries({ queryKey: ['orders', 'detail', id] });
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}