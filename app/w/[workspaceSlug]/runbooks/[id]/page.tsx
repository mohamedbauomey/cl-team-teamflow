import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { getRunbook } from '@/lib/repositories/runbooks';
import { canDo } from '@/lib/permissions';

type Params = { workspaceSlug: string; id: string };

export default async function RunbookDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { workspaceSlug, id } = await params;
  let ctx;
  try {
    ctx = await requireWorkspaceContext(workspaceSlug);
  } catch {
    notFound();
  }

  const runbook = await getRunbook(ctx.workspace.id, id, { withSteps: true });
  if (!runbook) notFound();

  const steps = 'steps' in runbook ? runbook.steps ?? [] : [];
  const canEdit = canDo(ctx.member, 'step.create', { ownerId: runbook.ownerId });

  return (
    <section className="space-y-6 max-w-3xl">
      <header className="space-y-2">
        <Link
          href={`/w/${workspaceSlug}/runbooks`}
          className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
        >
          ← Back to runbooks
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold">{runbook.title}</h1>
            {runbook.description && (
              <p className="text-zinc-600 dark:text-zinc-300">{runbook.description}</p>
            )}
            <p className="text-xs text-zinc-500">
              Updated {new Date(runbook.updatedAt).toLocaleString()}
            </p>
          </div>
          {canEdit && (
            <Link
              href={`/w/${workspaceSlug}/runbooks/${id}/edit`}
              className="inline-flex shrink-0 items-center justify-center rounded-md border border-zinc-200 px-3 py-1.5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800"
            >
              Edit steps
            </Link>
          )}
        </div>
      </header>

      {steps.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <p>
            This runbook has no steps yet.{' '}
            {canEdit && (
              <Link
                href={`/w/${workspaceSlug}/runbooks/${id}/edit`}
                className="font-medium underline underline-offset-2"
              >
                Add the first one →
              </Link>
            )}
          </p>
        </div>
      ) : (
        <ol className="space-y-3">
          {steps.map((step, idx) => (
            <li
              key={step.id}
              className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <h3 className="font-medium">
                {idx + 1}. {step.title}
              </h3>
              <pre className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">
                {step.body}
              </pre>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
