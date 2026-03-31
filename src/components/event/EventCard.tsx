import { Calendar, MapPin, Users, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { format } from "date-fns";

interface EventCardProps {
  id: string;
  title: string;
  coverImageUrl?: string;
  startDate: string;
  endDate?: string;
  location?: string;
  venueName?: string;
  isVirtual?: boolean;
  attendeesCount: number;
}

export function EventCard({
  id,
  title,
  coverImageUrl,
  startDate,
  endDate,
  location,
  venueName,
  isVirtual,
  attendeesCount,
}: EventCardProps) {
  const formattedDate = format(new Date(startDate), "MMM d, yyyy");
  const formattedTime = format(new Date(startDate), "h:mm a");

  return (
    <Link to={`/events/${id}`} className="group block">
      <div className="relative overflow-hidden rounded-2xl bg-card border border-border transition-all duration-300 hover:border-primary/30 hover:shadow-glow">
        {/* Cover Image */}
        <div className="relative aspect-video overflow-hidden">
          {coverImageUrl ? (
            <img
              src={coverImageUrl}
              alt={title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/20 to-amber-500/20 flex items-center justify-center">
              <Calendar className="h-12 w-12 text-primary" />
            </div>
          )}
          
          {/* Date Badge */}
          <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-sm rounded-lg p-3 text-center min-w-[60px]">
            <p className="text-2xl font-display font-bold text-primary">
              {format(new Date(startDate), "d")}
            </p>
            <p className="text-xs uppercase text-muted-foreground">
              {format(new Date(startDate), "MMM")}
            </p>
          </div>

          {/* Virtual Badge */}
          {isVirtual && (
            <div className="absolute top-4 right-4 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
              <ExternalLink className="h-3 w-3" />
              Virtual
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-5">
          <h3 className="font-display font-semibold text-xl group-hover:text-primary transition-colors line-clamp-2">
            {title}
          </h3>

          <div className="mt-4 space-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>{formattedDate} at {formattedTime}</span>
            </div>
            
            {(location || venueName) && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span>{venueName || location}</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>{attendeesCount} attending</span>
            </div>
          </div>

          <Button variant="hero-outline" className="w-full mt-5">
            View Event
          </Button>
        </div>
      </div>
    </Link>
  );
}
