import { ButtonLink } from '@/components/primitives/ButtonLink';
import { Container } from '@/components/layout/Container';

export default function About() {
  return (
    <Container size="narrow" className="py-section">
      <h1 className="type-h1 mb-6">About</h1>
      <div className="type-body space-y-4 text-muted-foreground">
        <p>
          DuhArtist is a project at the intersection of visual art and music.
          Every artwork has a sound; every release has a visual companion.
        </p>
        <p>
          The site will let you browse pieces, hear the music that pairs with
          them, and pick up prints when they're available.
        </p>
      </div>
      <div className="mt-10">
        <ButtonLink to="/contact" variant="outline">
          Get in touch
        </ButtonLink>
      </div>
    </Container>
  );
}