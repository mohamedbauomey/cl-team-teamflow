import { notFound, redirect } from 'next/navigation';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { canDo } from '@/lib/permissions';
import { CreateRunbookSchema } from '@/lib/validators/runbooks';
import { createRunbook, recordAuditEvent } from '@/lib/repositories/runbooks';
import { ForbiddenError } from '@/lib/errors';
import Link from 'next/link';

type Params = { workspaceSlug: string };

export default async function NewRunbookPage({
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
  if (!canDo(ctx.member, 'runbook.create')) {
    throw new ForbiddenError('runbook.create');
  }

  async function create(formData: FormData) {
    'use server';
    const parsed = CreateRunbookSchema.safeParse({
      title: formData.get('title'),
      description: formData.get('description') || null,
    });
    if (!parsed.success) {
      // For brevity we throw — in production this becomes a form-state action.
      throw new Error(parsed.error.issues[0]?.message ?? 'Invalid input');
    }
    const inner = await requireWorkspaceContext(workspaceSlug);
    const runbook = await createRunbook(inner.workspace.id, {
      title: parsed.data.title,
      description: parsed.data.description,
      ownerId: inner.user.id,
    });
    await recordAuditEvent(inner.workspace.id, {
      actorId: inner.user.id,
      action: 'runbook.created',
      resourceType: 'runbook',
      resourceId: runbook.id,
      metadata: { title: runbook.title },
    });
    redirect(`/w/${workspaceSlug}/runbooks/${runbook.id}`);
  }

  return (
    <section className="space-y-6 max-w-2xl">
      <header>
        <Link
          href={`/w/${workspaceSlug}/runbooks`}
          className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
        >
          ← Back to runbooks
        </Link>
        <h1 className="mt-2 text-2xl font-bold">New runbook</h1>
      </header>

      <form action={create} className="space-y-5 rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-1.5">
          <label htmlFor="title" className="block text-sm font-medium">
            Title
          </label>
          <input
            type="text"
            id="title"
            name="title"
            required
            autoFocus
            maxLength={120}
            placeholder="Deploy to production"
            className="block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-sm font-medium">
            Description <span className="text-zinc-500">(optional)</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={500}
            placeholder="What is this runbook for? When should someone use it?"
            className="block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </div>
        <div className="flex justify-end gap-3">
          <Link
            href={`/w/${workspaceSlug}/runbooks`}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Create runbook
          </button>
        </div>
      </form>
    </section>
  );
}
