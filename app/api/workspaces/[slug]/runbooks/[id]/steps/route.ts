import { NextRequest, NextResponse } from 'next/server';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { canDo } from '@/lib/permissions';
import { ForbiddenError } from '@/lib/errors';
import { handleApiError } from '@/lib/api/error-handler';
import { CreateStepSchema } from '@/lib/validators/runbooks';
import { addStep, listSteps } from '@/lib/repositories/steps';
import { getRunbook, recordAuditEvent } from '@/lib/repositories/runbooks';
import { logger } from '@/lib/logger';

type Params = { params: Promise<{ slug: string; id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { slug, id } = await params;
    const ctx = await requireWorkspaceContext(slug);
    const steps = await listSteps(ctx.workspace.id, id);
    return NextResponse.json({ steps });
  } catch (error) {
    return handleApiError(error, 'steps.list');
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { slug, id } = await params;
    const ctx = await requireWorkspaceContext(slug);

    const runbook = await getRunbook(ctx.workspace.id, id);
    if (!runbook) {
      // 404 not found — repository did its scoping
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    if (!canDo(ctx.member, 'step.create', { ownerId: runbook.ownerId })) {
      throw new ForbiddenError('step.create');
    }

    const body = await req.json();
    const input = CreateStepSchema.parse(body);

    const step = await addStep(ctx.workspace.id, id, input);

    await recordAuditEvent(ctx.workspace.id, {
      actorId: ctx.user.id,
      action: 'step.created',
      resourceType: 'step',
      resourceId: step.id,
      metadata: { runbookId: id, title: step.title },
    });

    logger.info('steps.created', { workspaceId: ctx.workspace.id, runbookId: id, stepId: step.id });
    return NextResponse.json({ step }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'steps.create');
  }
}
