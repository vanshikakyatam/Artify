import { Heart, Eye, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";

interface ArtworkCardProps {
  id: string;
  title: string;
  imageUrl: string;
  artistName: string;
  artistAvatar?: string;
  category: string;
  likes: number;
  views: number;
  comments: number;
}

export function ArtworkCard({
  id,
  title,
  imageUrl,
  artistName,
  artistAvatar,
  category,
  likes,
  views,
  comments,
}: ArtworkCardProps) {
  return (
    <Link to={`/artwork/${id}`} className="group block">
      <div className="relative overflow-hidden rounded-xl bg-card shadow-card transition-all duration-500 hover:shadow-elevated hover:-translate-y-2">
        {/* Image Container */}
        <div className="aspect-[4/5] overflow-hidden">
          <img
            src={imageUrl}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {/* Category Badge */}
          <div className="absolute top-4 left-4">
            <span className="px-3 py-1 text-xs font-medium bg-background/80 backdrop-blur-sm rounded-full capitalize">
              {category.replace("_", " ")}
            </span>
          </div>
          
          {/* Stats Overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
            <div className="flex items-center gap-4 text-sm text-foreground/80">
              <span className="flex items-center gap-1">
                <Heart className="h-4 w-4" />
                {likes}
              </span>
              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" />
                {views}
              </span>
              <span className="flex items-center gap-1">
                <MessageCircle className="h-4 w-4" />
                {comments}
              </span>
            </div>
          </div>
        </div>
        
        {/* Content */}
        <div className="p-4">
          <h3 className="font-display font-semibold text-lg truncate group-hover:text-primary transition-colors">
            {title}
          </h3>
          <div className="flex items-center gap-2 mt-2">
            {artistAvatar ? (
              <img
                src={artistAvatar}
                alt={artistName}
                className="h-6 w-6 rounded-full object-cover"
              />
            ) : (
              <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                {artistName.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-sm text-muted-foreground">{artistName}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
