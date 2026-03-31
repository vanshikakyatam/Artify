import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Contact() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container px-4">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Contact <span className="text-gradient">Us</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              Reach out for support, partnerships, or questions about your ARTIFY account.
            </p>
          </div>

          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle className="text-2xl font-display">Get in Touch</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
              <div>
                <p className="font-medium text-foreground">Support</p>
                <p>support@artify.example</p>
                <p>Use this for account issues, bug reports, and general help.</p>
              </div>
              <div>
                <p className="font-medium text-foreground">Partnerships</p>
                <p>partnerships@artify.example</p>
                <p>Use this for collaborations, brand requests, or featured placements.</p>
              </div>
              <div>
                <p className="font-medium text-foreground">What to include</p>
                <p>Share your account email, the page you were on, and a short description of the issue or request.</p>
              </div>
            </CardContent>
          </Card>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-display">Response Time</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                We aim to respond to support messages as quickly as possible during business
                hours. If your issue is urgent, mention that in the subject line.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-display">Social</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground leading-relaxed">
                You can also reach us through the social links in the footer for announcements
                and platform updates.
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
