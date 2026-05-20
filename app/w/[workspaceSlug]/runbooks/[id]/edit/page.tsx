import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { getRunbook } from '@/lib/repositories/runbooks';
import { canDo } from '@/lib/permissions';
import { RunbookEditor } from '@/components/runbook-editor';

type Params = { workspaceSlug: string; id: string };

export default async function RunbookEditPage({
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

  const canEdit = canDo(ctx.member, 'step.create', { ownerId: runbook.ownerId });
  const steps = ('steps' in runbook && runbook.steps) ? runbook.steps : [];

  return (
    <section className="space-y-6 max-w-3xl">
      <header className="space-y-1">
        <Link
          href={`/w/${workspaceSlug}/runbooks/${id}`}
          className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
        >
          ← View runbook
        </Link>
        <h1 className="text-2xl font-bold">{runbook.title}</h1>
        {runbook.description && (
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            {runbook.description}
          </p>
        )}
      </header>

      <RunbookEditor
        workspaceSlug={workspaceSlug}
        runbookId={id}
        initialSteps={steps.map((s) => ({
          id: s.id,
          position: s.position,
          title: s.title,
          body: s.body,
        }))}
        canEdit={canEdit}
      />
    </section>
  );
}
