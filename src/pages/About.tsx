import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function About() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container px-4">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              About <span className="text-gradient">ARTIFY</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              ARTIFY is a home for discovering artists, artworks, events, and creative
              communities in one place.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Our Mission</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                We help artists share their work, collectors discover new voices, and
                audiences connect with creative stories that matter.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">What You Can Do</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                Explore artworks, follow artists, join events, manage your profile, and
                keep up with the people you care about.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Who It&apos;s For</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                ARTIFY is built for artists who want visibility, collectors who want discovery,
                and communities that want a clean place to engage with art.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Core Values</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                We keep the experience simple, respectful, and focused on the work itself. The
                platform is designed to make art easy to browse and easy to share.
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
