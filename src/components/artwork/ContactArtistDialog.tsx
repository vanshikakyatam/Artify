import { useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  listArtworkMessageThreads,
  sendArtworkMessage,
  type ArtworkMessageThread,
} from "@/services/messages";

interface ContactArtistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  artworkId: string;
  senderId: string | null;
  receiverId: string;
  artistName: string;
  isArtworkOwner: boolean;
}

const MESSAGE_MAX_LENGTH = 2000;

export function ContactArtistDialog({
  open,
  onOpenChange,
  artworkId,
  senderId,
  receiverId,
  artistName,
  isArtworkOwner,
}: ContactArtistDialogProps) {
  const [threads, setThreads] = useState<ArtworkMessageThread[]>([]);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !senderId) {
      return;
    }

    void (async () => {
      setLoadingMessages(true);
      setError("");

      try {
        const nextThreads = await listArtworkMessageThreads(artworkId, senderId);
        setThreads(nextThreads);

        setSelectedParticipantId((current) => {
          if (!isArtworkOwner) {
            return receiverId;
          }

          if (current && nextThreads.some((thread) => thread.participant.id === current)) {
            return current;
          }

          return nextThreads[0]?.participant.id ?? null;
        });
      } catch (loadError) {
        console.error("Error loading messages:", loadError);
        setError("Failed to load previous messages.");
      } finally {
        setLoadingMessages(false);
      }
    })();
  }, [artworkId, isArtworkOwner, open, receiverId, senderId]);

  const selectedThread =
    threads.find((thread) => thread.participant.id === selectedParticipantId) ?? null;
  const visibleMessages = selectedThread?.messages ?? [];
  const activeReceiverId = isArtworkOwner ? selectedParticipantId : receiverId;
  const activeConversationName = isArtworkOwner
    ? selectedThread?.participant.display_name || selectedThread?.participant.username || "Buyer"
    : artistName;

  const handleSend = async () => {
    if (!senderId || sending) {
      return;
    }

    if (!activeReceiverId) {
      toast.error(isArtworkOwner ? "Select an enquiry first" : "Conversation is not ready yet");
      return;
    }

    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      toast.error("Message cannot be empty");
      return;
    }

    if (trimmedMessage.length > MESSAGE_MAX_LENGTH) {
      toast.error(`Messages must be ${MESSAGE_MAX_LENGTH} characters or less`);
      return;
    }

    setSending(true);
    setError("");

    try {
      const createdMessage = await sendArtworkMessage({
        sender_id: senderId,
        receiver_id: activeReceiverId,
        artwork_id: artworkId,
        message: trimmedMessage,
      });

      setThreads((current) => {
        const existingIndex = current.findIndex(
          (thread) => thread.participant.id === activeReceiverId,
        );

        if (existingIndex === -1) {
          return current;
        }

        const updatedThread = {
          ...current[existingIndex],
          messages: [...current[existingIndex].messages, createdMessage],
          lastMessageAt: createdMessage.created_at,
        };

        return [updatedThread, ...current.filter((_, index) => index !== existingIndex)];
      });
      setMessage("");
      toast.success("Message sent successfully");
    } catch (sendError) {
      console.error("Error sending message:", sendError);
      setError("Failed to send message. Please try again.");
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-4xl overflow-hidden p-0">
        <div className="flex max-h-[85vh] flex-col overflow-hidden p-6">
        <DialogHeader>
          <DialogTitle>{isArtworkOwner ? "Artwork Inquiries" : `Contact ${artistName}`}</DialogTitle>
          <DialogDescription>
            {isArtworkOwner
              ? "Choose an enquiry to see the buyer name, read messages, and reply."
              : "Send a message about this artwork and continue the conversation here."}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 grid min-h-0 flex-1 gap-4 overflow-hidden md:grid-cols-[240px_minmax(0,1fr)]">
          {isArtworkOwner ? (
            <div className="flex min-h-0 flex-col rounded-xl border border-border bg-muted/20 p-2">
              <div className="mb-2 px-2 pt-2 text-sm font-medium">Enquiries</div>
              <div className="min-h-0 space-y-2 overflow-y-auto pr-1">
                {loadingMessages ? (
                  <div className="flex items-center justify-center py-8 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                ) : threads.length === 0 ? (
                  <p className="px-2 py-6 text-sm text-muted-foreground">
                    No enquiries yet.
                  </p>
                ) : (
                  threads.map((thread) => {
                    const buyerName =
                      thread.participant.display_name || thread.participant.username || "Buyer";

                    return (
                      <button
                        key={thread.participant.id}
                        type="button"
                        onClick={() => setSelectedParticipantId(thread.participant.id)}
                        className={`w-full rounded-lg px-3 py-3 text-left transition-colors ${
                          selectedParticipantId === thread.participant.id
                            ? "bg-background shadow-sm"
                            : "hover:bg-background/70"
                        }`}
                      >
                        <p className="font-medium">{buyerName}</p>
                        <p className="text-xs text-muted-foreground">
                          @{thread.participant.username}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {new Date(thread.lastMessageAt).toLocaleString()}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}

          <div className="flex min-h-0 flex-col space-y-4 overflow-hidden">
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-xl border border-border bg-muted/20 p-4 pr-3">
              {!isArtworkOwner && loadingMessages ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : visibleMessages.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {isArtworkOwner ? "Select an enquiry to view messages." : "No messages yet. Start the conversation."}
                </p>
              ) : (
                <>
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {isArtworkOwner ? `Buyer: ${activeConversationName}` : `Artist: ${artistName}`}
                  </p>
                  {visibleMessages.map((entry) => {
                    const sentByCurrentUser = entry.sender_id === senderId;

                    return (
                      <div
                        key={entry.id}
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                          sentByCurrentUser
                            ? "ml-auto bg-primary text-primary-foreground"
                            : "bg-background text-foreground border border-border"
                        }`}
                      >
                        <p className="mb-1 text-xs opacity-80">
                          {sentByCurrentUser ? "You" : activeConversationName}
                        </p>
                        <p className="whitespace-pre-wrap leading-6">{entry.message}</p>
                        <p className="mt-2 text-[11px] opacity-75">
                          {new Date(entry.created_at).toLocaleString()}
                        </p>
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <Textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={
                isArtworkOwner
                  ? activeReceiverId
                    ? `Reply to ${activeConversationName}...`
                    : "Select an enquiry to reply."
                  : `Write a message to ${artistName}...`
              }
              rows={5}
              maxLength={MESSAGE_MAX_LENGTH}
              disabled={sending || !activeReceiverId}
            />
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            type="button"
            variant="hero"
            onClick={() => void handleSend()}
            disabled={sending || !activeReceiverId}
          >
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Send
              </>
            )}
          </Button>
        </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
