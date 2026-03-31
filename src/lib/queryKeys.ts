export const queryKeys = {
  artworks: {
    all: ["artworks"] as const,
    list: () => [...queryKeys.artworks.all, "list"] as const,
    featured: () => [...queryKeys.artworks.all, "featured"] as const,
    detail: (id: string) => [...queryKeys.artworks.all, "detail", id] as const,
    byArtist: (artistId: string) => [...queryKeys.artworks.all, "artist", artistId] as const,
    stats: (artworkIds: string[]) => [...queryKeys.artworks.all, "stats", ...artworkIds] as const,
  },
  artists: {
    all: ["artists"] as const,
    list: () => [...queryKeys.artists.all, "list"] as const,
    featured: () => [...queryKeys.artists.all, "featured"] as const,
    detail: (username: string) => [...queryKeys.artists.all, "detail", username] as const,
  },
  events: {
    all: ["events"] as const,
    list: () => [...queryKeys.events.all, "list"] as const,
    detail: (id: string) => [...queryKeys.events.all, "detail", id] as const,
  },
  profile: {
    all: ["profile"] as const,
    mine: (profileId: string) => [...queryKeys.profile.all, "mine", profileId] as const,
    following: (profileId: string) => [...queryKeys.profile.all, "following", profileId] as const,
    invitations: (profileId: string) => [...queryKeys.profile.all, "invitations", profileId] as const,
  },
};
