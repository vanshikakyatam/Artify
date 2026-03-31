import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturedArtworks } from "@/components/home/FeaturedArtworks";
import { FeaturedArtists } from "@/components/home/FeaturedArtists";
import { UpcomingEvents } from "@/components/home/UpcomingEvents";
import { CTASection } from "@/components/home/CTASection";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <HeroSection />
        <FeaturedArtworks />
        <FeaturedArtists />
        <UpcomingEvents />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
