import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container px-4">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Privacy <span className="text-gradient">Policy</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              A simple summary of how ARTIFY handles profile and activity data.
            </p>
          </div>

          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">What We Store</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                We store the account and profile information needed to run the app, such as
                usernames, profile content, uploads, and activity related to artworks and events.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">How We Use It</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                Data is used to display profiles, support artist discovery, manage events, and
                keep your account working properly.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Sharing</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                We do not sell your personal data. Profile content and artworks you post may be
                visible to other users as part of the platform experience.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Your Choices</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                You can update your profile information, change your visibility settings where
                available, and remove content you no longer want to keep on the platform.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Security</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                We use authentication and access controls to help protect account data. Keep your
                password private and sign out on shared devices.
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
