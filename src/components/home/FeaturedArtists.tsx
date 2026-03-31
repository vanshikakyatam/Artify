import { ArtistCard } from "@/components/artist/ArtistCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useFeaturedArtists } from "@/hooks/queries/useArtists";

export function FeaturedArtists() {
  const { data: featuredArtists = [], isLoading: loading } = useFeaturedArtists(3);

  return (
    <section className="py-24 bg-card">
      <div className="container px-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Trending <span className="text-gradient">Artists</span>
            </h2>
            <p className="text-muted-foreground max-w-xl">
              Discover the creative minds shaping the art world with their
              extraordinary vision and unique perspectives.
            </p>
          </div>
          <Link to="/artists">
            <Button variant="outline" className="group">
              View All Artists
              <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : featuredArtists.length === 0 ? (
          <div className="rounded-2xl border border-border bg-background/60 p-8 text-center text-muted-foreground">
            No artists are available to feature yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredArtists.map((artist, index) => (
              <div key={artist.id} className={`animate-fade-in-up stagger-${index + 1}`}>
                <ArtistCard {...artist} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
