export default function VerifyPage() {
  return (
    <main className="flex-1 flex items-center justify-center px-6">
      <div className="w-full max-w-md space-y-4 rounded-lg border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto h-12 w-12 rounded-full bg-zinc-100 flex items-center justify-center text-2xl dark:bg-zinc-800">
          ✉️
        </div>
        <h1 className="text-2xl font-bold">Check your email</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          We sent a sign-in link to your inbox. Click it to continue.
        </p>
        <p className="text-xs text-zinc-500">
          The link expires in 60 minutes. If it doesn&apos;t arrive in a few
          minutes, check spam or request a new one.
        </p>
        <a
          href="/auth/signin"
          className="inline-block text-sm font-medium text-zinc-900 underline underline-offset-2 dark:text-white"
        >
          Try a different email
        </a>
      </div>
    </main>
  );
}
