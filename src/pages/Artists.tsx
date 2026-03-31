import { useState } from "react";
import { Loader2, Search, Users } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ArtistCard } from "@/components/artist/ArtistCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useArtists } from "@/hooks/queries/useArtists";

const sortOptions = [
  { value: "followers", label: "Most Followers" },
  { value: "artworks", label: "Most Artworks" },
  { value: "recent", label: "Recently Joined" },
];

export default function ArtistsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("followers");
  const { data: artists = [], isLoading: loading } = useArtists();

  const filteredArtists = artists
    .filter((artist) => {
      const query = searchQuery.toLowerCase();
      return (
        artist.displayName.toLowerCase().includes(query) ||
        artist.username.toLowerCase().includes(query) ||
        (artist.bio?.toLowerCase().includes(query) ?? false)
      );
    })
    .sort((a, b) => {
      if (sortBy === "followers") return b.followers - a.followers;
      if (sortBy === "artworks") return b.artworksCount - a.artworksCount;
      if (sortBy === "recent") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return 0;
    });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container px-4">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Discover <span className="text-gradient">Artists</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              Connect with talented artists from around the world. Follow your favorites,
              explore their collections, and support their creative journeys.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search artists..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              {sortOptions.map((option) => (
                <Button
                  key={option.value}
                  variant={sortBy === option.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSortBy(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          {!loading && (
            <p className="text-sm text-muted-foreground mb-6">
              Showing {filteredArtists.length} artist{filteredArtists.length !== 1 ? "s" : ""}
            </p>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredArtists.map((artist, index) => (
                  <div key={artist.id} className={`animate-fade-in stagger-${(index % 3) + 1}`}>
                    <ArtistCard {...artist} />
                  </div>
                ))}
              </div>

              {filteredArtists.length === 0 && (
                <div className="text-center py-16">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No artists found</h3>
                  <p className="text-muted-foreground">
                    Try adjusting your search criteria
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
