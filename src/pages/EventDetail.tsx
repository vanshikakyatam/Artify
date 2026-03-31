import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  MapPin,
  Tag,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { getNextAttendeeCount, type RsvpStatus } from "@/lib/eventRsvp";

interface EventDetailData {
  id: string;
  artist_id: string;
  title: string;
  description: string | null;
  image_url: string;
  location: string | null;
  event_date: string;
  category: string | null;
  created_at: string;
}

interface ArtistInfo {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
}

interface InvitationArtist extends ArtistInfo {
  invitationId: string;
  status: string;
}

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const [event, setEvent] = useState<EventDetailData | null>(null);
  const [artist, setArtist] = useState<ArtistInfo | null>(null);
  const [collaborators, setCollaborators] = useState<ArtistInfo[]>([]);
  const [pendingCollaborators, setPendingCollaborators] = useState<InvitationArtist[]>([]);
  const [attendeeCount, setAttendeeCount] = useState(0);
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>(null);
  const [rsvpLoading, setRsvpLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  const displayArtistName = useMemo(
    () => artist?.display_name || artist?.username || "Unknown Artist",
    [artist],
  );

  useEffect(() => {
    if (!id) return;

    void (async () => {
      setLoading(true);
      try {
        const { data: eventData, error: eventError } = await supabase
          .from("events")
          .select("id, artist_id, title, description, image_url, location, event_date, category, created_at")
          .eq("id", id)
          .single();

        if (eventError || !eventData) {
          setEvent(null);
          setArtist(null);
          return;
        }

        setEvent(eventData);

        const [artistRes, attendeesRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, username, display_name, avatar_url, bio, location")
            .eq("id", eventData.artist_id)
            .single(),
          supabase
            .from("event_rsvps")
            .select("*", { count: "exact", head: true })
            .eq("status", "attending")
            .eq("event_id", eventData.id),
        ]);

        if (artistRes.error) throw artistRes.error;
        if (attendeesRes.error) throw attendeesRes.error;

        setArtist(artistRes.data);
        setAttendeeCount(attendeesRes.count || 0);

        const [collaboratorLinksRes, acceptedInvitationsRes] = await Promise.all([
          supabase
            .from("event_artists")
            .select("artist_id")
            .eq("event_id", eventData.id),
          supabase
            .from("event_invitations")
            .select("invited_artist_id")
            .eq("event_id", eventData.id)
            .eq("status", "accepted"),
        ]);

        if (collaboratorLinksRes.error) {
          console.error("Error loading event collaborators:", collaboratorLinksRes.error);
          setCollaborators([]);
        } else if (acceptedInvitationsRes.error) {
          console.error("Error loading accepted collaborator invitations:", acceptedInvitationsRes.error);
          setCollaborators([]);
        } else {
          const collaboratorIds = [
            ...new Set([
              ...(collaboratorLinksRes.data || []).map((row) => row.artist_id),
              ...(acceptedInvitationsRes.data || []).map((row) => row.invited_artist_id),
            ]),
          ].filter((collaboratorId) => collaboratorId !== eventData.artist_id);

          if (collaboratorIds.length > 0) {
            const { data: collaboratorProfiles, error: collaboratorProfilesError } = await supabase
              .from("profiles")
              .select("id, username, display_name, avatar_url, bio, location")
              .in("id", collaboratorIds);

            if (collaboratorProfilesError) {
              console.error("Error loading collaborator profiles:", collaboratorProfilesError);
              setCollaborators([]);
            } else {
              setCollaborators((collaboratorProfiles || []) as ArtistInfo[]);
            }
          } else {
            setCollaborators([]);
          }
        }

        if (profile?.id === eventData.artist_id) {
          const { data: invitationRows, error: invitationRowsError } = await supabase
            .from("event_invitations")
            .select("id, invited_artist_id, status")
            .eq("event_id", eventData.id)
            .eq("status", "pending");

          if (invitationRowsError) {
            console.error("Error loading pending collaborator invitations:", invitationRowsError);
            setPendingCollaborators([]);
          } else {
            const invitedIds = [...new Set((invitationRows || []).map((row) => row.invited_artist_id))];

            if (invitedIds.length > 0) {
              const { data: invitedProfiles, error: invitedProfilesError } = await supabase
                .from("profiles")
                .select("id, username, display_name, avatar_url, bio, location")
                .in("id", invitedIds);

              if (invitedProfilesError) {
                console.error("Error loading pending collaborator profiles:", invitedProfilesError);
                setPendingCollaborators([]);
              } else {
                const profileMap = new Map((invitedProfiles || []).map((item) => [item.id, item]));
                setPendingCollaborators(
                  (invitationRows || [])
                    .map((row) => {
                      const invitedProfile = profileMap.get(row.invited_artist_id);
                      if (!invitedProfile) return null;
                      return {
                        ...invitedProfile,
                        invitationId: row.id,
                        status: row.status,
                      };
                    })
                    .filter(Boolean) as InvitationArtist[],
                );
              }
            } else {
              setPendingCollaborators([]);
            }
          }
        } else {
          setPendingCollaborators([]);
        }

        if (profile) {
          const { data: rsvpRows, error: rsvpError } = await supabase
            .from("event_rsvps")
            .select("id, status")
            .eq("event_id", eventData.id)
            .eq("user_id", profile.id)
            .order("created_at", { ascending: false });

          if (rsvpError) throw rsvpError;
          setRsvpStatus(((rsvpRows || [])[0]?.status as RsvpStatus | undefined) ?? null);
        } else {
          setRsvpStatus(null);
        }
      } catch (error) {
        console.error("Error loading event:", error);
        setEvent(null);
        setArtist(null);
        setCollaborators([]);
        setPendingCollaborators([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, profile]);

  const handleRsvp = async (status: Exclude<RsvpStatus, null>) => {
    if (!event || !profile || !user) {
      toast.error("Sign in to respond to events");
      return;
    }

    setRsvpLoading(true);
    try {
      const previousStatus = rsvpStatus;
      const { data: existingRsvps, error: existingRsvpError } = await supabase
        .from("event_rsvps")
        .select("id, status")
        .eq("event_id", event.id)
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false });

      if (existingRsvpError) throw existingRsvpError;

      if ((existingRsvps || []).length > 0) {
        const { error: updateError } = await supabase
          .from("event_rsvps")
          .update({ status })
          .eq("event_id", event.id)
          .eq("user_id", profile.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("event_rsvps")
          .insert({
            event_id: event.id,
            user_id: profile.id,
            status,
          });

        if (insertError) throw insertError;
      }

      setRsvpStatus(status);

      setAttendeeCount((count) => getNextAttendeeCount(count, previousStatus, status));

      toast.success(
        status === "attending"
          ? "Marked as attending"
          : "Marked as not attending",
      );
    } catch (error) {
      const errorMessage =
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : "Unknown RSVP error";

      console.error("Error updating RSVP:", {
        error,
        eventId: event.id,
        profileId: profile.id,
        attemptedStatus: status,
      });
      toast.error(`Failed to update your event response: ${errorMessage}`);
    } finally {
      setRsvpLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!event || !artist) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 text-center">
          <h1 className="text-3xl font-display font-bold mb-4">Event Not Found</h1>
          <p className="text-muted-foreground mb-6">
            The event you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button variant="hero" onClick={() => navigate("/events")}>
            Back to Events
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

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <div className="rounded-2xl overflow-hidden border border-border bg-card shadow-card">
              <img
                src={event.image_url}
                alt={event.title}
                className="w-full h-full max-h-[720px] object-cover"
              />
            </div>

            <div className="space-y-6">
              <div>
                {event.category && (
                  <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground mb-2">
                    {event.category.replace("_", " ")}
                  </p>
                )}
                <h1 className="text-4xl font-display font-bold mb-3">{event.title}</h1>
                {event.description && (
                  <p className="text-muted-foreground leading-7">{event.description}</p>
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
                    <p className="text-sm text-muted-foreground mt-1">{artist.location}</p>
                  )}
                </div>
              </Link>

              {collaborators.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <h2 className="font-display text-xl font-semibold">Collaborating Artists</h2>
                  <div className="grid gap-3">
                    {collaborators.map((collaborator) => {
                      const collaboratorName =
                        collaborator.display_name || collaborator.username;

                      return (
                        <Link
                          key={collaborator.id}
                          to={`/artist/${collaborator.username}`}
                          className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary/40 transition-colors"
                        >
                          {collaborator.avatar_url ? (
                            <img
                              src={collaborator.avatar_url}
                              alt={collaboratorName}
                              className="h-12 w-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-amber-500 flex items-center justify-center text-base font-display font-bold text-primary-foreground">
                              {collaboratorName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{collaboratorName}</p>
                            <p className="text-sm text-muted-foreground">@{collaborator.username}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {pendingCollaborators.length > 0 && profile?.id === event.artist_id && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <h2 className="font-display text-xl font-semibold">Pending Invitations</h2>
                  <div className="grid gap-3">
                    {pendingCollaborators.map((collaborator) => {
                      const collaboratorName =
                        collaborator.display_name || collaborator.username;

                      return (
                        <div
                          key={collaborator.invitationId}
                          className="flex items-center gap-3 rounded-xl border border-border p-3"
                        >
                          {collaborator.avatar_url ? (
                            <img
                              src={collaborator.avatar_url}
                              alt={collaboratorName}
                              className="h-12 w-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-amber-500 flex items-center justify-center text-base font-display font-bold text-primary-foreground">
                              {collaboratorName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{collaboratorName}</p>
                            <p className="text-sm text-muted-foreground">@{collaborator.username}</p>
                          </div>
                          <span className="ml-auto text-sm text-muted-foreground capitalize">
                            {collaborator.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid gap-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between text-sm gap-4">
                  <span className="text-muted-foreground">Event Date</span>
                  <span className="flex items-center gap-2 text-right">
                    <CalendarDays className="h-4 w-4 text-muted-foreground" />
                    {new Date(event.event_date).toLocaleString()}
                  </span>
                </div>

                {event.location && (
                  <div className="flex items-center justify-between text-sm gap-4">
                    <span className="text-muted-foreground">Location</span>
                    <span className="flex items-center gap-2 text-right">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      {event.location}
                    </span>
                  </div>
                )}

                {event.category && (
                  <div className="flex items-center justify-between text-sm gap-4">
                    <span className="text-muted-foreground">Category</span>
                    <span className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      {event.category.replace("_", " ")}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm gap-4">
                  <span className="text-muted-foreground">Attendees</span>
                  <span className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    {attendeeCount}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm gap-4">
                  <span className="text-muted-foreground">Published</span>
                  <span>{new Date(event.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-xl font-semibold">Your Response</h2>
                  {!user && <span className="text-sm text-muted-foreground">Sign in to RSVP</span>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={rsvpStatus === "attending" ? "hero" : "outline"}
                    disabled={!user || rsvpLoading}
                    onClick={() => void handleRsvp("attending")}
                  >
                    {rsvpLoading && rsvpStatus === "attending" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Attending"}
                  </Button>
                  <Button
                    type="button"
                    variant={rsvpStatus === "not_attending" ? "hero" : "outline"}
                    disabled={!user || rsvpLoading}
                    onClick={() => void handleRsvp("not_attending")}
                  >
                    {rsvpLoading && rsvpStatus === "not_attending" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Not Attending"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
