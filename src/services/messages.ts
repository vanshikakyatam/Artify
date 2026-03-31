import { supabase } from "@/integrations/supabase/client";
import { validateTextFields } from "@/services/moderation";

export interface ArtworkMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  artwork_id: string;
  message: string;
  created_at: string;
}

export interface MessageParticipant {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
}

export interface ArtworkMessageThread {
  participant: MessageParticipant;
  messages: ArtworkMessage[];
  lastMessageAt: string;
}

export interface SendArtworkMessageInput {
  sender_id: string;
  receiver_id: string;
  artwork_id: string;
  message: string;
}

export async function listArtworkMessages(
  artworkId: string,
  currentUserId: string,
) {
  const { data, error } = await supabase
    .from("messages")
    .select("id, sender_id, receiver_id, artwork_id, message, created_at")
    .eq("artwork_id", artworkId)
    .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data || []) as ArtworkMessage[];
}

export async function listArtworkMessageThreads(
  artworkId: string,
  currentUserId: string,
) {
  const messages = await listArtworkMessages(artworkId, currentUserId);
  const participantIds = [
    ...new Set(
      messages.map((entry) =>
        entry.sender_id === currentUserId ? entry.receiver_id : entry.sender_id,
      ),
    ),
  ];

  if (participantIds.length === 0) {
    return [] as ArtworkMessageThread[];
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .in("id", participantIds);

  if (error) {
    throw error;
  }

  const participantMap = new Map(
    (data || []).map((profile) => [profile.id, profile as MessageParticipant]),
  );

  const threads = participantIds
    .map((participantId) => {
      const participant = participantMap.get(participantId);
      if (!participant) {
        return null;
      }

      const threadMessages = messages.filter((entry) => {
        const otherId = entry.sender_id === currentUserId ? entry.receiver_id : entry.sender_id;
        return otherId === participantId;
      });

      if (threadMessages.length === 0) {
        return null;
      }

      return {
        participant,
        messages: threadMessages,
        lastMessageAt: threadMessages[threadMessages.length - 1].created_at,
      } satisfies ArtworkMessageThread;
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());

  return threads as ArtworkMessageThread[];
}

export async function sendArtworkMessage(input: SendArtworkMessageInput) {
  const content = input.message.trim();

  await validateTextFields([{ label: "Message", value: content }]);

  const { data, error } = await supabase
    .from("messages")
    .insert({
      sender_id: input.sender_id,
      receiver_id: input.receiver_id,
      artwork_id: input.artwork_id,
      message: content,
    })
    .select("id, sender_id, receiver_id, artwork_id, message, created_at")
    .single();

  if (error || !data) {
    throw error ?? new Error("Message could not be sent.");
  }

  return data as ArtworkMessage;
}
