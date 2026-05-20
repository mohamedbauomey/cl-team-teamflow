import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { canDo } from '@/lib/permissions';
import { ForbiddenError } from '@/lib/errors';
import { handleApiError } from '@/lib/api/error-handler';
import { deleteStep, updateStep } from '@/lib/repositories/steps';
import { getRunbook, recordAuditEvent } from '@/lib/repositories/runbooks';

const PatchSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  body: z.string().max(50_000).optional(),
});

type Params = { params: Promise<{ slug: string; id: string; stepId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { slug, id, stepId } = await params;
    const ctx = await requireWorkspaceContext(slug);

    const runbook = await getRunbook(ctx.workspace.id, id);
    if (!runbook) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!canDo(ctx.member, 'step.update', { ownerId: runbook.ownerId })) {
      throw new ForbiddenError('step.update');
    }

    const input = PatchSchema.parse(await req.json());
    const step = await updateStep(ctx.workspace.id, id, stepId, input);

    await recordAuditEvent(ctx.workspace.id, {
      actorId: ctx.user.id,
      action: 'step.updated',
      resourceType: 'step',
      resourceId: stepId,
      metadata: { runbookId: id },
    });

    return NextResponse.json({ step });
  } catch (error) {
    return handleApiError(error, 'steps.update');
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { slug, id, stepId } = await params;
    const ctx = await requireWorkspaceContext(slug);

    const runbook = await getRunbook(ctx.workspace.id, id);
    if (!runbook) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!canDo(ctx.member, 'step.delete', { ownerId: runbook.ownerId })) {
      throw new ForbiddenError('step.delete');
    }

    await deleteStep(ctx.workspace.id, id, stepId);

    await recordAuditEvent(ctx.workspace.id, {
      actorId: ctx.user.id,
      action: 'step.deleted',
      resourceType: 'step',
      resourceId: stepId,
      metadata: { runbookId: id },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error, 'steps.delete');
  }
}
