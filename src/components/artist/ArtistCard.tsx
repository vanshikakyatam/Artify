import { Button } from "@/components/ui/button";
import { BadgeCheck } from "lucide-react";
import { Link } from "react-router-dom";

interface ArtistCardProps {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  followers: number;
  artworksCount: number;
  isVerified?: boolean;
}

export function ArtistCard({
  id,
  username,
  displayName,
  avatarUrl,
  bio,
  followers,
  artworksCount,
  isVerified,
}: ArtistCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-card border border-border p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-glow">
      <div className="flex flex-col items-center text-center">
        {/* Avatar */}
        <div className="relative mb-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-24 w-24 rounded-full object-cover ring-4 ring-background shadow-lg"
            />
          ) : (
            <div className="h-24 w-24 rounded-full bg-gradient-to-br from-primary to-amber-500 flex items-center justify-center text-3xl font-display font-bold text-primary-foreground ring-4 ring-background shadow-lg">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
          {isVerified && (
            <div className="absolute -bottom-1 -right-1 bg-primary rounded-full p-1">
              <BadgeCheck className="h-5 w-5 text-primary-foreground" />
            </div>
          )}
        </div>

        {/* Name */}
        <h3 className="font-display font-semibold text-lg flex items-center gap-2">
          {displayName}
        </h3>
        <p className="text-sm text-muted-foreground">@{username}</p>

        {/* Bio */}
        {bio && (
          <p className="mt-3 text-sm text-muted-foreground line-clamp-2">{bio}</p>
        )}

        {/* Stats */}
        <div className="flex items-center gap-6 mt-4 text-sm">
          <div className="text-center">
            <p className="font-semibold">{artworksCount}</p>
            <p className="text-muted-foreground">Artworks</p>
          </div>
          <div className="text-center">
            <p className="font-semibold">{followers}</p>
            <p className="text-muted-foreground">Followers</p>
          </div>
        </div>

        {/* Actions */}
        <Link to={`/artist/${username}`} className="mt-6 w-full">
          <Button variant="outline" className="w-full">
            View Profile
          </Button>
        </Link>
      </div>
    </div>
  );
}
