import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { canDo } from '@/lib/permissions';
import { ForbiddenError } from '@/lib/errors';
import { handleApiError } from '@/lib/api/error-handler';
import { reorderSteps } from '@/lib/repositories/steps';
import { getRunbook, recordAuditEvent } from '@/lib/repositories/runbooks';

const ReorderSchema = z.object({
  stepIds: z.array(z.string().min(1)).min(1),
});

type Params = { params: Promise<{ slug: string; id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { slug, id } = await params;
    const ctx = await requireWorkspaceContext(slug);

    const runbook = await getRunbook(ctx.workspace.id, id);
    if (!runbook) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!canDo(ctx.member, 'step.reorder', { ownerId: runbook.ownerId })) {
      throw new ForbiddenError('step.reorder');
    }

    const { stepIds } = ReorderSchema.parse(await req.json());
    await reorderSteps(ctx.workspace.id, id, stepIds);

    await recordAuditEvent(ctx.workspace.id, {
      actorId: ctx.user.id,
      action: 'steps.reordered',
      resourceType: 'runbook',
      resourceId: id,
      metadata: { count: stepIds.length },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error, 'steps.reorder');
  }
}
