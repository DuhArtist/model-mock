import { Link } from 'react-router-dom';
import type { Artwork } from '@duhartist/shared';
import { cloudinaryGrid } from '@/lib/cloudinary';

interface ArtTileProps {
  artwork: Artwork;
  priority?: boolean;
}

export function ArtTile({ artwork, priority = false }: ArtTileProps) {
  return (
    <Link
      to={`/art/${artwork.slug}`}
      className="group block overflow-hidden rounded-lg border transition-shadow hover:shadow-lg"
    >
      <div className="aspect-[3/4] overflow-hidden bg-muted">
        <img
          src={cloudinaryGrid(artwork.imageUrl)}
          alt={artwork.title}
          loading={priority ? 'eager' : 'lazy'}
          {...(priority ? { fetchpriority: 'high' } : {})}
          className="h-full w-full object-contain transition-transform group-hover:scale-105"
        />
      </div>
      <div className="p-4">
        <h3 className="type-h3">{artwork.title}</h3>
        {artwork.medium && (
          <p className="type-caption mt-1 text-muted-foreground">
            {artwork.medium}
            {artwork.year && ` · ${artwork.year}`}
          </p>
        )}
      </div>
    </Link>
  );
}