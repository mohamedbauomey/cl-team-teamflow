import { NextRequest, NextResponse } from 'next/server';
import { requireWorkspaceContext } from '@/lib/auth/workspace-context';
import { canDo } from '@/lib/permissions';
import { ForbiddenError } from '@/lib/errors';
import { handleApiError } from '@/lib/api/error-handler';
import { CreateRunbookSchema } from '@/lib/validators/runbooks';
import { createRunbook, listRunbooks, recordAuditEvent } from '@/lib/repositories/runbooks';
import { logger } from '@/lib/logger';

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { slug } = await params;
    const ctx = await requireWorkspaceContext(slug);
    if (!canDo(ctx.member, 'runbook.view')) throw new ForbiddenError('runbook.view');
    const runbooks = await listRunbooks(ctx.workspace.id);
    return NextResponse.json({ runbooks });
  } catch (error) {
    return handleApiError(error, 'runbooks.list');
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { slug } = await params;
    const ctx = await requireWorkspaceContext(slug);
    if (!canDo(ctx.member, 'runbook.create')) throw new ForbiddenError('runbook.create');

    const body = await req.json();
    const input = CreateRunbookSchema.parse(body);

    const runbook = await createRunbook(ctx.workspace.id, {
      title: input.title,
      description: input.description,
      ownerId: ctx.user.id,
    });

    await recordAuditEvent(ctx.workspace.id, {
      actorId: ctx.user.id,
      action: 'runbook.created',
      resourceType: 'runbook',
      resourceId: runbook.id,
      metadata: { title: runbook.title },
    });

    logger.info('runbooks.created', { workspaceId: ctx.workspace.id, runbookId: runbook.id });

    return NextResponse.json({ runbook }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'runbooks.create');
  }
}
