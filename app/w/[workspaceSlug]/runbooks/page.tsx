import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { listRunbooks } from '@/lib/repositories/runbooks';
import { canDo } from '@/lib/permissions';

type Params = { workspaceSlug: string };

export default async function RunbooksListPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { workspaceSlug } = await params;
  let ctx;
  try {
    ctx = await requireWorkspaceContext(workspaceSlug);
  } catch {
    notFound();
  }

  const runbooks = await listRunbooks(ctx.workspace.id);

  return (
    <section className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Runbooks</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            {runbooks.length === 0
              ? 'No runbooks yet.'
              : `${runbooks.length} runbook${runbooks.length === 1 ? '' : 's'}.`}
          </p>
        </div>
        {canDo(ctx.member, 'runbook.create') && (
          <Link
            href={`/w/${workspaceSlug}/runbooks/new`}
            className="inline-flex items-center justify-center rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            New runbook
          </Link>
        )}
      </header>

      {runbooks.length === 0 ? (
        <EmptyState slug={workspaceSlug} canCreate={canDo(ctx.member, 'runbook.create')} />
      ) : (
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {runbooks.map((r) => (
            <li key={r.id}>
              <Link
                href={`/w/${workspaceSlug}/runbooks/${r.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
              >
                <div className="space-y-1">
                  <h2 className="font-medium">{r.title}</h2>
                  {r.description && (
                    <p className="text-sm text-zinc-600 dark:text-zinc-300">
                      {r.description}
                    </p>
                  )}
                  <p className="text-xs text-zinc-500">
                    {r._count.steps} step{r._count.steps === 1 ? '' : 's'} ·
                    updated {new Date(r.updatedAt).toLocaleString()}
                  </p>
                </div>
                <span className="text-zinc-400">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EmptyState({ slug, canCreate }: { slug: string; canCreate: boolean }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
      <h3 className="text-lg font-medium">No runbooks yet</h3>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
        Runbooks are ordered procedures your team executes. Start with one for
        your most common on-call task.
      </p>
      {canCreate && (
        <Link
          href={`/w/${slug}/runbooks/new`}
          className="mt-6 inline-flex items-center justify-center rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Create your first runbook
        </Link>
      )}
    </div>
  );
}
