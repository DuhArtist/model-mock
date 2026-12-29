import axios from 'axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  createContactMessageSchema,
  type CreateContactMessageInput,
} from '@duhartist/shared';
import { useSubmitContactMessage } from '@/lib/queries/contact';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Container } from '@/components/layout/Container';
import { track } from '@/lib/analytics';

const inputClass =
  'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

const textareaClass =
  'flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err) && err.response?.data?.error) {
    return err.response.data.error;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export default function Contact() {
  const submit = useSubmitContactMessage();

  const form = useForm<CreateContactMessageInput>({
    resolver: zodResolver(createContactMessageSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
  try {
    await submit.mutateAsync(values);
    track('contact_submit');
    toast.success('Message sent — I’ll be in touch soon.');
    form.reset();
  } catch (err) {
    toast.error(errorMessage(err, 'Failed to send message'));
  }
});

  const { errors } = form.formState;
  const isSubmitting = submit.isPending;

  return (
    <Container size="narrow" className="py-section">
      <h1 className="type-h1 mb-2">Contact</h1>
      <p className="type-body-lg mb-8 text-muted-foreground">
        Questions about a piece, a commission, or a release? Send a note.
      </p>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <input
            id="name"
            className={inputClass}
            {...form.register('name')}
            disabled={isSubmitting}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
          />
          {errors.name && (
            <p id="name-error" className="type-caption text-destructive">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className={inputClass}
            {...form.register('email')}
            disabled={isSubmitting}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
          {errors.email && (
            <p id="email-error" className="type-caption text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <input
            id="subject"
            className={inputClass}
            {...form.register('subject')}
            disabled={isSubmitting}
            aria-invalid={!!errors.subject}
            aria-describedby={errors.subject ? 'subject-error' : undefined}
          />
          {errors.subject && (
            <p id="subject-error" className="type-caption text-destructive">
              {errors.subject.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="message">Message</Label>
          <textarea
            id="message"
            className={textareaClass}
            {...form.register('message')}
            disabled={isSubmitting}
            aria-invalid={!!errors.message}
            aria-describedby={errors.message ? 'message-error' : undefined}
          />
          {errors.message && (
            <p id="message-error" className="type-caption text-destructive">
              {errors.message.message}
            </p>
          )}
        </div>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending…' : 'Send message'}
        </Button>
      </form>

      <p className="type-body mt-8 text-muted-foreground">
        Or email directly at{' '}
        <a
          href="mailto:iamduhartist@pm.me"
          className="underline hover:text-foreground"
        >
          iamduhartist@pm.me
        </a>
        .
      </p>
    </Container>
  );
}