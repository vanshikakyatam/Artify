import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  MessageSquare,
  Eye,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ContactArtistDialog } from "@/components/artwork/ContactArtistDialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getStoragePathFromPublicUrl } from "@/lib/storage";
import { validateTextFields } from "@/services/moderation";

interface ArtworkDetailData {
  id: string;
  artist_id: string;
  title: string;
  description: string | null;
  image_url: string;
  category: string;
  tags: string[] | null;
  price: number | null;
  is_for_sale: boolean | null;
  view_count: number | null;
  created_at: string;
}

interface ArtistInfo {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  is_verified: boolean | null;
}

interface CommentItem {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profile: {
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

export default function ArtworkDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();

  const [artwork, setArtwork] = useState<ArtworkDetailData | null>(null);
  const [artist, setArtist] = useState<ArtistInfo | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [likesCount, setLikesCount] = useState(0);
  const [viewsCount, setViewsCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [togglingLike, setTogglingLike] = useState(false);
  const [deletingArtwork, setDeletingArtwork] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const incrementedRef = useRef<string | null>(null);
  const COMMENT_MAX_LENGTH = 2000;
  const ARTWORKS_BUCKET = "artworks";

  const displayArtistName = useMemo(
    () => artist?.display_name || artist?.username || "Unknown Artist",
    [artist],
  );
  const isArtworkOwner = profile?.id === artwork?.artist_id;
  const canOpenMessageDialog = Boolean(artwork?.is_for_sale) && Boolean(profile?.id);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      setLoading(true);
      try {
        const { data: artworkData, error: artworkError } = await supabase
          .from("artworks")
          .select("*")
          .eq("id", id)
          .single();

        if (artworkError || !artworkData) {
          setArtwork(null);
          setArtist(null);
          setComments([]);
          return;
        }

        setArtwork(artworkData);

        const [artistRes, likesCountRes, likedRes, commentsRes, viewsCountRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, username, display_name, avatar_url, bio, location, is_verified")
            .eq("id", artworkData.artist_id)
            .single(),
          supabase
            .from("likes")
            .select("*", { count: "exact", head: true })
            .eq("artwork_id", id),
          profile
            ? supabase
                .from("likes")
                .select("id")
                .eq("artwork_id", id)
                .eq("user_id", profile.id)
                .maybeSingle()
            : Promise.resolve({ data: null, error: null }),
          supabase
            .from("comments")
            .select("id, content, created_at, user_id")
            .eq("artwork_id", id)
            .order("created_at", { ascending: false }),
          supabase
            .from("artwork_views")
            .select("*", { count: "exact", head: true })
            .eq("artwork_id", id),
        ]);

        if (artistRes.error) throw artistRes.error;
        if (likesCountRes.error) throw likesCountRes.error;
        if ("error" in likedRes && likedRes.error) throw likedRes.error;
        if (commentsRes.error) throw commentsRes.error;
        if (viewsCountRes.error) throw viewsCountRes.error;

        setArtist(artistRes.data);
        setLikesCount(likesCountRes.count || 0);
        setViewsCount(viewsCountRes.count || 0);
        setIsLiked(Boolean("data" in likedRes ? likedRes.data : null));

        const commentRows = commentsRes.data || [];
        if (commentRows.length === 0) {
          setComments([]);
        } else {
          const profileIds = [...new Set(commentRows.map((comment) => comment.user_id))];
          const { data: commentProfiles, error: commentProfilesError } = await supabase
            .from("profiles")
            .select("id, username, display_name, avatar_url")
            .in("id", profileIds);

          if (commentProfilesError) throw commentProfilesError;

          const profileMap = new Map(
            (commentProfiles || []).map((item) => [item.id, item]),
          );

          setComments(
            commentRows.map((comment) => ({
              ...comment,
              profile: profileMap.get(comment.user_id) || null,
            })),
          );
        }

        if (incrementedRef.current !== id) {
          incrementedRef.current = id;
          const { error: viewError } = await supabase
            .from("artwork_views")
            .insert({
              artwork_id: id,
              user_id: profile?.id || null,
            });

          if (viewError) {
            console.error("Error incrementing view count:", viewError);
          } else {
            setViewsCount((current) => current + 1);
          }
        }
      } catch (error) {
        console.error("Error loading artwork detail:", error);
        setArtwork(null);
        setArtist(null);
        setComments([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, profile]);

  const handleToggleLike = async () => {
    if (!profile || !artwork) {
      toast.error("Sign in to like artworks");
      return;
    }

    setTogglingLike(true);
    try {
      if (isLiked) {
        const { error } = await supabase
          .from("likes")
          .delete()
          .eq("artwork_id", artwork.id)
          .eq("user_id", profile.id);

        if (error) throw error;

        setIsLiked(false);
        setLikesCount((count) => Math.max(0, count - 1));
      } else {
        const { error } = await supabase.from("likes").insert({
          artwork_id: artwork.id,
          user_id: profile.id,
        });

        if (error) throw error;

        setIsLiked(true);
        setLikesCount((count) => count + 1);
      }
    } catch (error) {
      console.error("Error toggling like:", error);
      toast.error("Failed to update like. Please try again.");
    } finally {
      setTogglingLike(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile || !artwork) {
      toast.error("Sign in to comment");
      return;
    }

    const content = newComment.trim();
    if (!content) {
      toast.error("Comment cannot be empty");
      return;
    }
    if (content.length > COMMENT_MAX_LENGTH) {
      toast.error(`Comments must be ${COMMENT_MAX_LENGTH} characters or less`);
      return;
    }

    setSubmittingComment(true);
    try {
      await validateTextFields([
        { label: "Comment", value: content },
      ]);

      const { data, error } = await supabase
        .from("comments")
        .insert({
          artwork_id: artwork.id,
          user_id: profile.id,
          content,
        })
        .select("id, content, created_at, user_id")
        .single();

      if (error || !data) throw error;

      setComments((current) => [
        {
          ...data,
          profile: {
            username: profile.username,
            display_name: profile.display_name,
            avatar_url: profile.avatar_url,
          },
        },
        ...current,
      ]);
      setNewComment("");
      toast.success("Comment added");
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error("Failed to add comment. Please try again.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const { error } = await supabase.from("comments").delete().eq("id", commentId);
      if (error) throw error;

      setComments((current) => current.filter((comment) => comment.id !== commentId));
      toast.success("Comment deleted");
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast.error("Failed to delete comment. Please try again.");
    }
  };

  const handleDeleteArtwork = async () => {
    if (!artwork || profile?.id !== artwork.artist_id || deletingArtwork) return;

    const confirmed = window.confirm("Delete this artwork? This action cannot be undone.");
    if (!confirmed) return;

    setDeletingArtwork(true);
    try {
      const imagePath = getStoragePathFromPublicUrl(artwork.image_url, ARTWORKS_BUCKET);

      const { error } = await supabase.from("artworks").delete().eq("id", artwork.id);
      if (error) throw error;

      if (imagePath) {
        const { error: storageError } = await supabase.storage
          .from(ARTWORKS_BUCKET)
          .remove([imagePath]);

        if (storageError) {
          console.error("Artwork image cleanup failed:", storageError);
        }
      }

      toast.success("Artwork deleted");
      navigate("/explore");
    } catch (error) {
      console.error("Error deleting artwork:", error);
      toast.error("Failed to delete artwork. Please try again.");
    } finally {
      setDeletingArtwork(false);
    }
  };

  const handleOpenContactDialog = () => {
    if (!user || !profile) {
      toast.error("Sign in to contact the artist");
      return;
    }

    setContactDialogOpen(true);
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!artwork || !artist) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 text-center">
          <h1 className="text-3xl font-display font-bold mb-4">Artwork Not Found</h1>
          <p className="text-muted-foreground mb-6">
            The artwork you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button variant="hero" onClick={() => navigate("/explore")}>
            Back to Explore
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
        <div className="container max-w-6xl mx-auto px-4">
          <Button variant="ghost" className="mb-6 gap-2" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
            <div className="rounded-2xl overflow-hidden border border-border bg-card shadow-card">
              <img
                src={artwork.image_url}
                alt={artwork.title}
                className="w-full h-full max-h-[760px] object-cover"
              />
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground mb-2">
                  {artwork.category.replace("_", " ")}
                </p>
                <h1 className="text-4xl font-display font-bold mb-3">{artwork.title}</h1>
                {artwork.description && (
                  <p className="text-muted-foreground leading-7">{artwork.description}</p>
                )}
              </div>

              <Link
                to={`/artist/${artist.username}`}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary/40 transition-colors"
              >
                {artist.avatar_url ? (
                  <img
                    src={artist.avatar_url}
                    alt={displayArtistName}
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary to-amber-500 flex items-center justify-center text-lg font-display font-bold text-primary-foreground">
                    {displayArtistName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-semibold">{displayArtistName}</p>
                  <p className="text-sm text-muted-foreground">@{artist.username}</p>
                  {artist.location && (
                    <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {artist.location}
                    </p>
                  )}
                </div>
              </Link>

              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={handleToggleLike}
                  disabled={togglingLike}
                  className={`rounded-2xl border p-4 text-left transition-colors ${
                    isLiked ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    {togglingLike ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Heart className={`h-4 w-4 ${isLiked ? "fill-current text-primary" : ""}`} />
                    )}
                    Likes
                  </div>
                  <p className="text-2xl font-semibold mt-2">{likesCount}</p>
                </button>

                <div className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Eye className="h-4 w-4" />
                    Views
                  </div>
                  <p className="text-2xl font-semibold mt-2">{viewsCount}</p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MessageCircle className="h-4 w-4" />
                    Comments
                  </div>
                  <p className="text-2xl font-semibold mt-2">{comments.length}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                <h2 className="font-display text-xl font-semibold">Artwork Info</h2>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Created</span>
                  <span className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-muted-foreground" />
                    {new Date(artwork.created_at).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Availability</span>
                  <span>{artwork.is_for_sale ? "For sale" : "Not for sale"}</span>
                </div>

                {artwork.is_for_sale && artwork.price !== null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Price</span>
                    <span>${artwork.price.toFixed(2)}</span>
                  </div>
                )}

                {artwork.tags && artwork.tags.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-3">Tags</p>
                    <div className="flex flex-wrap gap-2">
                      {artwork.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-3 py-1 rounded-full bg-muted text-sm text-foreground"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {canOpenMessageDialog && (
                <Button
                  type="button"
                  variant="hero"
                  size="lg"
                  className="w-full"
                  onClick={handleOpenContactDialog}
                >
                  <MessageSquare className="h-4 w-4" />
                  {isArtworkOwner ? "View Inquiries" : "Contact Artist"}
                </Button>
              )}
            </div>
          </div>

          <section className="mt-12 rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-display font-bold">Comments</h2>
              <p className="text-sm text-muted-foreground">{comments.length} total</p>
            </div>

            <form onSubmit={handleAddComment} className="space-y-3 mb-8">
              <Textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={user ? "Share your thoughts about this artwork..." : "Sign in to join the conversation"}
                rows={4}
                maxLength={COMMENT_MAX_LENGTH}
                disabled={!user || submittingComment}
              />
              <div className="flex justify-end">
                <Button type="submit" variant="hero" disabled={!user || submittingComment}>
                  {submittingComment ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Posting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Add Comment
                    </>
                  )}
                </Button>
              </div>
            </form>

            <div className="space-y-4">
              {comments.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  No comments yet. Start the conversation.
                </div>
              ) : (
                comments.map((comment) => {
                  const canDelete = profile?.id === comment.user_id;
                  const commentName =
                    comment.profile?.display_name || comment.profile?.username || "Art Lover";

                  return (
                    <div key={comment.id} className="rounded-2xl border border-border p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          {comment.profile?.avatar_url ? (
                            <img
                              src={comment.profile.avatar_url}
                              alt={commentName}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                              {commentName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-medium">{commentName}</p>
                              <span className="text-xs text-muted-foreground">
                                @{comment.profile?.username || "user"}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(comment.created_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-muted-foreground mt-2 leading-7">{comment.content}</p>
                          </div>
                        </div>

                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => void handleDeleteComment(comment.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {profile?.id === artwork.artist_id && (
            <div className="mt-8 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/artwork/${artwork.id}/edit`)}
                className="gap-2"
              >
                <Pencil className="h-4 w-4" />
                Edit Artwork
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleDeleteArtwork()}
                disabled={deletingArtwork}
                className="gap-2"
              >
                {deletingArtwork ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Delete Artwork
              </Button>
            </div>
          )}
        </div>
      </main>

      <ContactArtistDialog
        open={contactDialogOpen}
        onOpenChange={setContactDialogOpen}
        artworkId={artwork.id}
        senderId={profile?.id ?? null}
        receiverId={artwork.artist_id}
        artistName={displayArtistName}
        isArtworkOwner={Boolean(isArtworkOwner)}
      />

      <Footer />
    </div>
  );
}
