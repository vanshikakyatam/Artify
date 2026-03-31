import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { listEventCards } from "@/services/events";

export function useEventCards(limit?: number) {
  return useQuery({
    queryKey: [...queryKeys.events.list(), limit ?? "all"],
    queryFn: () => listEventCards(limit ? { limit } : undefined),
  });
}
