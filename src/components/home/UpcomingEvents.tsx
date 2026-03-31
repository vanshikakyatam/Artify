import { EventCard } from "@/components/event/EventCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { useEventCards } from "@/hooks/queries/useEvents";

export function UpcomingEvents() {
  const { data: events = [] } = useEventCards(3);

  return (
    <section className="py-24 bg-gradient-dark">
      <div className="container px-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-4">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="text-sm text-primary font-medium">
                Exhibitions & Events
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
              <span className="text-gradient">Upcoming Events</span>
            </h2>
            <p className="max-w-xl text-gradient">
              Join exclusive exhibitions, virtual showcases, and artistic gatherings
              that bring the art community together.
            </p>
          </div>
          <Link to="/events">
            <Button variant="outline" className="group">
              View All Events
              <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event, index) => (
            <div key={event.id} className={`animate-fade-in-up stagger-${index + 1}`}>
              <EventCard {...event} />
            </div>
          ))}
        </div>

        {events.length === 0 && (
          <div className="mt-8 rounded-2xl border border-border bg-card/70 p-8 text-center text-foreground/90">
            No upcoming events are published yet.
          </div>
        )}
      </div>
    </section>
  );
}
