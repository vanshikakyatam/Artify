import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { ContactArtistDialog } from "@/components/artwork/ContactArtistDialog";

const listArtworkMessageThreads = vi.fn();
const sendArtworkMessage = vi.fn();

vi.mock("@/services/messages", () => ({
  listArtworkMessageThreads: (...args: unknown[]) => listArtworkMessageThreads(...args),
  sendArtworkMessage: (...args: unknown[]) => sendArtworkMessage(...args),
}));

describe("ContactArtistDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders seller enquiries with scrollable panes", async () => {
    listArtworkMessageThreads.mockResolvedValue([
      {
        participant: {
          id: "buyer-1",
          username: "buyerone",
          display_name: "Buyer One",
          avatar_url: null,
        },
        messages: [
          {
            id: "message-1",
            sender_id: "buyer-1",
            receiver_id: "artist-1",
            artwork_id: "artwork-1",
            message: "Is this still available?",
            created_at: "2026-03-31T10:00:00.000Z",
          },
        ],
        lastMessageAt: "2026-03-31T10:00:00.000Z",
      },
    ]);

    render(
      <ContactArtistDialog
        open
        onOpenChange={() => {}}
        artworkId="artwork-1"
        senderId="artist-1"
        receiverId="artist-1"
        artistName="Artist Name"
        isArtworkOwner
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Artwork Inquiries")).toBeInTheDocument();
    });

    expect(screen.getByText("Enquiries")).toBeInTheDocument();
    expect(screen.getAllByText("Buyer One").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("@buyerone")).toBeInTheDocument();
    expect(screen.getByText("Is this still available?")).toBeInTheDocument();

    const scrollablePanes = document.body.querySelectorAll(".overflow-y-auto");
    expect(scrollablePanes.length).toBeGreaterThanOrEqual(2);
  });
});
