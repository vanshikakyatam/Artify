import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container px-4">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Terms of <span className="text-gradient">Service</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              These terms describe the basic rules for using ARTIFY.
            </p>
          </div>

          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Use the Platform Responsibly</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                Do not upload harmful, unlawful, or misleading content. Keep your account
                information accurate and respect other users.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Account Access</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                ARTIFY may limit access to accounts that violate the rules or cause harm to the
                platform or its users.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Content Rules</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                Do not upload content that is unlawful, abusive, hateful, or infringing on
                someone else&apos;s rights. Keep artwork titles, descriptions, and profile details
                honest and accurate.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">User Responsibilities</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                You are responsible for your account activity, passwords, and any content you
                share. Please use the app in a respectful way that supports other creators.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-display">Changes</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                We may update these terms as the platform grows. Continued use of ARTIFY means
                you accept the latest version of the terms.
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
