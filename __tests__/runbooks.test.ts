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
let bobWs: TestWorkspace;
let aliceRunbook: TestRunbook;

beforeEach(async () => {
  await resetDb();
  alice = await seedUser({ email: 'alice@test.com' });
  bob = await seedUser({ email: 'bob@test.com' });
  aliceWs = await seedWorkspace({ ownerId: alice.id, name: "Alice's Co" });
  bobWs = await seedWorkspace({ ownerId: bob.id, name: "Bob's Co" });
  aliceRunbook = await seedRunbook({
    workspaceId: aliceWs.id,
    ownerId: alice.id,
    title: 'Deploy to prod',
    steps: [
      { title: 'Merge', body: 'Merge the release PR.' },
      { title: 'Tag', body: 'git tag …' },
    ],
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('runbook list', () => {
  it('returns the workspace owner the list of their runbooks', async () => {
    const res = await api(alice, `/api/workspaces/${aliceWs.slug}/runbooks`);
    expect(res.status).toBe(200);
    const { runbooks } = await res.json();
    expect(runbooks).toHaveLength(1);
    expect(runbooks[0].id).toBe(aliceRunbook.id);
  });

  it('requires authentication', async () => {
    const res = await api(null, `/api/workspaces/${aliceWs.slug}/runbooks`);
    expect(res.status).toBe(401);
  });
});

describe('cross-workspace isolation (the headline test)', () => {
  it('Bob gets 404 when listing runbooks in Alice\'s workspace (not 403)', async () => {
    // This is the bug the QA subagent caught in Ch 15. Returning 403 would
    // leak the existence of Alice's workspace. 404 reveals nothing.
    const res = await api(bob, `/api/workspaces/${aliceWs.slug}/runbooks`);
    expect(res.status).toBe(404);
  });

  it("Bob cannot list runbooks in a workspace that doesn't exist (same 404)", async () => {
    const res = await api(bob, '/api/workspaces/this-workspace-does-not-exist/runbooks');
    expect(res.status).toBe(404);
  });

  it("Bob cannot create a runbook in Alice's workspace", async () => {
    const res = await api(bob, `/api/workspaces/${aliceWs.slug}/runbooks`, {
      method: 'POST',
      body: JSON.stringify({ title: 'Bob was here' }),
    });
    expect(res.status).toBe(404);

    // And no row leaked into Alice's workspace.
    const count = await prisma.runbook.count({ where: { workspaceId: aliceWs.id } });
    expect(count).toBe(1); // only the one seedRunbook created
  });
});

describe('runbook create', () => {
  it('the owner can create a new runbook', async () => {
    const res = await api(alice, `/api/workspaces/${aliceWs.slug}/runbooks`, {
      method: 'POST',
      body: JSON.stringify({ title: 'New runbook', description: 'desc' }),
    });
    expect(res.status).toBe(201);
    const { runbook } = await res.json();
    expect(runbook.title).toBe('New runbook');
    expect(runbook.workspaceId).toBe(aliceWs.id);
  });

  it('validates input (empty title → 400)', async () => {
    const res = await api(alice, `/api/workspaces/${aliceWs.slug}/runbooks`, {
      method: 'POST',
      body: JSON.stringify({ title: '' }),
    });
    expect(res.status).toBe(400);
  });

  it('writes an audit event', async () => {
    const before = await prisma.auditEvent.count({ where: { workspaceId: aliceWs.id } });
    const res = await api(alice, `/api/workspaces/${aliceWs.slug}/runbooks`, {
      method: 'POST',
      body: JSON.stringify({ title: 'Audited' }),
    });
    expect(res.status).toBe(201);
    const after = await prisma.auditEvent.count({ where: { workspaceId: aliceWs.id } });
    expect(after).toBe(before + 1);
  });
});
