// Repository layer for runbooks. Every function takes workspaceId as the
// first argument — there is no overload that omits it. Tenancy is
// impossible to "forget" by accident.
//
// Route handlers call functions in this file; they NEVER call prisma.runbook
// directly. See the cross-tenant leak lesson in Ch 15.

import { prisma } from '@/lib/db';
import { RunbookNotFoundError } from '@/lib/errors';

export async function listRunbooks(workspaceId: string) {
  return prisma.runbook.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: { updatedAt: 'desc' },
    include: {
      owner: { select: { id: true, email: true, name: true } },
      _count: { select: { steps: true } },
    },
  });
}

export async function getRunbook(
  workspaceId: string,
  runbookId: string,
  opts: { withSteps?: boolean } = {},
) {
  const runbook = await prisma.runbook.findFirst({
    where: { id: runbookId, workspaceId, deletedAt: null },
    include: {
      owner: { select: { id: true, email: true, name: true } },
      steps: opts.withSteps
        ? { orderBy: { position: 'asc' } }
        : false,
    },
  });
  return runbook;
}

export async function createRunbook(
  workspaceId: string,
  input: { title: string; description?: string | null; ownerId: string },
) {
  return prisma.runbook.create({
    data: {
      workspaceId,
      title: input.title,
      description: input.description ?? null,
      ownerId: input.ownerId,
    },
  });
}

export async function updateRunbook(
  workspaceId: string,
  runbookId: string,
  input: { title?: string; description?: string | null },
) {
  // findFirst inside an update — Prisma's update doesn't support compound
  // where with non-unique fields. We confirm scoping before mutating.
  const existing = await prisma.runbook.findFirst({
    where: { id: runbookId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) throw new RunbookNotFoundError();

  return prisma.runbook.update({
    where: { id: runbookId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
    },
  });
}

export async function softDeleteRunbook(workspaceId: string, runbookId: string) {
  const existing = await prisma.runbook.findFirst({
    where: { id: runbookId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) throw new RunbookNotFoundError();

  return prisma.runbook.update({
    where: { id: runbookId },
    data: { deletedAt: new Date() },
  });
}

export async function recordAuditEvent(
  workspaceId: string,
  input: {
    actorId: string;
    action: string;
    resourceType: string;
    resourceId?: string | null;
    metadata?: Record<string, unknown>;
  },
) {
  return prisma.auditEvent.create({
    data: {
      workspaceId,
      actorId: input.actorId,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId ?? null,
      metadata: (input.metadata ?? {}) as object,
    },
  });
}
