import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Camera,
  Eye,
  Globe,
  Instagram,
  Loader2,
  MapPin,
  Palette,
  Save,
  Twitter,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArtworkCard } from "@/components/artwork/ArtworkCard";
import { fetchArtworkStats, type ArtworkStats } from "@/lib/artworkStats";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface Artwork {
  id: string;
  title: string;
  image_url: string;
  category: string;
  view_count: number | null;
  stats?: ArtworkStats;
}

interface EventInvitation {
  id: string;
  status: string;
  created_at: string;
  event: {
    id: string;
    title: string;
    event_date: string;
    location: string | null;
  } | null;
  inviter: {
    id: string;
    username: string;
    display_name: string | null;
  } | null;
}

interface FollowedArtist {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
}

const AVATARS_BUCKET = "avatars";

export default function Profile() {
  const { user, profile, loading: authLoading, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [instagram, setInstagram] = useState("");
  const [twitter, setTwitter] = useState("");
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [artworksLoading, setArtworksLoading] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followingArtists, setFollowingArtists] = useState<FollowedArtist[]>([]);
  const [totalViews, setTotalViews] = useState(0);
  const [invitations, setInvitations] = useState<EventInvitation[]>([]);
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [respondingInvitationId, setRespondingInvitationId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name || "");
      setBio(profile.bio || "");
      setLocation(profile.location || "");
      setWebsite(profile.website || "");
      setInstagram(profile.instagram || "");
      setTwitter(profile.twitter || "");
      void fetchArtworks(profile.id);
      void fetchStats(profile.id);
      void fetchFollowing(profile.id);
      if (profile.role === "artist") {
        void fetchInvitations(profile.id);
      }
    }
  }, [profile]);

  const fetchArtworks = async (profileId: string) => {
    setArtworksLoading(true);
    try {
      const { data, error } = await supabase
        .from("artworks")
        .select("id, title, image_url, category, view_count")
        .eq("artist_id", profileId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      const rows = data || [];
      const statsMap = await fetchArtworkStats(rows.map((row) => row.id));
      setArtworks(
        rows.map((row) => ({
          ...row,
          stats: statsMap.get(row.id) || { likes: 0, comments: 0, views: 0 },
        })),
      );
    } catch (error) {
      console.error("Error fetching artworks:", error);
    } finally {
      setArtworksLoading(false);
    }
  };

  const fetchStats = async (profileId: string) => {
    try {
      const { count } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("following_id", profileId);
      setFollowerCount(count || 0);

      const { data: artistArtworks } = await supabase
        .from("artworks")
        .select("id")
        .eq("artist_id", profileId);

      const artworkIds = (artistArtworks || []).map((artwork) => artwork.id);
      const statsMap = await fetchArtworkStats(artworkIds);
      setTotalViews(
        [...statsMap.values()].reduce((sum, stats) => sum + stats.views, 0),
      );
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const fetchFollowing = async (profileId: string) => {
    try {
      const { data: followRows, error: followError } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", profileId);

      if (followError) throw followError;

      const followingIds = [...new Set((followRows || []).map((row) => row.following_id))];
      setFollowingCount(followingIds.length);

      if (followingIds.length === 0) {
        setFollowingArtists([]);
        return;
      }

      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url, role")
        .in("id", followingIds)
        .eq("role", "artist");

      if (profilesError) throw profilesError;

      setFollowingArtists((profilesData || []).map((artist) => ({
        id: artist.id,
        username: artist.username,
        display_name: artist.display_name,
        avatar_url: artist.avatar_url,
      })));
    } catch (error) {
      console.error("Error fetching following artists:", error);
      setFollowingCount(0);
      setFollowingArtists([]);
    }
  };

  const fetchInvitations = async (profileId: string) => {
    setInvitationsLoading(true);
    try {
      const { data: invitationRows, error: invitationsError } = await supabase
        .from("event_invitations")
        .select("id, status, created_at, event_id, invited_by_artist_id")
        .eq("invited_artist_id", profileId)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (invitationsError) throw invitationsError;

      const rows = invitationRows || [];
      if (rows.length === 0) {
        setInvitations([]);
        return;
      }

      const eventIds = [...new Set(rows.map((row) => row.event_id))];
      const inviterIds = [...new Set(rows.map((row) => row.invited_by_artist_id))];

      const [eventsRes, invitersRes] = await Promise.all([
        supabase
          .from("events")
          .select("id, title, event_date, location")
          .in("id", eventIds),
        supabase
          .from("profiles")
          .select("id, username, display_name")
          .in("id", inviterIds),
      ]);

      if (eventsRes.error) throw eventsRes.error;
      if (invitersRes.error) throw invitersRes.error;

      const eventsMap = new Map((eventsRes.data || []).map((item) => [item.id, item]));
      const invitersMap = new Map((invitersRes.data || []).map((item) => [item.id, item]));

      setInvitations(
        rows.map((row) => ({
          id: row.id,
          status: row.status,
          created_at: row.created_at,
          event: eventsMap.get(row.event_id) || null,
          inviter: invitersMap.get(row.invited_by_artist_id) || null,
        })),
      );
    } catch (error) {
      console.error("Error fetching event invitations:", error);
      setInvitations([]);
    } finally {
      setInvitationsLoading(false);
    }
  };

  const respondToInvitation = async (invitation: EventInvitation, status: "accepted" | "declined") => {
    if (!invitation.event) return;

    setRespondingInvitationId(invitation.id);
    try {
      const { error: invitationError } = await supabase
        .from("event_invitations")
        .update({ status })
        .eq("id", invitation.id);

      if (invitationError) throw invitationError;

      setInvitations((current) => current.filter((item) => item.id !== invitation.id));
      toast.success(status === "accepted" ? "Invitation accepted" : "Invitation declined");
    } catch (error) {
      console.error("Error responding to invitation:", error);
      toast.error("Failed to respond to the invitation. Please try again.");
    } finally {
      setRespondingInvitationId(null);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Avatar must be less than 5MB");
      return;
    }

    setAvatarUploading(true);
    try {
      const fileExt = file.name.split(".").pop() || "jpg";
      const safeFileName = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-zA-Z0-9-_]/g, "-")
        .toLowerCase();
      const filePath = `${user.id}/${safeFileName}-${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(AVATARS_BUCKET)
        .upload(filePath, file);

      if (uploadError) {
        const uploadErrorMeta = uploadError as { details?: string; hint?: string; statusCode?: string };
        console.error("Avatar upload failed:", {
          message: uploadError.message,
          details: uploadErrorMeta.details,
          hint: uploadErrorMeta.hint,
          statusCode: uploadErrorMeta.statusCode,
          filePath,
          bucket: AVATARS_BUCKET,
        });
        toast.error(
          uploadError.message.includes("Bucket")
            ? "Profile image upload failed because the Supabase storage bucket is missing or misconfigured."
            : "Profile image upload failed. Please check the file and your storage permissions, then try again.",
        );
        return;
      }

      const { data: urlData } = supabase.storage
        .from(AVATARS_BUCKET)
        .getPublicUrl(filePath);

      await updateProfile({ avatar_url: urlData.publicUrl });
    } catch (error) {
      console.error("Avatar upload error:", error);
      toast.error("Profile image upload failed before it could finish. Please try again.");
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        display_name: displayName.trim() || null,
        bio: bio.trim() || null,
        location: location.trim() || null,
        website: website.trim() || null,
        instagram: instagram.trim() || null,
        twitter: twitter.trim() || null,
      });
    } catch (error) {
      console.error("Profile save error:", error);
      toast.error("Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 text-center">
          <h1 className="text-3xl font-display font-bold mb-4">
            Sign In Required
          </h1>
          <p className="text-muted-foreground mb-6">
            Sign in to view your profile.
          </p>
          <Button variant="hero" onClick={() => navigate("/login")}>
            Sign In
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-20">
        <div className="container max-w-4xl mx-auto px-4">
          <div className="relative mb-10">
            <div className="h-40 rounded-2xl bg-gradient-to-r from-primary/20 to-primary/5 border border-border" />

            <div className="absolute -bottom-12 left-8">
              <div className="relative group">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.display_name || profile.username}
                    className="h-28 w-28 rounded-full object-cover ring-4 ring-background shadow-lg"
                  />
                ) : (
                  <div className="h-28 w-28 rounded-full bg-gradient-to-br from-primary to-amber-500 flex items-center justify-center text-4xl font-display font-bold text-primary-foreground ring-4 ring-background shadow-lg">
                    {(profile.display_name || profile.username).charAt(0).toUpperCase()}
                  </div>
                )}
                <label className="absolute inset-0 flex items-center justify-center rounded-full bg-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  {avatarUploading ? (
                    <Loader2 className="h-6 w-6 text-background animate-spin" />
                  ) : (
                    <Camera className="h-6 w-6 text-background" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                    disabled={avatarUploading}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="mt-14 mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-display font-bold">
                {profile.display_name || profile.username}
              </h1>
              <p className="text-muted-foreground">@{profile.username}</p>
              {profile.bio ? (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/80">
                  {profile.bio}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-3 text-sm text-muted-foreground">
                {profile.location ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {profile.location}
                  </span>
                ) : null}
                {profile.website ? (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 hover:text-primary transition-colors"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Website
                  </a>
                ) : null}
                {profile.instagram ? (
                  <a
                    href={`https://instagram.com/${profile.instagram.replace("@", "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 hover:text-primary transition-colors"
                  >
                    <Instagram className="h-3.5 w-3.5" />
                    {profile.instagram}
                  </a>
                ) : null}
                {profile.twitter ? (
                  <a
                    href={`https://x.com/${profile.twitter.replace("@", "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 hover:text-primary transition-colors"
                  >
                    <Twitter className="h-3.5 w-3.5" />
                    {profile.twitter}
                  </a>
                ) : null}
              </div>
            </div>
            {profile.role === "artist" && (
              <div className="flex gap-6 text-sm">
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
            )}
          </div>

          <div className="mb-8 flex flex-wrap items-center gap-3">
            <Button variant="hero" onClick={() => setShowEditProfile((current) => !current)}>
              {showEditProfile ? "Close Edit Profile" : "Edit Profile"}
            </Button>
          </div>

          {showEditProfile && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="text-2xl font-display">Edit Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSave} className="space-y-6">
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="displayName" className="mb-2 block">
                        Display Name
                      </Label>
                      <Input
                        id="displayName"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Your name"
                        maxLength={100}
                      />
                    </div>
                    <div>
                      <Label className="mb-2 block text-muted-foreground">
                        Username
                      </Label>
                      <Input
                        value={profile.username}
                        disabled
                        className="opacity-60"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="bio" className="mb-2 block">
                      Bio
                    </Label>
                    <Textarea
                      id="bio"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Tell us about yourself and your art..."
                      rows={4}
                      maxLength={500}
                    />
                  </div>

                  <div>
                    <Label htmlFor="location" className="mb-2 block">
                      <MapPin className="inline h-4 w-4 mr-1" />
                      Location
                    </Label>
                    <Input
                      id="location"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="City, Country"
                      maxLength={100}
                    />
                  </div>

                  <h3 className="font-display font-semibold text-lg pt-2">
                    Social Links
                  </h3>
                  <div className="grid gap-6 sm:grid-cols-3">
                    <div>
                      <Label htmlFor="website" className="mb-2 block">
                        <Globe className="inline h-4 w-4 mr-1" />
                        Website
                      </Label>
                      <Input
                        id="website"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div>
                      <Label htmlFor="instagram" className="mb-2 block">
                        <Instagram className="inline h-4 w-4 mr-1" />
                        Instagram
                      </Label>
                      <Input
                        id="instagram"
                        value={instagram}
                        onChange={(e) => setInstagram(e.target.value)}
                        placeholder="@handle"
                      />
                    </div>
                    <div>
                      <Label htmlFor="twitter" className="mb-2 block">
                        <Twitter className="inline h-4 w-4 mr-1" />
                        Twitter / X
                      </Label>
                      <Input
                        id="twitter"
                        value={twitter}
                        onChange={(e) => setTwitter(e.target.value)}
                        placeholder="@handle"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="hero"
                    size="lg"
                    disabled={saving}
                    className="w-full sm:w-auto"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {profile.role === "collector" && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="text-2xl font-display">Following</CardTitle>
                <CardDescription>
                  Artists this collector follows on ARTIFY.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded-full bg-primary/10 px-4 py-2 text-sm text-primary font-medium">
                    {followingCount} following
                  </div>
                  <div className="rounded-full bg-muted px-4 py-2 text-sm text-muted-foreground">
                    Collector profile
                  </div>
                </div>

                {followingArtists.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    This collector is not following any artists yet.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {followingArtists.map((artist) => (
                      <div
                        key={artist.id}
                        className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 hover:border-primary/30 transition-colors"
                      >
                        <Avatar className="h-12 w-12">
                          {artist.avatar_url ? (
                            <AvatarImage src={artist.avatar_url} alt={artist.display_name || artist.username} />
                          ) : null}
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {(artist.display_name || artist.username).charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-foreground truncate">
                              {artist.display_name || artist.username}
                            </h3>
                            <Badge variant="secondary" className="capitalize">
                              artist
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">
                            @{artist.username}
                          </p>
                        </div>

                        <Button variant="outline" size="sm" onClick={() => navigate(`/artist/${artist.username}`)}>
                          View
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {profile.role === "artist" && (
            <Tabs className="space-y-6" defaultValue="artworks">
              <TabsList>
                <TabsTrigger value="artworks">My Artworks</TabsTrigger>
                <TabsTrigger value="invitations">Event Invites</TabsTrigger>
              </TabsList>

              <TabsContent value="artworks">
                {artworksLoading ? (
                  <div className="flex justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : artworks.length === 0 ? (
                  <div className="text-center py-20 rounded-2xl border border-border bg-card">
                    <Palette className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-display font-semibold mb-2">
                      No artworks yet
                    </h3>
                    <p className="text-muted-foreground mb-6">
                      Upload your first artwork to get started.
                    </p>
                    <Button
                      variant="hero"
                      onClick={() => navigate("/upload")}
                    >
                      Upload Artwork
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {artworks.map((artwork) => (
                      <ArtworkCard
                        key={artwork.id}
                        id={artwork.id}
                        title={artwork.title}
                        imageUrl={artwork.image_url}
                        artistName={profile.display_name || profile.username}
                        category={artwork.category}
                        likes={artwork.stats?.likes || 0}
                        views={artwork.stats?.views || 0}
                        comments={artwork.stats?.comments || 0}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
              <TabsContent value="invitations">
                {invitationsLoading ? (
                  <div className="flex justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : invitations.length === 0 ? (
                  <div className="text-center py-20 rounded-2xl border border-border bg-card">
                    <CalendarDays className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-display font-semibold mb-2">
                      No pending invitations
                    </h3>
                    <p className="text-muted-foreground">
                      Event collaboration invites from other artists will show up here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {invitations.map((invitation) => (
                      <div
                        key={invitation.id}
                        className="rounded-2xl border border-border bg-card p-6 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                          <div>
                            <h3 className="text-lg font-display font-semibold">
                              {invitation.event?.title || "Untitled Event"}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              Invited by {invitation.inviter?.display_name || invitation.inviter?.username || "Unknown Artist"}
                            </p>
                          </div>
                          <span className="text-sm text-muted-foreground capitalize">
                            {invitation.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          {invitation.event?.event_date && (
                            <span className="flex items-center gap-2">
                              <CalendarDays className="h-4 w-4" />
                              {new Date(invitation.event.event_date).toLocaleString()}
                            </span>
                          )}
                          {invitation.event?.location && (
                            <span className="flex items-center gap-2">
                              <MapPin className="h-4 w-4" />
                              {invitation.event.location}
                            </span>
                          )}
                        </div>

                        <div className="flex gap-3">
                          <Button
                            variant="hero"
                            disabled={respondingInvitationId === invitation.id}
                            onClick={() => void respondToInvitation(invitation, "accepted")}
                          >
                            {respondingInvitationId === invitation.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              "Accept"
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            disabled={respondingInvitationId === invitation.id}
                            onClick={() => void respondToInvitation(invitation, "declined")}
                          >
                            Decline
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
