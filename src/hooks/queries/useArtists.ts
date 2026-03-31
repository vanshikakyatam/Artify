import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { listArtistsWithStats, listFeaturedArtists } from "@/services/artists";

export function useArtists() {
  return useQuery({
    queryKey: queryKeys.artists.list(),
    queryFn: listArtistsWithStats,
  });
}

export function useFeaturedArtists(limit = 3) {
  return useQuery({
    queryKey: [...queryKeys.artists.featured(), limit],
    queryFn: () => listFeaturedArtists(limit),
  });
}
