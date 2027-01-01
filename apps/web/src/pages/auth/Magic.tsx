import { useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useVerifyMagicLink } from '@/lib/queries/fan-auth';
import { Container } from '@/components/layout/Container';

export default function FanMagic() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const verify = useVerifyMagicLink();
  const attempted = useRef(false);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;
    verify
      .mutateAsync(token)
      .then(() => {
        toast.success('Signed in.');
        navigate('/', { replace: true });
      })
      .catch(() => {
        toast.error('Link invalid or expired.');
      });
  }, [token, navigate, verify]);

  return (
    <Container size="narrow" className="py-section">
      <h1 className="type-h1 mb-2">Signing you in…</h1>
      {!token && (
        <p className="type-body text-muted-foreground">
          Missing token.{' '}
          <Link to="/auth/login" className="underline hover:text-foreground">
            Back to sign in
          </Link>
          .
        </p>
      )}
    </Container>
  );
}