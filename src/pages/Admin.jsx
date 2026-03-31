import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import UserTable from "@/components/UserTable";
import AdminTable from "@/components/AdminTable";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { getStoragePathFromPublicUrl } from "@/lib/storage";

const ADMIN_EMAIL = "artify.admin@gmail.com";
const ARTWORKS_BUCKET = "artworks";
const EVENT_IMAGE_BUCKET = "event-images";

async function fetchProfileMap(ids) {
  if (!ids.length) {
    return new Map();
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in("id", ids);

  if (error) throw error;

  return new Map((data || []).map((profile) => [profile.id, profile]));
}

export default function Admin() {
  const { user, profile, loading: authLoading } = useAuth();
  const [users, setUsers] = useState([]);
  const [artworks, setArtworks] = useState([]);
  const [events, setEvents] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState(null);
  const [deletingKey, setDeletingKey] = useState(null);

  const isAdmin =
    user?.email?.trim().toLowerCase() === ADMIN_EMAIL || profile?.role === "admin";

  const loadUsers = async () => {
    const { data, error: fetchError } = await supabase
      .from("profiles")
      .select("id, username, email, role, is_blocked, created_at, avatar_url")
      .in("role", ["artist", "collector"])
      .order("created_at", { ascending: false });

    if (fetchError) {
      throw fetchError;
    }

    return data || [];
  };

  const loadArtworks = async () => {
    const { data, error: fetchError } = await supabase
      .from("artworks")
      .select("id, title, description, image_url, created_at, artist_id")
      .order("created_at", { ascending: false });

    if (fetchError) {
      throw fetchError;
    }

    const rows = data || [];
    const artistMap = await fetchProfileMap([...new Set(rows.map((row) => row.artist_id))]);

    return rows.map((row) => ({
      ...row,
      artist: artistMap.get(row.artist_id) || null,
    }));
  };

  const loadEvents = async () => {
    const { data, error: fetchError } = await supabase
      .from("events")
      .select("id, title, description, image_url, event_date, location, created_at, artist_id")
      .order("event_date", { ascending: false });

    if (fetchError) {
      throw fetchError;
    }

    const rows = data || [];
    const artistMap = await fetchProfileMap([...new Set(rows.map((row) => row.artist_id))]);

    return rows.map((row) => ({
      ...row,
      artist: artistMap.get(row.artist_id) || null,
    }));
  };

  const loadComments = async () => {
    const { data, error: fetchError } = await supabase
      .from("comments")
      .select("id, content, created_at, user_id, artwork_id")
      .order("created_at", { ascending: false });

    if (fetchError) {
      throw fetchError;
    }

    const rows = data || [];
    const [authorMap, artworkMap] = await Promise.all([
      fetchProfileMap([...new Set(rows.map((row) => row.user_id))]),
      (async () => {
        const artworkIds = [...new Set(rows.map((row) => row.artwork_id))];
        if (!artworkIds.length) {
          return new Map();
        }

        const { data: artworksData, error: artworkError } = await supabase
          .from("artworks")
          .select("id, title")
          .in("id", artworkIds);

        if (artworkError) throw artworkError;

        return new Map((artworksData || []).map((artwork) => [artwork.id, artwork]));
      })(),
    ]);

    return rows.map((row) => ({
      ...row,
      author: authorMap.get(row.user_id) || null,
      artwork: artworkMap.get(row.artwork_id) || null,
    }));
  };

  const loadAdminData = async () => {
    setLoading(true);
    setError("");

    try {
      const [usersData, artworksData, eventsData, commentsData] = await Promise.all([
        loadUsers(),
        loadArtworks(),
        loadEvents(),
        loadComments(),
      ]);

      setUsers(usersData);
      setArtworks(artworksData);
      setEvents(eventsData);
      setComments(commentsData);
    } catch (loadError) {
      const message =
        loadError instanceof Error ? loadError.message : "Failed to load admin data.";
      setError(message);
      setUsers([]);
      setArtworks([]);
      setEvents([]);
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && isAdmin) {
      void loadAdminData();
    }
  }, [authLoading, isAdmin]);

  const handleToggleBlock = async (selectedUser) => {
    const nextBlockedState = !Boolean(selectedUser.is_blocked);
    const previousUsers = users;

    setTogglingId(selectedUser.id);
    setError("");
    setUsers((current) =>
      current.map((entry) =>
        entry.id === selectedUser.id ? { ...entry, is_blocked: nextBlockedState } : entry,
      ),
    );

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ is_blocked: nextBlockedState })
      .eq("id", selectedUser.id);

    if (updateError) {
      setError(updateError.message);
      setUsers(previousUsers);
    }

    setTogglingId(null);
  };

  const handleDeleteArtwork = async (artwork) => {
    const confirmed = window.confirm("Are you sure you want to delete this?");
    if (!confirmed) return;

    const previousArtworks = artworks;
    const imagePath = artwork.image_url
      ? getStoragePathFromPublicUrl(artwork.image_url, ARTWORKS_BUCKET)
      : null;

    setDeletingKey(`artworks:${artwork.id}`);
    setError("");
    setArtworks((current) => current.filter((entry) => entry.id !== artwork.id));

    try {
      const { error: deleteError } = await supabase.from("artworks").delete().eq("id", artwork.id);
      if (deleteError) throw deleteError;

      if (imagePath) {
        const { error: storageError } = await supabase.storage
          .from(ARTWORKS_BUCKET)
          .remove([imagePath]);

        if (storageError) {
          console.error("Artwork image cleanup failed:", storageError);
        }
      }

      toast.success("Deleted successfully");
    } catch (deleteError) {
      console.error("Error deleting artwork:", deleteError);
      setArtworks(previousArtworks);
      const message =
        deleteError instanceof Error ? deleteError.message : "Failed to delete artwork.";
      setError(message);
      toast.error("Failed to delete artwork");
    } finally {
      setDeletingKey(null);
    }
  };

  const handleDeleteEvent = async (event) => {
    const confirmed = window.confirm("Are you sure you want to delete this?");
    if (!confirmed) return;

    const previousEvents = events;
    const imagePath = event.image_url
      ? getStoragePathFromPublicUrl(event.image_url, EVENT_IMAGE_BUCKET)
      : null;

    setDeletingKey(`events:${event.id}`);
    setError("");
    setEvents((current) => current.filter((entry) => entry.id !== event.id));

    try {
      const { error: deleteError } = await supabase.from("events").delete().eq("id", event.id);
      if (deleteError) throw deleteError;

      if (imagePath) {
        const { error: storageError } = await supabase.storage
          .from(EVENT_IMAGE_BUCKET)
          .remove([imagePath]);

        if (storageError) {
          console.error("Event image cleanup failed:", storageError);
        }
      }

      toast.success("Deleted successfully");
    } catch (deleteError) {
      console.error("Error deleting event:", deleteError);
      setEvents(previousEvents);
      const message =
        deleteError instanceof Error ? deleteError.message : "Failed to delete event.";
      setError(message);
      toast.error("Failed to delete event");
    } finally {
      setDeletingKey(null);
    }
  };

  const handleDeleteComment = async (comment) => {
    const confirmed = window.confirm("Are you sure you want to delete this?");
    if (!confirmed) return;

    const previousComments = comments;

    setDeletingKey(`comments:${comment.id}`);
    setError("");
    setComments((current) => current.filter((entry) => entry.id !== comment.id));

    try {
      const { error: deleteError } = await supabase.from("comments").delete().eq("id", comment.id);
      if (deleteError) throw deleteError;

      toast.success("Deleted successfully");
    } catch (deleteError) {
      console.error("Error deleting comment:", deleteError);
      setComments(previousComments);
      const message =
        deleteError instanceof Error ? deleteError.message : "Failed to delete comment.";
      setError(message);
      toast.error("Failed to delete comment");
    } finally {
      setDeletingKey(null);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-24 pb-16">
          <div className="container px-4">
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/home" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container px-4">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Admin <span className="text-gradient">Panel</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              Manage users, artworks, events, and comments from one admin workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-2xl font-display">Overview</CardTitle>
                <CardDescription>Signed in as the active admin account.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <div className="rounded-full bg-primary/10 px-4 py-2 text-sm text-primary font-medium">
                  {user.email}
                </div>
                <div className="rounded-full bg-muted px-4 py-2 text-sm text-muted-foreground">
                  Users: {users.length}
                </div>
                <div className="rounded-full bg-muted px-4 py-2 text-sm text-muted-foreground">
                  Artworks: {artworks.length}
                </div>
                <div className="rounded-full bg-muted px-4 py-2 text-sm text-muted-foreground">
                  Events: {events.length}
                </div>
                <div className="rounded-full bg-muted px-4 py-2 text-sm text-muted-foreground">
                  Comments: {comments.length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Admin Actions</CardTitle>
                <CardDescription>Deletes update the UI immediately after confirmation.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Artwork and event image files are also cleaned up from Supabase Storage after a successful delete.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <Tabs defaultValue="users" className="space-y-6">
                <TabsList className="flex h-auto flex-wrap justify-start gap-2 bg-transparent p-0">
                  <TabsTrigger value="users">Users</TabsTrigger>
                  <TabsTrigger value="artworks">Artworks</TabsTrigger>
                  <TabsTrigger value="events">Events</TabsTrigger>
                  <TabsTrigger value="comments">Comments</TabsTrigger>
                </TabsList>

                <TabsContent value="users">
                  <UserTable
                    users={users}
                    onToggleBlock={handleToggleBlock}
                    togglingId={togglingId}
                  />
                </TabsContent>

                <TabsContent value="artworks">
                  <AdminTable
                    title="Artworks"
                    description="Delete published artwork records from Supabase."
                    emptyTitle="Artworks"
                    emptyDescription="No artworks available."
                    items={artworks}
                    getItemTitle={(item) => item.title}
                    getItemDescription={(item) => item.description || "No description provided."}
                    getItemBadge={(item) =>
                      item.created_at ? new Date(item.created_at).toLocaleDateString() : "No date"
                    }
                    renderMeta={(item) => (
                      <>
                        <Badge variant="outline">
                          Artist: {item.artist?.display_name || item.artist?.username || "Unknown"}
                        </Badge>
                        {item.image_url ? (
                          <Button type="button" variant="ghost" size="sm" asChild>
                            <a href={item.image_url} target="_blank" rel="noreferrer">
                              View Image
                            </a>
                          </Button>
                        ) : null}
                      </>
                    )}
                    onDelete={handleDeleteArtwork}
                    deletingId={deletingKey === null ? null : deletingKey.split(":")[1]}
                  />
                </TabsContent>

                <TabsContent value="events">
                  <AdminTable
                    title="Events"
                    description="Delete event records and their uploaded event images."
                    emptyTitle="Events"
                    emptyDescription="No events available."
                    items={events}
                    getItemTitle={(item) => item.title}
                    getItemDescription={(item) =>
                      item.description || item.location || "No event description provided."
                    }
                    getItemBadge={(item) =>
                      item.event_date ? new Date(item.event_date).toLocaleString() : "No date"
                    }
                    renderMeta={(item) => (
                      <>
                        <Badge variant="outline">
                          Organizer: {item.artist?.display_name || item.artist?.username || "Unknown"}
                        </Badge>
                        {item.location ? <Badge variant="outline">{item.location}</Badge> : null}
                      </>
                    )}
                    onDelete={handleDeleteEvent}
                    deletingId={deletingKey === null ? null : deletingKey.split(":")[1]}
                  />
                </TabsContent>

                <TabsContent value="comments">
                  <AdminTable
                    title="Comments"
                    description="Delete comments left on artworks."
                    emptyTitle="Comments"
                    emptyDescription="No comments available."
                    items={comments}
                    getItemTitle={(item) =>
                      item.author?.display_name || item.author?.username || "Unknown user"
                    }
                    getItemDescription={(item) => item.content}
                    getItemBadge={(item) =>
                      item.created_at ? new Date(item.created_at).toLocaleString() : "No date"
                    }
                    renderMeta={(item) => (
                      <Badge variant="outline">
                        Artwork: {item.artwork?.title || "Deleted artwork"}
                      </Badge>
                    )}
                    onDelete={handleDeleteComment}
                    deletingId={deletingKey === null ? null : deletingKey.split(":")[1]}
                  />
                </TabsContent>
              </Tabs>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
