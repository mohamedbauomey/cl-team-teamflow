import type { NextAuthConfig } from 'next-auth';
import EmailProvider from 'next-auth/providers/email';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { Resend } from 'resend';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';

const transport = process.env.EMAIL_TRANSPORT ?? 'console';
const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'database' },
  pages: {
    signIn: '/auth/signin',
    verifyRequest: '/auth/verify',
  },
  providers: [
    EmailProvider({
      // EmailProvider in NextAuth v5 uses nodemailer; we override
      // sendVerificationRequest entirely so server config is unused, but the
      // SDK still wants a placeholder value.
      server: 'smtp://placeholder:placeholder@localhost:25',
      from: process.env.EMAIL_FROM ?? 'dev@teamflow.local',
      maxAge: 60 * 60, // 60 min — reproduction note M12: book had 15 min; longer is safer
      async sendVerificationRequest({ identifier: email, url }) {
        if (transport === 'resend' && resend) {
          await resend.emails.send({
            from: process.env.EMAIL_FROM ?? 'onboarding@resend.dev',
            to: email,
            subject: 'Sign in to TeamFlow',
            html: `
              <p>Click the link below to sign in:</p>
              <p><a href="${url}">${url}</a></p>
              <p>This link expires in 60 minutes.</p>
              <p>If you didn't request this, you can safely ignore this email.</p>
            `.trim(),
          });
          logger.info('auth.magiclink.sent', { transport: 'resend', email });
        } else {
          // Dev fallback: print to stdout so the developer can click it
          logger.info('auth.magiclink.console', { email, url });
          // eslint-disable-next-line no-console
          console.log(`\n\n========== MAGIC LINK ==========\nTo: ${email}\nURL: ${url}\n================================\n\n`);
        }
      },
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
  },
};
