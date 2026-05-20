import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { UnauthorizedError, WorkspaceNotFoundError } from '@/lib/errors';
import type { Role, User, Workspace } from '@prisma/client';

export type WorkspaceContext = {
  user: User;
  workspace: Workspace;
  member: { workspaceId: string; userId: string; role: Role };
};

/**
 * Loads the authenticated user, their target workspace, and their membership.
 * Throws:
 *   UnauthorizedError       if no session
 *   WorkspaceNotFoundError  if workspace doesn't exist, is deleted, OR user
 *                           is not a member (404 to avoid leaking existence —
 *                           this is the cross-tenant 404-vs-403 lesson)
 */
export async function requireWorkspaceContext(slug: string): Promise<WorkspaceContext> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new UnauthorizedError();
  }

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) {
    throw new UnauthorizedError();
  }

  const workspace = await prisma.workspace.findFirst({
    where: { slug, deletedAt: null },
  });
  if (!workspace) {
    throw new WorkspaceNotFoundError();
  }

  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
  });
  if (!member) {
    // CRITICAL: do not differentiate "workspace doesn't exist" from
    // "you're not a member". Both are 404. This is the cross-workspace
    // leak the book caught via test (see Ch 15, Day 4 morning).
    throw new WorkspaceNotFoundError();
  }

  return { user, workspace, member };
}
