import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';

export default async function Home() {
  const session = await auth();

  if (session?.user?.id) {
    // Logged in — go to first workspace, or onboarding if none.
    const membership = await prisma.workspaceMember.findFirst({
      where: { userId: session.user.id },
      include: { workspace: { select: { slug: true } } },
      orderBy: { createdAt: 'asc' },
    });

    if (membership) {
      redirect(`/w/${membership.workspace.slug}/runbooks`);
    } else {
      redirect('/onboarding');
    }
  }

  return (
    <main className="flex-1 flex items-center justify-center px-6">
      <div className="max-w-xl text-center space-y-8">
        <div className="space-y-3">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">TeamFlow</h1>
          <p className="text-lg text-zinc-600 dark:text-zinc-300">
            Write runbooks your team will actually follow at 3&nbsp;AM.
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <Link
            href="/auth/signin"
            className="inline-flex items-center justify-center rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Sign in
          </Link>
        </div>
        <p className="text-xs text-zinc-500">
          Magic-link auth. No passwords.
        </p>
      </div>
    </main>
  );
}
