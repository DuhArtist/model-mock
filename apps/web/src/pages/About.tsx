import { ButtonLink } from '@/components/primitives/ButtonLink';
import { Container } from '@/components/layout/Container';

const PORTRAIT_SRC = '/brand/logo-wordmark-black.svg';

export default function About() {
  return (
    <Container size="default" className="py-section">
      <h1 className="type-h2">About</h1>
      <p className="type-caption mb-8 text-muted-foreground">
        The artist behind the work
      </p>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:items-start">
        {/* Portrait — left on md+ */}
        <div className="flex items-center justify-center overflow-hidden rounded-lg bg-muted p-6">
          <img
            src={PORTRAIT_SRC}
            alt="DuhArtist"
            className="h-auto max-w-full"
          />
        </div>

        {/* Bio — right */}
        <div>
          <div className="type-body space-y-4 text-muted-foreground">
            <p>
              DuhArtist is a project at the intersection of visual art and
              music. Every artwork has a sound; every release has a visual
              companion.
            </p>
            <p>
              The site will let you browse pieces, hear the music that pairs
              with them, and pick up prints when they're available.
            </p>
          </div>
          <div className="mt-10">
            <ButtonLink to="/contact" variant="outline">
              Get in touch
            </ButtonLink>
          </div>
        </div>
      </div>
    </Container>
  );
}