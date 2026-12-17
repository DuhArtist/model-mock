import { useQuery } from '@tanstack/react-query';
import { hueBarsResponseSchema, type HueBarsResponse } from '@duhartist/shared';
import { api } from '@/lib/api';

/**
 * Fetch the list of available hue bar filenames.
 * Long staleTime — the folder rarely changes, and we want this cached for
 * the whole session so page navigation doesn't refetch.
 */
export function useHueBars() {
  return useQuery<HueBarsResponse>({
    queryKey: ['hue-bars'],
    queryFn: async () => {
      const res = await api.get('/hue-bars');
      return hueBarsResponseSchema.parse(res.data);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
  });
}