import { Button } from "@/components/ui/button";
import { ArrowRight, Palette, Users, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  {
    icon: Palette,
    title: "Share Your Art",
    description:
      "Upload your masterpieces, organize collections, and let the world discover your unique creative vision.",
  },
  {
    icon: Users,
    title: "Build Your Following",
    description:
      "Connect with art enthusiasts, fellow artists, and collectors who appreciate your work.",
  },
  {
    icon: ShoppingBag,
    title: "Sell Your Work",
    description:
      "Set your prices, reach global buyers, and turn your passion into a sustainable career.",
  },
];

export function CTASection() {
  return (
    <section className="py-24 bg-card relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl" />
      </div>

      <div className="container px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-4xl md:text-5xl font-display font-bold mb-6">
            Ready to Share Your
            <br />
            <span className="text-gradient">Creative Journey?</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-8">
            Join thousands of artists who are building their careers, connecting
            with collectors, and making their mark on the art world.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/signup?role=artist">
              <Button variant="hero" size="xl">
                Start as Artist
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </Link>
            <Link to="/explore">
              <Button variant="hero-outline" size="xl">
                Explore as Collector
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className={`text-center p-8 rounded-2xl bg-muted/50 border border-border hover:border-primary/30 transition-all duration-300 animate-fade-in-up stagger-${index + 1}`}
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-6">
                <feature.icon className="h-8 w-8 text-primary" />
              </div>
              <h3 className="font-display font-semibold text-xl mb-3">
                {feature.title}
              </h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
