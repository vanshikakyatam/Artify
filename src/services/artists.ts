import { supabase } from "@/integrations/supabase/client";

export interface ArtistWithStats {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  followers: number;
  artworksCount: number;
  isVerified: boolean;
  createdAt: string;
}

export async function listArtistsWithStats() {
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, bio, is_verified, created_at")
    .eq("role", "artist");

  if (error) throw error;
  if (!profiles || profiles.length === 0) {
    return [] as ArtistWithStats[];
  }

  const artistIds = profiles.map((profile) => profile.id);
  const [followsRes, artworksRes] = await Promise.all([
    supabase.from("follows").select("following_id").in("following_id", artistIds),
    supabase.from("artworks").select("artist_id").in("artist_id", artistIds),
  ]);

  if (followsRes.error) throw followsRes.error;
  if (artworksRes.error) throw artworksRes.error;

  const followerCounts: Record<string, number> = {};
  for (const follow of followsRes.data || []) {
    followerCounts[follow.following_id] = (followerCounts[follow.following_id] || 0) + 1;
  }

  const artworkCounts: Record<string, number> = {};
  for (const artwork of artworksRes.data || []) {
    artworkCounts[artwork.artist_id] = (artworkCounts[artwork.artist_id] || 0) + 1;
  }

  return profiles.map((profile) => ({
    id: profile.id,
    username: profile.username,
    displayName: profile.display_name || profile.username,
    avatarUrl: profile.avatar_url || undefined,
    bio: profile.bio || undefined,
    followers: followerCounts[profile.id] || 0,
    artworksCount: artworkCounts[profile.id] || 0,
    isVerified: profile.is_verified || false,
    createdAt: profile.created_at,
  })) as ArtistWithStats[];
}

export async function listFeaturedArtists(limit = 3) {
  const artists = await listArtistsWithStats();
  return artists
    .sort((a, b) => b.followers - a.followers || b.artworksCount - a.artworksCount)
    .slice(0, limit);
}
