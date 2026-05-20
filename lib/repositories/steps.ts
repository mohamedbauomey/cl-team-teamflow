// Step repository. Like runbooks.ts, every function requires workspaceId
// + runbookId so a step from another runbook can't accidentally be touched.

import { prisma } from '@/lib/db';
import { RunbookNotFoundError, StepNotFoundError } from '@/lib/errors';

async function assertRunbookInWorkspace(workspaceId: string, runbookId: string) {
  const runbook = await prisma.runbook.findFirst({
    where: { id: runbookId, workspaceId, deletedAt: null },
    select: { id: true, ownerId: true },
  });
  if (!runbook) throw new RunbookNotFoundError();
  return runbook;
}

export async function listSteps(workspaceId: string, runbookId: string) {
  await assertRunbookInWorkspace(workspaceId, runbookId);
  return prisma.runbookStep.findMany({
    where: { runbookId },
    orderBy: { position: 'asc' },
  });
}

export async function addStep(
  workspaceId: string,
  runbookId: string,
  input: { title: string; body: string },
) {
  await assertRunbookInWorkspace(workspaceId, runbookId);
  // Compute next position. Could race; we accept the small race window for
  // a v1 (UI is single-author-per-runbook in practice).
  const last = await prisma.runbookStep.findFirst({
    where: { runbookId },
    orderBy: { position: 'desc' },
    select: { position: true },
  });
  const position = (last?.position ?? -1) + 1;
  return prisma.runbookStep.create({
    data: { runbookId, position, title: input.title, body: input.body },
  });
}

export async function updateStep(
  workspaceId: string,
  runbookId: string,
  stepId: string,
  input: { title?: string; body?: string },
) {
  await assertRunbookInWorkspace(workspaceId, runbookId);
  const step = await prisma.runbookStep.findFirst({
    where: { id: stepId, runbookId },
    select: { id: true },
  });
  if (!step) throw new StepNotFoundError();
  return prisma.runbookStep.update({
    where: { id: stepId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.body !== undefined ? { body: input.body } : {}),
    },
  });
}

export async function deleteStep(
  workspaceId: string,
  runbookId: string,
  stepId: string,
) {
  await assertRunbookInWorkspace(workspaceId, runbookId);
  const step = await prisma.runbookStep.findFirst({
    where: { id: stepId, runbookId },
    select: { id: true },
  });
  if (!step) throw new StepNotFoundError();
  return prisma.$transaction(async (tx) => {
    const deleted = await tx.runbookStep.delete({ where: { id: stepId } });
    // Compact positions after delete to keep them dense.
    const remaining = await tx.runbookStep.findMany({
      where: { runbookId },
      orderBy: { position: 'asc' },
      select: { id: true, position: true },
    });
    // Two-phase rewrite: bump everything by a large offset first to avoid
    // unique-constraint collisions, then assign final dense positions.
    const offset = 100_000;
    for (const s of remaining) {
      await tx.runbookStep.update({
        where: { id: s.id },
        data: { position: s.position + offset },
      });
    }
    for (const [i, s] of remaining.entries()) {
      await tx.runbookStep.update({
        where: { id: s.id },
        data: { position: i },
      });
    }
    return deleted;
  });
}

export async function reorderSteps(
  workspaceId: string,
  runbookId: string,
  orderedStepIds: string[],
) {
  await assertRunbookInWorkspace(workspaceId, runbookId);
  const existing = await prisma.runbookStep.findMany({
    where: { runbookId },
    select: { id: true },
  });
  const existingIds = new Set(existing.map((s) => s.id));
  if (orderedStepIds.length !== existingIds.size) {
    throw new StepNotFoundError();
  }
  for (const id of orderedStepIds) {
    if (!existingIds.has(id)) throw new StepNotFoundError();
  }
  // Two-phase rewrite (same reason as deleteStep — avoid the @@unique
  // constraint on (runbookId, position) firing mid-update).
  return prisma.$transaction(async (tx) => {
    const offset = 100_000;
    for (const id of orderedStepIds) {
      await tx.runbookStep.update({
        where: { id },
        data: { position: { increment: offset } },
      });
    }
    for (const [i, id] of orderedStepIds.entries()) {
      await tx.runbookStep.update({
        where: { id },
        data: { position: i },
      });
    }
  });
}
