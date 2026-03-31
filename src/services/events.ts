import { supabase } from "@/integrations/supabase/client";

export const EVENT_IMAGE_BUCKET = "event-images";

export interface EventCardData {
  id: string;
  title: string;
  coverImageUrl?: string;
  startDate: string;
  location?: string | null;
  attendeesCount: number;
  category?: string | null;
}

export const eventCategories = [
  "exhibition",
  "workshop",
  "meetup",
  "auction",
  "fair",
  "virtual_showcase",
  "other",
] as const;

type EventRow = {
  id: string;
  title: string;
  image_url: string;
  event_date: string;
  location: string | null;
  category: string | null;
};

export interface CollaboratingArtistOption {
  id: string;
  username: string;
  display_name: string | null;
}

export interface CreateEventRecordInput {
  id?: string;
  artist_id: string;
  title: string;
  description: string | null;
  image_url: string;
  location: string | null;
  event_date: string;
  category: string;
}

async function fetchEventAttendanceCounts(eventIds: string[]) {
  if (eventIds.length === 0) {
    return new Map<string, number>();
  }

  const { data, error } = await supabase
    .from("event_rsvps")
    .select("event_id")
    .eq("status", "attending")
    .in("event_id", eventIds);

  if (error) throw error;

  const counts = new Map<string, number>();
  for (const eventId of eventIds) {
    counts.set(eventId, 0);
  }

  for (const row of data || []) {
    counts.set(row.event_id, (counts.get(row.event_id) || 0) + 1);
  }

  return counts;
}

export async function listEventCards(options?: { limit?: number }) {
  let query = supabase
    .from("events")
    .select("id, title, image_url, event_date, location, category")
    .order("event_date", { ascending: true });

  if (options?.limit) {
    query = query.range(0, options.limit - 1);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data || []) as EventRow[];
  const attendanceCounts = await fetchEventAttendanceCounts(rows.map((row) => row.id));

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    coverImageUrl: row.image_url || undefined,
    startDate: row.event_date,
    location: row.location,
    attendeesCount: attendanceCounts.get(row.id) || 0,
    category: row.category,
  })) as EventCardData[];
}

export async function listCollaboratingArtists(currentArtistId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("role", "artist")
    .neq("id", currentArtistId)
    .order("display_name", { ascending: true });

  if (error) throw error;
  return (data || []) as CollaboratingArtistOption[];
}

export async function uploadEventImage(userId: string, file: File) {
  const fileExt = file.name.split(".").pop() || "jpg";
  const safeFileName = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .toLowerCase();
  const filePath = `${userId}/${safeFileName}-${crypto.randomUUID()}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from(EVENT_IMAGE_BUCKET)
    .upload(filePath, file);

  if (uploadError) {
    throw new Error(
      uploadError.message.includes("Bucket")
        ? "Event image upload failed because the Supabase storage bucket is missing or misconfigured."
        : "Event image upload failed. Please check the file and your storage permissions, then try again.",
    );
  }

  const { data: urlData } = supabase.storage
    .from(EVENT_IMAGE_BUCKET)
    .getPublicUrl(filePath);

  return {
    filePath,
    publicUrl: urlData.publicUrl,
  };
}

export async function createEventRecord(payload: CreateEventRecordInput) {
  const resolvedEventId = payload.id || crypto.randomUUID();
  const insertPayload = {
    ...payload,
    id: resolvedEventId,
  };

  const { error } = await supabase.from("events").insert(insertPayload);

  if (error) {
    throw new Error(
      error.message.includes("row-level security")
        ? "Your account is not allowed to create event records."
        : "Saving the event details failed. Please check the form data and try again.",
    );
  }

  return resolvedEventId;
}

export async function createEventInvitations(
  eventId: string,
  artistIds: string[],
  invitedByArtistId: string,
) {
  if (artistIds.length === 0) {
    return;
  }

  const invitationRows = artistIds.map((artistId) => ({
    event_id: eventId,
    invited_artist_id: artistId,
    invited_by_artist_id: invitedByArtistId,
  }));

  const { error } = await supabase
    .from("event_invitations")
    .insert(invitationRows);

  if (error) {
    throw new Error("Event created, but collaborator invitations could not be sent.");
  }
}
