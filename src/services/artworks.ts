import { supabase } from "@/integrations/supabase/client";

export interface ArtworkStats {
  likes: number;
  comments: number;
  views: number;
}

export interface ArtworkListItem {
  id: string;
  title: string;
  image_url: string;
  category: string;
  view_count: number | null;
  artist_id: string;
  artist: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
  stats: ArtworkStats;
}

export async function fetchArtworkStats(artworkIds: string[]) {
  if (artworkIds.length === 0) {
    return new Map<string, ArtworkStats>();
  }

  const [likesRes, commentsRes, viewsRes] = await Promise.all([
    supabase.from("likes").select("artwork_id").in("artwork_id", artworkIds),
    supabase.from("comments").select("artwork_id").in("artwork_id", artworkIds),
    supabase.from("artwork_views").select("artwork_id").in("artwork_id", artworkIds),
  ]);

  if (likesRes.error) throw likesRes.error;
  if (commentsRes.error) throw commentsRes.error;
  if (viewsRes.error) throw viewsRes.error;

  const statsMap = new Map<string, ArtworkStats>();
  for (const artworkId of artworkIds) {
    statsMap.set(artworkId, { likes: 0, comments: 0, views: 0 });
  }

  for (const like of likesRes.data || []) {
    const current = statsMap.get(like.artwork_id);
    if (current) current.likes += 1;
  }

  for (const comment of commentsRes.data || []) {
    const current = statsMap.get(comment.artwork_id);
    if (current) current.comments += 1;
  }

  for (const view of viewsRes.data || []) {
    const current = statsMap.get(view.artwork_id);
    if (current) current.views += 1;
  }

  return statsMap;
}

export async function listArtworks() {
  const { data, error } = await supabase
    .from("artworks")
    .select("id, title, image_url, category, view_count, artist_id")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const rows = data || [];
  if (rows.length === 0) {
    return [] as ArtworkListItem[];
  }

  const artistIds = [...new Set(rows.map((row) => row.artist_id))];
  const [profilesRes, statsMap] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .in("id", artistIds),
    fetchArtworkStats(rows.map((row) => row.id)),
  ]);

  if (profilesRes.error) throw profilesRes.error;

  const profileMap = new Map(
    (profilesRes.data || []).map((profile) => [profile.id, profile]),
  );

  return rows.map((row) => ({
    ...row,
    artist: profileMap.get(row.artist_id) || null,
    stats: statsMap.get(row.id) || { likes: 0, comments: 0, views: 0 },
  })) as ArtworkListItem[];
}

export async function listFeaturedArtworks(limit = 4) {
  const artworks = await listArtworks();
  return artworks.slice(0, limit);
}

export async function listArtworksByArtist(artistId: string) {
  const artworks = await listArtworks();
  return artworks.filter((artwork) => artwork.artist_id === artistId);
}
