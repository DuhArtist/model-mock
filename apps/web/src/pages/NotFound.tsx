import { ButtonLink } from '@/components/primitives/ButtonLink';
import { Container } from '@/components/layout/Container';

export default function NotFound() {
  return (
    <Container size="narrow" className="py-32 text-center">
      <h1 className="type-display mb-4">Not found</h1>
      <p className="type-body-lg mb-8 text-muted-foreground">
        That page doesn't exist. Try the gallery?
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink to="/art">Browse art</ButtonLink>
        <ButtonLink to="/" variant="outline">
          Back home
        </ButtonLink>
      </div>
    </Container>
  );
}