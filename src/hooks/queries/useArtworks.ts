import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { listArtworks, listArtworksByArtist, listFeaturedArtworks } from "@/services/artworks";

export function useArtworkList() {
  return useQuery({
    queryKey: queryKeys.artworks.list(),
    queryFn: listArtworks,
  });
}

export function useFeaturedArtworks(limit = 4) {
  return useQuery({
    queryKey: [...queryKeys.artworks.featured(), limit],
    queryFn: () => listFeaturedArtworks(limit),
  });
}

export function useArtistArtworks(artistId?: string) {
  return useQuery({
    queryKey: artistId ? queryKeys.artworks.byArtist(artistId) : queryKeys.artworks.byArtist("missing"),
    queryFn: () => listArtworksByArtist(artistId!),
    enabled: Boolean(artistId),
  });
}
