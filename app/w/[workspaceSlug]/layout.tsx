import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth, signOut } from '@/lib/auth';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { UnauthorizedError, WorkspaceNotFoundError } from '@/lib/errors';
import { notFound } from 'next/navigation';

type Params = { workspaceSlug: string };

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<Params>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  const { workspaceSlug } = await params;

  let ctx;
  try {
    ctx = await requireWorkspaceContext(workspaceSlug);
  } catch (e) {
    if (e instanceof UnauthorizedError) redirect('/auth/signin');
    if (e instanceof WorkspaceNotFoundError) notFound();
    throw e;
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-4">
            <Link
              href={`/w/${ctx.workspace.slug}/runbooks`}
              className="text-base font-bold tracking-tight"
            >
              TeamFlow
            </Link>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <span className="text-sm font-medium">{ctx.workspace.name}</span>
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {ctx.member.role}
            </span>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              href={`/w/${ctx.workspace.slug}/runbooks`}
              className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
            >
              Runbooks
            </Link>
            <Link
              href={`/w/${ctx.workspace.slug}/audit`}
              className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
            >
              Audit log
            </Link>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-zinc-500">{ctx.user.email}</span>
            <form
              action={async () => {
                'use server';
                await signOut({ redirectTo: '/' });
              }}
            >
              <button
                type="submit"
                className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</div>
    </div>
  );
}
