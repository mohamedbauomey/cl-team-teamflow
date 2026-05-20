// Additional screenshots covering the runbook editor and audit log view.
// Usage: npx tsx scripts/screenshots-editor.ts <sessionToken>

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

const SESSION_TOKEN = process.argv[2];
if (!SESSION_TOKEN) {
  console.error('usage: screenshots-editor.ts <session-token>');
  process.exit(1);
}

const BASE = process.env.BASE ?? 'http://localhost:3000';
const OUT_DIR = resolve(__dirname, '..', '..', '..', '..', 'screenshots', 'teamflow');

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const prisma = new PrismaClient();

  // Ensure we have:
  //  - one runbook with NO steps (for "editor empty")
  //  - one runbook with 3+ steps (for "editor populated")
  const ws = await prisma.workspace.findUnique({
    where: { slug: 'acme-engineering' },
    select: { id: true, ownerId: true },
  });
  if (!ws) {
    console.error('Workspace "acme-engineering" not found — run seed-test-user.ts first.');
    process.exit(1);
  }

  // Un-soft-delete any prior runbooks
  await prisma.runbook.updateMany({
    where: { workspaceId: ws.id },
    data: { deletedAt: null },
  });
  // Wipe all steps so we can rebuild a clean view
  await prisma.runbookStep.deleteMany({
    where: { runbook: { workspaceId: ws.id } },
  });

  // First runbook: keep it empty for "editor empty" screenshot
  const empty = await prisma.runbook.findFirst({
    where: { workspaceId: ws.id, title: 'Customer support escalation' },
    select: { id: true },
  });
  // Second runbook: populate with 4 steps
  const populated = await prisma.runbook.findFirst({
    where: { workspaceId: ws.id, title: 'Deploy to production' },
    select: { id: true },
  });
  if (populated) {
    await prisma.runbookStep.createMany({
      data: [
        { runbookId: populated.id, position: 0, title: 'Merge the release PR', body: 'Confirm CI is green; merge into main.' },
        { runbookId: populated.id, position: 1, title: 'Tag the release', body: 'git tag -a v$VERSION -m "release v$VERSION"; git push --tags' },
        { runbookId: populated.id, position: 2, title: 'Verify the deploy in staging', body: 'Smoke-check /healthz on staging.acme.com. Run the integration test suite.' },
        { runbookId: populated.id, position: 3, title: 'Promote to production', body: 'In Vercel, promote the staging deploy to production. Watch error rate for 15 min in Sentry.' },
      ],
    });
  }

  await prisma.$disconnect();

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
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

  if (empty) {
    await page.goto(`${BASE}/w/acme-engineering/runbooks/${empty.id}/edit`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: resolve(OUT_DIR, '09-editor-empty.png'), fullPage: true });
    console.log('✓ 09-editor-empty.png');
  }

  if (populated) {
    await page.goto(`${BASE}/w/acme-engineering/runbooks/${populated.id}/edit`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: resolve(OUT_DIR, '10-editor-with-steps.png'), fullPage: true });
    console.log('✓ 10-editor-with-steps.png');

    // Hover the drag handle on step 2 to highlight the grab affordance
    const dragHandles = page.locator('button[aria-label="Drag to reorder"]');
    const second = dragHandles.nth(1);
    await second.scrollIntoViewIfNeeded();
    await second.hover();
    await page.screenshot({ path: resolve(OUT_DIR, '11-editor-drag-hover.png'), fullPage: true });
    console.log('✓ 11-editor-drag-hover.png');

    // Simulate a drag: mid-drag we'll capture the visual state
    const box = await second.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      // small horizontal jiggle to start drag, then move down 80px
      await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2 + 3, { steps: 5 });
      await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2 + 80, { steps: 10 });
      await page.screenshot({ path: resolve(OUT_DIR, '12-editor-dragging.png'), fullPage: true });
      console.log('✓ 12-editor-dragging.png');
      await page.mouse.up();
    }
  }

  await ctx.close();
  await browser.close();
  console.log(`\nNew screenshots saved to ${OUT_DIR}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
