// Audit-log screenshot.
// Usage: npx tsx scripts/screenshots-audit.ts <sessionToken>

import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

const SESSION_TOKEN = process.argv[2];
if (!SESSION_TOKEN) {
  console.error('usage: screenshots-audit.ts <session-token>');
  process.exit(1);
}

const BASE = process.env.BASE ?? 'http://localhost:3000';
const OUT_DIR = resolve(__dirname, '..', '..', '..', '..', 'screenshots', 'teamflow');

async function main() {
  // Add a few more audit events for visual variety
  const prisma = new PrismaClient();
  const ws = await prisma.workspace.findUnique({ where: { slug: 'acme-engineering' } });
  if (!ws) throw new Error('seed first');
  const user = await prisma.user.findUnique({ where: { email: 'alice@example.com' } });
  if (!user) throw new Error('seed first');

  const now = Date.now();
  const events = [
    { offset: 0, action: 'step.created', resourceType: 'step', metadata: { runbookTitle: 'Deploy to production', title: 'Promote to production' } },
    { offset: -5 * 60_000, action: 'steps.reordered', resourceType: 'runbook', metadata: { count: 4, runbookTitle: 'Deploy to production' } },
    { offset: -32 * 60_000, action: 'step.updated', resourceType: 'step', metadata: { runbookTitle: 'Database failover', title: 'Promote the replica' } },
    { offset: -2 * 3_600_000, action: 'runbook.created', resourceType: 'runbook', metadata: { title: 'Customer support escalation' } },
    { offset: -23 * 3_600_000, action: 'workspace.member.invited', resourceType: 'user', metadata: { email: 'bob@acme.com', role: 'admin' } },
  ];
  for (const e of events) {
    await prisma.auditEvent.create({
      data: {
        workspaceId: ws.id,
        actorId: user.id,
        action: e.action,
        resourceType: e.resourceType,
        metadata: e.metadata as object,
        createdAt: new Date(now + e.offset),
      },
    });
  }
  await prisma.$disconnect();

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addCookies([
    {
      name: 'authjs.session-token',
      value: SESSION_TOKEN,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
      expires: Math.floor(Date.now() / 1000) + 86400 * 30,
    },
  ]);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/w/acme-engineering/audit`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: resolve(OUT_DIR, '13-audit-log.png'), fullPage: true });
  console.log('✓ 13-audit-log.png');

  await ctx.close();
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
