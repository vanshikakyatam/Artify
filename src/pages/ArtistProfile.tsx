import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Eye,
  Globe,
  Instagram,
  Loader2,
  MapPin,
  Palette,
  Twitter,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { ArtworkCard } from "@/components/artwork/ArtworkCard";
import { fetchArtworkStats, type ArtworkStats } from "@/lib/artworkStats";

interface ArtistData {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  cover_image_url: string | null;
  location: string | null;
  website: string | null;
  instagram: string | null;
  twitter: string | null;
  is_verified: boolean | null;
  role: string;
}

interface Artwork {
  id: string;
  title: string;
  image_url: string;
  category: string;
  view_count: number | null;
  stats?: ArtworkStats;
}

export default function ArtistProfile() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { profile: currentUserProfile } = useAuth();

  const [artist, setArtist] = useState<ArtistData | null>(null);
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [totalViews, setTotalViews] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (username) {
      void fetchArtist(username);
    }
  }, [username]);

  const fetchArtist = async (artistUsername: string) => {
    setLoading(true);
    try {
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", artistUsername)
        .single();

      if (profileError || !profileData) {
        setArtist(null);
        return;
      }

      setArtist(profileData);

      const [artworksRes, followersRes] = await Promise.all([
        supabase
          .from("artworks")
          .select("id, title, image_url, category, view_count")
          .eq("artist_id", profileData.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("following_id", profileData.id),
      ]);

      const rows = artworksRes.data || [];
      const statsMap = await fetchArtworkStats(rows.map((row) => row.id));
      setArtworks(
        rows.map((row) => ({
          ...row,
          stats: statsMap.get(row.id) || { likes: 0, comments: 0, views: 0 },
        })),
      );
      setFollowerCount(followersRes.count || 0);
      setTotalViews(
        [...statsMap.values()].reduce((sum, stats) => sum + stats.views, 0),
      );
    } catch (error) {
      console.error("Error fetching artist:", error);
      setArtist(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!artist || !currentUserProfile) return;

    void (async () => {
      const { data } = await supabase
        .from("follows")
        .select("id")
        .eq("follower_id", currentUserProfile.id)
        .eq("following_id", artist.id)
        .maybeSingle();

      setIsFollowing(Boolean(data));
    })();
  }, [artist, currentUserProfile]);

  const toggleFollow = async () => {
    if (!currentUserProfile || !artist) {
      toast.error("Sign in to follow artists");
      return;
    }

    setFollowLoading(true);
    try {
      if (isFollowing) {
        await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUserProfile.id)
          .eq("following_id", artist.id);
        setIsFollowing(false);
        setFollowerCount((count) => Math.max(0, count - 1));
      } else {
        await supabase.from("follows").insert({
          follower_id: currentUserProfile.id,
          following_id: artist.id,
        });
        setIsFollowing(true);
        setFollowerCount((count) => count + 1);
      }
    } catch (error) {
      console.error("Follow error:", error);
      toast.error("Failed to update follow status. Please try again.");
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 text-center">
          <h1 className="text-3xl font-display font-bold mb-4">
            Artist Not Found
          </h1>
          <p className="text-muted-foreground mb-6">
            The artist you&apos;re looking for doesn&apos;t exist.
          </p>
          <Link to="/artists">
            <Button variant="hero">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Browse Artists
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const displayName = artist.display_name || artist.username;
  const isOwnProfile = currentUserProfile?.id === artist.id;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-20">
        <div className="container max-w-5xl mx-auto px-4">
          <Button variant="ghost" className="mb-6 gap-2" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          <div className="relative h-48 sm:h-56 rounded-2xl overflow-hidden bg-gradient-to-r from-primary/20 to-primary/5 border border-border">
            {artist.cover_image_url && (
              <img
                src={artist.cover_image_url}
                alt=""
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <div className="relative -mt-16 px-4 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="relative shrink-0">
                {artist.avatar_url ? (
                  <img
                    src={artist.avatar_url}
                    alt={displayName}
                    className="h-32 w-32 rounded-full object-cover ring-4 ring-background shadow-lg"
                  />
                ) : (
                  <div className="h-32 w-32 rounded-full bg-gradient-to-br from-primary to-amber-500 flex items-center justify-center text-5xl font-display font-bold text-primary-foreground ring-4 ring-background shadow-lg">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                {artist.is_verified && (
                  <div className="absolute bottom-1 right-1 bg-primary rounded-full p-1.5">
                    <BadgeCheck className="h-5 w-5 text-primary-foreground" />
                  </div>
                )}
              </div>

              <div className="flex-1 pb-2">
                <h1 className="text-3xl font-display font-bold flex items-center gap-2">
                  {displayName}
                </h1>
                <p className="text-muted-foreground">@{artist.username}</p>
              </div>

              <div className="pb-2">
                {isOwnProfile ? (
                  <Link to="/profile">
                    <Button variant="outline">Edit Profile</Button>
                  </Link>
                ) : (
                  <Button
                    variant={isFollowing ? "outline" : "hero"}
                    onClick={toggleFollow}
                    disabled={followLoading}
                  >
                    {followLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isFollowing ? (
                      <>
                        <UserMinus className="h-4 w-4 mr-2" />
                        Unfollow
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Follow
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 px-4 sm:px-8 space-y-4">
            {artist.bio && (
              <p className="text-foreground max-w-2xl">{artist.bio}</p>
            )}

            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              {artist.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {artist.location}
                </span>
              )}
              {artist.website && (
                <a
                  href={artist.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <Globe className="h-4 w-4" /> Website
                </a>
              )}
              {artist.instagram && (
                <a
                  href={`https://instagram.com/${artist.instagram.replace("@", "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <Instagram className="h-4 w-4" /> {artist.instagram}
                </a>
              )}
              {artist.twitter && (
                <a
                  href={`https://x.com/${artist.twitter.replace("@", "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <Twitter className="h-4 w-4" /> {artist.twitter}
                </a>
              )}
            </div>

            <div className="flex gap-6 text-sm pt-2">
              <div className="text-center">
                <p className="font-semibold text-lg">{artworks.length}</p>
                <p className="text-muted-foreground flex items-center gap-1">
                  <Palette className="h-3.5 w-3.5" /> Artworks
                </p>
              </div>
              <div className="text-center">
                <p className="font-semibold text-lg">{followerCount}</p>
                <p className="text-muted-foreground flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> Followers
                </p>
              </div>
              <div className="text-center">
                <p className="font-semibold text-lg">{totalViews}</p>
                <p className="text-muted-foreground flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> Views
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 px-4 sm:px-8">
            <h2 className="text-2xl font-display font-bold mb-6">Artworks</h2>
            {artworks.length === 0 ? (
              <div className="text-center py-20 rounded-2xl border border-border bg-card">
                <Palette className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  No artworks published yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {artworks.map((artwork) => (
                  <ArtworkCard
                    key={artwork.id}
                    id={artwork.id}
                    title={artwork.title}
                    imageUrl={artwork.image_url}
                    artistName={displayName}
                    category={artwork.category}
                    likes={artwork.stats?.likes || 0}
                    views={artwork.stats?.views || 0}
                    comments={artwork.stats?.comments || 0}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
