import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus, Loader2, Upload as UploadIcon, X } from "lucide-react";
import { toast } from "sonner";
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
import { useAuth } from "@/hooks/useAuth";
import { useCreateEvent } from "@/hooks/useCreateEvent";
import { eventCategories, listCollaboratingArtists } from "@/services/events";
import { queryKeys } from "@/lib/queryKeys";
import { ModerationError } from "@/services/moderation";

export function UploadForm() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const createEvent = useCreateEvent();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedArtistIds, setSelectedArtistIds] = useState<string[]>([]);

  const { data: artistOptions = [], isLoading: artistsLoading } = useQuery({
    queryKey: profile ? [...queryKeys.events.all, "artist-options", profile.id] : ["events", "artist-options", "anonymous"],
    queryFn: () => listCollaboratingArtists(profile!.id),
    enabled: Boolean(profile?.id && profile.role === "artist"),
  });

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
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

    if (!imageFile) {
      toast.error("Please select an event image.");
      return;
    }

    try {
      const result = await createEvent.mutateAsync({
        title,
        description,
        location,
        category,
        eventDate,
        imageFile,
        selectedArtistIds,
      });

      toast.success(
        selectedArtistIds.length > 0
          ? "Event created and collaborator invitations sent."
          : "Event created successfully!",
      );
      navigate(`/events/${result.eventId}`);
    } catch (error) {
      const message =
        error instanceof ModerationError || error instanceof Error
          ? error.message
          : "Event creation failed. Please try again.";
      toast.error(message);
    }
  };

  const submitLabel =
    createEvent.stage === "moderating"
      ? "Moderating..."
      : createEvent.stage === "uploading"
        ? "Uploading..."
        : createEvent.stage === "saving"
          ? "Saving..."
          : "Publish Event";

  return (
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
        {artistsLoading ? (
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
        disabled={createEvent.isPending}
      >
        {createEvent.isPending ? (
          <>
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
            {submitLabel}
          </>
        ) : (
          <>
            <UploadIcon className="h-5 w-5 mr-2" />
            Publish Event
          </>
        )}
      </Button>
    </form>
  );
}
