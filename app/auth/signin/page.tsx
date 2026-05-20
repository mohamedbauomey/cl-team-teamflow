import { signIn } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  return (
    <main className="flex-1 flex items-center justify-center px-6">
      <div className="w-full max-w-md space-y-6 rounded-lg border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold">Sign in to TeamFlow</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            Enter your email and we&apos;ll send you a sign-in link.
          </p>
        </header>

        <SignInError searchParams={searchParams} />

        <form
          action={async (formData) => {
            'use server';
            const email = String(formData.get('email') ?? '').trim();
            if (!email) {
              redirect('/auth/signin?error=missing-email');
            }
            await signIn('email', { email, redirectTo: '/' });
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium">
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              required
              autoComplete="email"
              autoFocus
              placeholder="you@company.com"
              className="block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Send sign-in link
          </button>
        </form>

        <p className="text-xs text-zinc-500">
          By signing in you agree to our terms and privacy policy.
        </p>
      </div>
    </main>
  );
}

async function SignInError({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (!error) return null;
  const messages: Record<string, string> = {
    'missing-email': 'Please enter your email address.',
    EmailSignin: "We couldn't send the email. Try again or contact support.",
    Verification: 'That sign-in link has expired. Request a new one.',
  };
  return (
    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-200">
      {messages[error] ?? error}
    </div>
  );
}
