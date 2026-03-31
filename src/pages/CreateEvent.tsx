import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ImagePlus, Loader2, Upload as UploadIcon, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { eventCategories } from "@/lib/events";
import { getStoragePathFromPublicUrl } from "@/lib/storage";
import { UploadForm } from "@/components/UploadForm";

const EVENT_IMAGE_BUCKET = "event-images";

interface ArtistOption {
  id: string;
  username: string;
  display_name: string | null;
}

export default function CreateEvent() {
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { id: eventId } = useParams<{ id: string }>();
  const isEditing = Boolean(eventId);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<string>("");
  const [eventDate, setEventDate] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [artistOptions, setArtistOptions] = useState<ArtistOption[]>([]);
  const [selectedArtistIds, setSelectedArtistIds] = useState<string[]>([]);
  const [artistsLoading, setArtistsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingEvent, setLoadingEvent] = useState(false);

  useEffect(() => {
    if (!profile || profile.role !== "artist" || isEditing) return;

    void (async () => {
      setArtistsLoading(true);
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, username, display_name")
          .eq("role", "artist")
          .neq("id", profile.id)
          .order("display_name", { ascending: true });

        if (error) throw error;
        setArtistOptions((data || []) as ArtistOption[]);
      } catch (error) {
        console.error("Error fetching collaborating artists:", error);
        setArtistOptions([]);
      } finally {
        setArtistsLoading(false);
      }
    })();
  }, [isEditing, profile]);

  useEffect(() => {
    if (!isEditing || authLoading || !profile || !eventId) return;

    void (async () => {
      setLoadingEvent(true);
      try {
        const { data, error } = await supabase
          .from("events")
          .select("id, artist_id, title, description, image_url, location, event_date, category")
          .eq("id", eventId)
          .single();

        if (error || !data) {
          toast.error("Event not found");
          navigate("/events");
          return;
        }

        if (data.artist_id !== profile.id) {
          toast.error("You can only edit your own event");
          navigate(`/events/${eventId}`);
          return;
        }

        setTitle(data.title || "");
        setDescription(data.description || "");
        setLocation(data.location || "");
        setCategory(data.category || "");
        setEventDate(toDatetimeLocalValue(data.event_date));
        setImagePreview(data.image_url || null);
        setExistingImageUrl(data.image_url || null);
      } catch (error) {
        console.error("Error loading event for editing:", error);
        toast.error("Failed to load event details.");
      } finally {
        setLoadingEvent(false);
      }
    })();
  }, [authLoading, eventId, isEditing, navigate, profile]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be less than 10MB");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(existingImageUrl);
  };

  const toggleCollaborator = (artistId: string) => {
    setSelectedArtistIds((current) =>
      current.includes(artistId)
        ? current.filter((id) => id !== artistId)
        : [...current, artistId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || !profile) {
      toast.error("You must be signed in");
      return;
    }

    if (profile.role !== "artist") {
      toast.error("Only artists can create events");
      return;
    }

    if (!title.trim()) {
      toast.error("Please enter an event title");
      return;
    }

    if (!eventDate) {
      toast.error("Please choose an event date");
      return;
    }

    if (!category) {
      toast.error("Please select a category");
      return;
    }

    if (!imageFile && !existingImageUrl) {
      toast.error("Please select an event image");
      return;
    }

    setSubmitting(true);

    try {
      const {
        data: { user: authUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authUser) {
        toast.error("Your session has expired. Please sign in again.");
        navigate("/login");
        return;
      }

      let imageUrl = existingImageUrl;
      let uploadedFilePath: string | null = null;

      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop() || "jpg";
        const safeFileName = imageFile.name
          .replace(/\.[^/.]+$/, "")
          .replace(/[^a-zA-Z0-9-_]/g, "-")
          .toLowerCase();
        const filePath = `${authUser.id}/${safeFileName}-${crypto.randomUUID()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from(EVENT_IMAGE_BUCKET)
          .upload(filePath, imageFile);

        if (uploadError) {
          const uploadErrorMeta = uploadError as { details?: string; hint?: string; statusCode?: string };
          console.error("Event image upload failed:", {
            message: uploadError.message,
            details: uploadErrorMeta.details,
            hint: uploadErrorMeta.hint,
            statusCode: uploadErrorMeta.statusCode,
            filePath,
            bucket: EVENT_IMAGE_BUCKET,
          });
          toast.error(
            uploadError.message.includes("Bucket")
              ? "Event image upload failed because the Supabase storage bucket is missing or misconfigured."
              : "Event image upload failed. Please check the file and your storage permissions, then try again.",
          );
          return;
        }

        const { data: urlData } = supabase.storage
          .from(EVENT_IMAGE_BUCKET)
          .getPublicUrl(filePath);
        imageUrl = urlData.publicUrl;
        uploadedFilePath = filePath;
      }

      const resolvedEventId = eventId || crypto.randomUUID();
      const payload = {
        id: resolvedEventId,
        artist_id: profile.id,
        title: title.trim(),
        description: description.trim() || null,
        image_url: imageUrl,
        location: location.trim() || null,
        event_date: new Date(eventDate).toISOString(),
        category,
      };

      if (isEditing && eventId) {
        const { error } = await supabase
          .from("events")
          .update({
            title: payload.title,
            description: payload.description,
            image_url: payload.image_url,
            location: payload.location,
            event_date: payload.event_date,
            category: payload.category,
          })
          .eq("id", eventId);

        if (error) {
          console.error("Event update failed:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
            payload,
          });
          toast.error("Saving the updated event failed. Please check the form data and try again.");
          return;
        }

        if (uploadedFilePath && existingImageUrl && existingImageUrl !== imageUrl) {
          const oldPath = getStoragePathFromPublicUrl(existingImageUrl, EVENT_IMAGE_BUCKET);
          if (oldPath) {
            const { error: cleanupError } = await supabase.storage
              .from(EVENT_IMAGE_BUCKET)
              .remove([oldPath]);
            if (cleanupError) {
              console.error("Old event image cleanup failed:", cleanupError);
            }
          }
        }

        toast.success("Event updated successfully!");
        navigate(`/events/${eventId}`);
        return;
      }

      const { error } = await supabase.from("events").insert(payload);

      if (error) {
        console.error("Event insert failed:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
          payload,
        });
        toast.error(
          error.message.includes("row-level security")
            ? "Event image upload succeeded, but your account is not allowed to create event records yet."
            : "Event image upload succeeded, but saving the event details failed. Please check the form data and try again.",
        );
        return;
      }

      if (selectedArtistIds.length > 0) {
        const invitationRows = selectedArtistIds.map((artistId) => ({
          event_id: resolvedEventId,
          invited_artist_id: artistId,
          invited_by_artist_id: profile.id,
        }));

        const { error: invitationsError } = await supabase
          .from("event_invitations")
          .insert(invitationRows);

        if (invitationsError) {
          console.error("Event invitations insert failed:", {
            message: invitationsError.message,
            details: invitationsError.details,
            hint: invitationsError.hint,
            code: invitationsError.code,
            payload: invitationRows,
          });
          toast.error("Event created, but collaborator invitations could not be sent.");
          navigate(`/events/${resolvedEventId}`);
          return;
        }
      }

      toast.success(
        selectedArtistIds.length > 0
          ? "Event created and collaborator invitations sent."
          : "Event created successfully!",
      );
      navigate(`/events/${resolvedEventId}`);
    } catch (error) {
      console.error("Error creating event:", error);
      toast.error(
        isEditing
          ? "Event update failed before it could finish. Please try again."
          : "Event creation failed before it could finish. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loadingEvent) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 text-center">
          <h1 className="text-3xl font-display font-bold mb-4">Sign In Required</h1>
          <p className="text-muted-foreground mb-6">You need to sign in to create an event.</p>
          <Button variant="hero" onClick={() => navigate("/login")}>
            Sign In
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  if (profile?.role !== "artist") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 text-center">
          <h1 className="text-3xl font-display font-bold mb-4">Artists Only</h1>
          <p className="text-muted-foreground">Only artist accounts can create events.</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-20">
        <div className="container max-w-2xl mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold mb-2">
              {isEditing ? "Edit Event" : "Create Event"}
            </h1>
            <p className="text-muted-foreground">
              {isEditing
                ? "Update your event details while keeping the existing event page intact."
                : "Publish an exhibition, showcase, workshop, or collector gathering."}
            </p>
          </div>

          {!isEditing ? (
            <UploadForm />
          ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label className="mb-2 block">Event Image *</Label>
              {imagePreview ? (
                <div className="relative rounded-xl overflow-hidden border border-border bg-muted">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full max-h-96 object-contain"
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-background/80 hover:bg-background transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors">
                  <ImagePlus className="h-10 w-10 text-muted-foreground mb-3" />
                  <span className="text-muted-foreground text-sm">Click to upload an event image</span>
                  <span className="text-muted-foreground/60 text-xs mt-1">
                    PNG, JPG, WEBP up to 10MB
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div>
              <Label htmlFor="title" className="mb-2 block">
                Event Title *
              </Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Name your event"
                maxLength={200}
                required
              />
            </div>

            <div>
              <Label htmlFor="description" className="mb-2 block">
                Description
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell visitors what the event is about..."
                rows={5}
                maxLength={2000}
              />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label className="mb-2 block">Category *</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {eventCategories.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option.replace("_", " ").replace(/\b\w/g, (char) => char.toUpperCase())}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="eventDate" className="mb-2 block">
                  Event Date *
                </Label>
                <Input
                  id="eventDate"
                  type="datetime-local"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="location" className="mb-2 block">
                Location
              </Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, country or online"
                maxLength={200}
              />
            </div>

            <div>
              <Label className="mb-2 block">Collaborating Artists</Label>
              <p className="text-sm text-muted-foreground mb-3">
                Invite other artists to collaborate. They will appear on the event after they accept.
              </p>
              {isEditing ? (
                <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                  Collaborator invitations are kept as they are on existing events. You can continue managing responses from the event page.
                </div>
              ) : artistsLoading ? (
                <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading artists...
                </div>
              ) : artistOptions.length === 0 ? (
                <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                  No other artist profiles are available yet.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {artistOptions.map((artist) => {
                    const selected = selectedArtistIds.includes(artist.id);
                    return (
                      <Button
                        key={artist.id}
                        type="button"
                        variant={selected ? "hero" : "outline"}
                        size="sm"
                        onClick={() => toggleCollaborator(artist.id)}
                      >
                        {artist.display_name || artist.username}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>

            <Button
              type="submit"
              variant="hero"
              size="xl"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  {isEditing ? "Saving..." : "Publishing..."}
                </>
              ) : (
                <>
                  <UploadIcon className="h-5 w-5 mr-2" />
                  {isEditing ? "Save Changes" : "Publish Event"}
                </>
              )}
            </Button>
          </form>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

function toDatetimeLocalValue(value: string) {
  const date = new Date(value);
  const pad = (input: number) => String(input).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
