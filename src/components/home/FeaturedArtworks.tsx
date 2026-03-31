import { ArtworkCard } from "@/components/artwork/ArtworkCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useFeaturedArtworks } from "@/hooks/queries/useArtworks";

export function FeaturedArtworks() {
  const { data: featuredArtworks = [], isLoading: loading } = useFeaturedArtworks(4);

  return (
    <section className="py-24 bg-gradient-dark">
      <div className="container px-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
              <span className="text-gradient">Featured Artworks</span>
            </h2>
            <p className="max-w-xl text-gradient">
              Explore our curated selection of exceptional artworks from talented
              artists around the world.
            </p>
          </div>
          <Link to="/explore">
            <Button variant="outline" className="group">
              View All Artworks
              <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : featuredArtworks.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card/70 p-8 text-center text-foreground/90">
            No featured artworks are published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredArtworks.map((artwork, index) => (
              <div key={artwork.id} className={`animate-fade-in-up stagger-${index + 1}`}>
                <ArtworkCard
                  id={artwork.id}
                  title={artwork.title}
                  imageUrl={artwork.image_url}
                  artistName={artwork.artist?.display_name || artwork.artist?.username || "Unknown Artist"}
                  artistAvatar={artwork.artist?.avatar_url || undefined}
                  category={artwork.category}
                  likes={artwork.stats.likes}
                  views={artwork.stats.views}
                  comments={artwork.stats.comments}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
