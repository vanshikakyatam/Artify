import { useState } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EventCard } from "@/components/event/EventCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Calendar, MapPin, Monitor, Loader2, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEventCards } from "@/hooks/queries/useEvents";

const filterOptions = [
  { value: "all", label: "All Events", icon: Calendar },
  { value: "in-person", label: "In-Person", icon: MapPin },
  { value: "virtual", label: "Virtual", icon: Monitor },
];

export default function EventsPage() {
  const { profile } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const { data: events = [], isLoading: loading } = useEventCards();

  const filteredEvents = events.filter((event) => {
    const normalizedLocation = event.location?.toLowerCase() || "";
    const matchesSearch =
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      normalizedLocation.includes(searchQuery.toLowerCase()) ||
      event.category?.toLowerCase().includes(searchQuery.toLowerCase());

    const isVirtualEvent =
      normalizedLocation.includes("online") || normalizedLocation.includes("virtual");
    const matchesFilter =
      filterType === "all" ||
      (filterType === "virtual" && isVirtualEvent) ||
      (filterType === "in-person" && !isVirtualEvent);

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container px-4">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Upcoming <span className="text-gradient">Events</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              Join exclusive art exhibitions, virtual showcases, and creative gatherings.
              Connect with artists and collectors at events near you or online.
            </p>
            {profile?.role === "artist" && (
              <Link to="/events/create">
                <Button variant="hero" className="mt-6 gap-2">
                  <Plus className="h-4 w-4" />
                  Create Event
                </Button>
              </Link>
            )}
          </div>

          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex gap-2">
              {filterOptions.map((option) => (
                <Button
                  key={option.value}
                  variant={filterType === option.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterType(option.value)}
                  className="gap-2"
                >
                  <option.icon className="h-4 w-4" />
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <p className="text-sm text-muted-foreground mb-6">
                Showing {filteredEvents.length} events
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredEvents.map((event, index) => (
                  <div key={event.id} className={`animate-fade-in stagger-${(index % 3) + 1}`}>
                    <EventCard {...event} />
                  </div>
                ))}
              </div>

              {filteredEvents.length === 0 && (
                <div className="text-center py-16">
                  <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No events found</h3>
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
