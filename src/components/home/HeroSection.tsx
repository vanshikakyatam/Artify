import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Palette, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import heroBg from "@/assets/hero-bg.jpg";

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src={heroBg}
          alt="Art Gallery"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/40 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 to-transparent" />
      </div>

      {/* Content */}
      <div className="container relative z-10 px-4 py-32">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8 animate-fade-in">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm text-primary font-medium">
              Discover extraordinary art
            </span>
          </div>

          <h1 className="text-5xl md:text-7xl font-display font-bold leading-tight mb-6 animate-fade-in-up">
            Where Art
            <br />
            <span className="text-gradient">Comes Alive</span>
          </h1>

          <p className="text-xl text-muted-foreground max-w-xl mb-10 animate-fade-in-up stagger-1">
            Connect with visionary artists, discover unique masterpieces, and
            immerse yourself in the world's most captivating digital gallery.
          </p>

          <div className="flex flex-wrap gap-4 animate-fade-in-up stagger-2">
            <Link to="/explore">
              <Button variant="hero" size="xl">
                Explore Gallery
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </Link>
            <Link to="/signup?role=artist">
              <Button variant="hero-outline" size="xl">
                Join as Artist
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 mt-16 max-w-md animate-fade-in-up stagger-3">
            <div>
              <p className="text-3xl font-display font-bold text-primary">
                10K+
              </p>
              <p className="text-muted-foreground text-sm">Artists</p>
            </div>
            <div>
              <p className="text-3xl font-display font-bold text-primary">
                50K+
              </p>
              <p className="text-muted-foreground text-sm">Artworks</p>
            </div>
            <div>
              <p className="text-3xl font-display font-bold text-primary">
                100+
              </p>
              <p className="text-muted-foreground text-sm">Events</p>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Elements */}
      <div className="absolute right-10 top-1/4 hidden lg:block animate-float">
        <div className="glass-light rounded-2xl p-4">
          <Palette className="h-8 w-8 text-primary" />
        </div>
      </div>
      <div className="absolute right-32 bottom-1/3 hidden lg:block animate-float stagger-2">
        <div className="glass-light rounded-2xl p-4">
          <Calendar className="h-8 w-8 text-primary" />
        </div>
      </div>
    </section>
  );
}
