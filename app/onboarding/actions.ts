'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { generateUniqueWorkspaceSlug } from '@/lib/slug';
import { logger } from '@/lib/logger';

const Schema = z.object({
  workspaceName: z.string().min(1, 'Workspace name is required').max(60),
});

export type OnboardingState = { error?: string };

export async function createWorkspace(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  const parsed = Schema.safeParse({
    workspaceName: formData.get('workspaceName'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }

  const slug = await generateUniqueWorkspaceSlug(parsed.data.workspaceName);

  const workspace = await prisma.$transaction(async (tx) => {
    const ws = await tx.workspace.create({
      data: {
        name: parsed.data.workspaceName,
        slug,
        ownerId: session.user!.id,
      },
    });
    await tx.workspaceMember.create({
      data: {
        workspaceId: ws.id,
        userId: session.user!.id,
        role: 'owner',
      },
    });
    await tx.auditEvent.create({
      data: {
        workspaceId: ws.id,
        actorId: session.user!.id,
        action: 'workspace.created',
        resourceType: 'workspace',
        resourceId: ws.id,
        metadata: { name: ws.name },
      },
    });
    return ws;
  });

  logger.info('workspace.created', {
    workspaceId: workspace.id,
    userId: session.user.id,
  });

  redirect(`/w/${workspace.slug}/runbooks`);
}
