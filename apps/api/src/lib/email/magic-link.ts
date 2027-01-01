import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendMagicLinkEmail(email: string, token: string) {
  const webUrl = process.env.WEB_URL ?? 'http://localhost:5173';
  const link = `${webUrl}/auth/magic?token=${token}`;
  try {
    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL ?? 'info@duhartist.com',
      to: email,
      subject: 'Your sign-in link',
      html: `<p>Click to sign in (expires in 15 minutes):</p><p><a href="${link}">${link}</a></p><p>If you didn't request this, ignore this email.</p>`,
    });
  } catch (err) {
    console.error('Magic link email failed:', err);
    // Don't throw — the endpoint returns 200 regardless; the token is still valid.
  }
}