import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { queryKeys } from "@/lib/queryKeys";
import { supabase } from "@/integrations/supabase/client";
import {
  createEventInvitations,
  createEventRecord,
  uploadEventImage,
} from "@/services/events";
import { EVENT_IMAGE_BUCKET } from "@/services/events";
import {
  logModerationAttempt,
  moderateEventSubmission,
  ModerationError,
} from "@/services/moderation";

export type CreateEventStage =
  | "idle"
  | "validating"
  | "moderating"
  | "uploading"
  | "saving";

export interface CreateEventInput {
  title: string;
  description: string;
  location: string;
  category: string;
  eventDate: string;
  imageFile: File;
  selectedArtistIds: string[];
}

export function useCreateEvent() {
  const queryClient = useQueryClient();
  const { user, profile } = useAuth();
  const [stage, setStage] = useState<CreateEventStage>("idle");

  const mutation = useMutation({
    mutationFn: async (input: CreateEventInput) => {
      if (!user || !profile) {
        throw new ModerationError("You must be signed in to create an event.");
      }

      if (profile.role !== "artist") {
        throw new ModerationError("Only artists can create events.");
      }

      setStage("validating");

      if (!input.title.trim()) {
        throw new ModerationError("Please enter an event title.");
      }

      if (!input.category) {
        throw new ModerationError("Please select an event category.");
      }

      if (!input.eventDate) {
        throw new ModerationError("Please choose an event date.");
      }

      setStage("moderating");
      await moderateEventSubmission(
        {
          title: input.title,
          description: input.description,
          location: input.location,
        },
        input.imageFile,
      );
      await logModerationAttempt({
        userId: profile.id,
        entityType: "event",
        moderationTarget: "event_create",
        status: "approved",
        details: {
          title: input.title,
          category: input.category,
        },
      });

      setStage("uploading");
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        throw new ModerationError("Your session has expired. Please sign in again.");
      }

      const uploadedImage = await uploadEventImage(authData.user.id, input.imageFile);

      try {
        setStage("saving");
        const eventId = await createEventRecord({
          artist_id: profile.id,
          title: input.title.trim(),
          description: input.description.trim() || null,
          image_url: uploadedImage.publicUrl,
          location: input.location.trim() || null,
          event_date: new Date(input.eventDate).toISOString(),
          category: input.category,
        });

        await createEventInvitations(eventId, input.selectedArtistIds, profile.id);
        return { eventId };
      } catch (error) {
        await supabase.storage.from(EVENT_IMAGE_BUCKET).remove([uploadedImage.filePath]);
        throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
    },
    onSettled: () => {
      setStage("idle");
    },
    onError: async (error) => {
      if (!profile) return;

      await logModerationAttempt({
        userId: profile.id,
        entityType: "event",
        moderationTarget: "event_create",
        status: error instanceof ModerationError ? "rejected" : "error",
        reason: error instanceof Error ? error.message : "Unknown moderation failure",
      });
    },
  });

  return {
    ...mutation,
    stage,
  };
}
