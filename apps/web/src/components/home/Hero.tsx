import { useEffect } from 'react';
import { ButtonLink } from '@/components/primitives/ButtonLink';
import { Container } from '@/components/layout/Container';
import { cloudinaryHero } from '@/lib/cloudinary';
import type { Artwork } from '@duhartist/shared';

interface HeroProps {
  artworks: Artwork[];   // up to 3; fewer degrades
}

export function Hero({ artworks }: HeroProps) {
  const row = artworks.slice(0, 3);

  return (
    <section className="relative border-b border-border py-section">
      {/* Background image layer — dark veil so white text reads */}
      <img
        src="/brand/hero-bg.webp"
        srcSet="/brand/hero-bg-800.webp 800w,
                /brand/hero-bg-1200.webp 1200w,
                /brand/hero-bg.webp 1600w"
        sizes="(max-width: 768px) 100vw, 50vw"
        alt=""
        width={1600}
        height={2473}
        loading="eager"
        rel="preload"
        {...{ fetchpriority: 'high' }}
        className="absolute inset-0 h-full w-full object-top center  object-cover"
      />
      <Container size="default" className="relative">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:items-center">
          {/* Copy */}
          <div>
            <h1 className="mb-2">
              <img
                src="/brand/logo-wordmark-white.svg"
                alt="DuhArtist — love color"
                width={1200}
                height={300}
                className="h-20 w-auto sm:h-24"
              />
            </h1>
            <p className="type-body-md mb-6 text-background/90">
              Atlanta pin-up artist and creative, enjoy the music and engage with color. Art and sound from the same soul. 
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/art">View art</ButtonLink>
              <ButtonLink
                to="/music"
                variant="outline"
                className="border-background/40 bg-transparent text-background hover:bg-background/10 hover:text-background"
              >
                Hear music
              </ButtonLink>
            </div>
          </div>

          {/* Gallery — hidden on mobile, 3 across from md up */}
          {row.length > 0 && (
            <div className="hidden grid-cols-3 gap-2 md:grid">
              {row.map((a, i) => (
                <div
                  key={a.id}
                  className="hero-tile overflow-hidden rounded-sm bg-muted"
                >
                  <img
                    src={cloudinaryHero(a.imageUrl)}
                    alt={a.title}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    {...(i === 0 ? { fetchpriority: 'high' } : {})}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}