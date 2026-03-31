import { useState } from "react";
import { Filter, Grid, LayoutList, Loader2, Search } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ArtworkCard } from "@/components/artwork/ArtworkCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useArtworkList } from "@/hooks/queries/useArtworks";

const categories = [
  "all",
  "painting",
  "sculpture",
  "photography",
  "digital",
  "shoe art",
  "drawing",
  "mandala",
  "indian",
  "other",
];

export default function ExplorePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const { data: artworks = [], isLoading: loading } = useArtworkList();

  const filteredArtworks = artworks.filter((artwork) => {
    const artistName = artwork.artist?.display_name || artwork.artist?.username || "";
    const matchesSearch =
      artwork.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      artistName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || artwork.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container px-4">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Explore <span className="text-gradient">Artworks</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              Discover stunning artworks from talented artists around the world.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 mb-8">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search artworks or artists..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              {categories.map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                  className="capitalize"
                >
                  {category.replace("_", " ")}
                </Button>
              ))}
            </div>

            <div className="flex gap-2 ml-auto">
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="icon"
                onClick={() => setViewMode("grid")}
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="icon"
                onClick={() => setViewMode("list")}
              >
                <LayoutList className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <p className="text-sm text-muted-foreground mb-6">
                Showing {filteredArtworks.length} artworks
              </p>

              <div
                className={`grid gap-6 ${
                  viewMode === "grid"
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    : "grid-cols-1 md:grid-cols-2"
                }`}
              >
                {filteredArtworks.map((artwork, index) => (
                  <div key={artwork.id} className={`animate-fade-in stagger-${(index % 4) + 1}`}>
                    <ArtworkCard
                      id={artwork.id}
                      title={artwork.title}
                      imageUrl={artwork.image_url}
                      artistName={artwork.artist?.display_name || artwork.artist?.username || "Unknown"}
                      artistAvatar={artwork.artist?.avatar_url || undefined}
                      category={artwork.category}
                      likes={artwork.stats?.likes || 0}
                      views={artwork.stats?.views || 0}
                      comments={artwork.stats?.comments || 0}
                    />
                  </div>
                ))}
              </div>

              {filteredArtworks.length === 0 && (
                <div className="text-center py-16">
                  <Filter className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No artworks found</h3>
                  <p className="text-muted-foreground">
                    Try adjusting your search or filter criteria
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
