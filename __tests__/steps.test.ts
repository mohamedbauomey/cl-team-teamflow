import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  api,
  prisma,
  resetDb,
  seedRunbook,
  seedUser,
  seedWorkspace,
  type TestUser,
  type TestWorkspace,
  type TestRunbook,
} from './helpers';

let alice: TestUser;
let bob: TestUser;
let aliceWs: TestWorkspace;
let aliceRunbook: TestRunbook;
let stepIds: string[];

beforeEach(async () => {
  await resetDb();
  alice = await seedUser({ email: 'alice@test.com' });
  bob = await seedUser({ email: 'bob@test.com' });
  aliceWs = await seedWorkspace({ ownerId: alice.id, name: 'A' });
  aliceRunbook = await seedRunbook({
    workspaceId: aliceWs.id,
    ownerId: alice.id,
    title: 'Three steps',
    steps: [
      { title: 'One', body: '1' },
      { title: 'Two', body: '2' },
      { title: 'Three', body: '3' },
    ],
  });
  const steps = await prisma.runbookStep.findMany({
    where: { runbookId: aliceRunbook.id },
    orderBy: { position: 'asc' },
    select: { id: true },
  });
  stepIds = steps.map((s) => s.id);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('step list', () => {
  it('returns steps in position order', async () => {
    const res = await api(
      alice,
      `/api/workspaces/${aliceWs.slug}/runbooks/${aliceRunbook.id}/steps`,
    );
    expect(res.status).toBe(200);
    const { steps } = await res.json();
    expect(steps.map((s: { title: string }) => s.title)).toEqual(['One', 'Two', 'Three']);
  });
});

describe('step reorder', () => {
  it('reorders steps and writes an audit event', async () => {
    const reversed = [...stepIds].reverse();
    const res = await api(
      alice,
      `/api/workspaces/${aliceWs.slug}/runbooks/${aliceRunbook.id}/steps/reorder`,
      { method: 'POST', body: JSON.stringify({ stepIds: reversed }) },
    );
    expect(res.status).toBe(200);

    const after = await prisma.runbookStep.findMany({
      where: { runbookId: aliceRunbook.id },
      orderBy: { position: 'asc' },
      select: { id: true, title: true },
    });
    expect(after.map((s) => s.title)).toEqual(['Three', 'Two', 'One']);

    const auditCount = await prisma.auditEvent.count({
      where: { workspaceId: aliceWs.id, action: 'steps.reordered' },
    });
    expect(auditCount).toBe(1);
  });

  it("Bob cannot reorder Alice's runbook steps (404)", async () => {
    const res = await api(
      bob,
      `/api/workspaces/${aliceWs.slug}/runbooks/${aliceRunbook.id}/steps/reorder`,
      { method: 'POST', body: JSON.stringify({ stepIds }) },
    );
    expect(res.status).toBe(404);
  });
});

describe('step delete', () => {
  it('deletes a step and compacts the remaining positions', async () => {
    // Delete the middle step
    const middle = stepIds[1];
    const res = await api(
      alice,
      `/api/workspaces/${aliceWs.slug}/runbooks/${aliceRunbook.id}/steps/${middle}`,
      { method: 'DELETE' },
    );
    expect(res.status).toBe(200);

    const after = await prisma.runbookStep.findMany({
      where: { runbookId: aliceRunbook.id },
      orderBy: { position: 'asc' },
      select: { title: true, position: true },
    });
    expect(after).toEqual([
      { title: 'One', position: 0 },
      { title: 'Three', position: 1 },
    ]);
  });
});

describe('step create', () => {
  it('appends a new step at the next position', async () => {
    const res = await api(
      alice,
      `/api/workspaces/${aliceWs.slug}/runbooks/${aliceRunbook.id}/steps`,
      {
        method: 'POST',
        body: JSON.stringify({ title: 'Four', body: '4' }),
      },
    );
    expect(res.status).toBe(201);
    const { step } = await res.json();
    expect(step.position).toBe(3);

    const all = await prisma.runbookStep.findMany({
      where: { runbookId: aliceRunbook.id },
      orderBy: { position: 'asc' },
      select: { title: true, position: true },
    });
    expect(all).toEqual([
      { title: 'One', position: 0 },
      { title: 'Two', position: 1 },
      { title: 'Three', position: 2 },
      { title: 'Four', position: 3 },
    ]);
  });
});
