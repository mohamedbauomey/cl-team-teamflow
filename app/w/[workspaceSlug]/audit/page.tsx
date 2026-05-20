import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { canDo } from '@/lib/permissions';
import { prisma } from '@/lib/db';

type Params = { workspaceSlug: string };

export default async function AuditLogPage({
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
  if (!canDo(ctx.member, 'audit.view')) {
    notFound();
  }

  const events = await prisma.auditEvent.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { actor: { select: { email: true, name: true } } },
  });

  return (
    <section className="space-y-6 max-w-4xl">
      <header className="space-y-1">
        <Link
          href={`/w/${workspaceSlug}/runbooks`}
          className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
        >
          ← Back to runbooks
        </Link>
        <h1 className="text-2xl font-bold">Audit log</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          The last {events.length} workspace events. Use this for post-mortems
          and access reviews.
        </p>
      </header>

      {events.length === 0 ? (
        <p className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          No audit events yet.
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/80">
              <tr className="text-left text-xs font-medium uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-2.5">When</th>
                <th className="px-4 py-2.5">Who</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Resource</th>
                <th className="px-4 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {events.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-zinc-500">
                    {new Date(e.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5">
                    {e.actor?.name ?? e.actor?.email ?? <span className="text-zinc-400">system</span>}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs">{e.action}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-zinc-500">
                    {e.resourceType}
                    {e.resourceId ? `:${e.resourceId.slice(0, 8)}` : ''}
                  </td>
                  <td className="max-w-xs truncate px-4 py-2.5 font-mono text-xs text-zinc-500">
                    {JSON.stringify(e.metadata)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
