// Seed a user, workspace, runbooks, and a session — used to capture
// screenshots without going through the full magic-link flow.
//
// Usage: npx tsx scripts/seed-test-user.ts
// Prints the session cookie value at the end.

import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';

const prisma = new PrismaClient();

async function main() {
  const email = 'alice@example.com';
  const name = 'Alice (demo)';

  // Wipe prior demo state so this script is idempotent.
  await prisma.auditEvent.deleteMany({ where: { actor: { email } } });
  await prisma.session.deleteMany({ where: { user: { email } } });
  await prisma.workspaceMember.deleteMany({ where: { user: { email } } });
  await prisma.workspace.deleteMany({ where: { owner: { email } } });
  await prisma.user.deleteMany({ where: { email } });

  // User
  const user = await prisma.user.create({
    data: { email, name, emailVerified: new Date() },
  });

  // Workspace + membership
  const workspace = await prisma.workspace.create({
    data: {
      slug: 'acme-engineering',
      name: 'Acme Engineering',
      ownerId: user.id,
      members: {
        create: { userId: user.id, role: 'owner' },
      },
    },
  });

  // A handful of runbooks for screenshot variety
  const runbooks = [
    {
      title: 'Deploy to production',
      description: 'The standard production deploy checklist. Run this for every release.',
      steps: [
        { title: 'Merge the release PR', body: 'Confirm CI is green; merge into main.' },
        { title: 'Tag the release', body: 'git tag -a v$VERSION -m "release v$VERSION"; git push --tags' },
        { title: 'Verify the deploy in staging', body: 'Smoke-check /healthz on staging.acme.com.' },
        { title: 'Promote to production', body: 'In Vercel, promote the staging deploy to production.' },
        { title: 'Watch error rate for 15 min', body: 'Sentry dashboard, watch error rate vs baseline.' },
      ],
    },
    {
      title: 'Database failover',
      description: 'What to do when the primary Postgres is unreachable.',
      steps: [
        { title: 'Confirm the primary is actually down', body: 'pg_isready against the primary host.' },
        { title: 'Promote the replica', body: 'In Supabase, hit Failover.' },
        { title: 'Update DATABASE_URL in Vercel', body: 'Vercel env, set DATABASE_URL to the new primary.' },
      ],
    },
    {
      title: 'Customer support escalation',
      description: 'When a P0 ticket comes in, here is how the on-call engineer takes over.',
      steps: [],
    },
  ];

  for (const r of runbooks) {
    const rb = await prisma.runbook.create({
      data: {
        workspaceId: workspace.id,
        title: r.title,
        description: r.description,
        ownerId: user.id,
      },
    });
    for (const [idx, s] of r.steps.entries()) {
      await prisma.runbookStep.create({
        data: {
          runbookId: rb.id,
          position: idx,
          title: s.title,
          body: s.body,
        },
      });
    }
    await prisma.auditEvent.create({
      data: {
        workspaceId: workspace.id,
        actorId: user.id,
        action: 'runbook.created',
        resourceType: 'runbook',
        resourceId: rb.id,
        metadata: { title: rb.title },
      },
    });
  }

  // Session
  const sessionToken = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await prisma.session.create({
    data: { userId: user.id, sessionToken, expires },
  });

  console.log('\n=== seeded ===');
  console.log('user:', user.email);
  console.log('workspace:', workspace.slug);
  console.log('sessionToken:', sessionToken);
  console.log('expires:', expires.toISOString());
  console.log('\nCookie to set:  authjs.session-token=' + sessionToken);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
