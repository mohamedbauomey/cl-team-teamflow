// Capture the screenshots referenced in the chapter.
// Usage: npx tsx scripts/screenshots.ts <sessionToken>

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const SESSION_TOKEN = process.argv[2];
if (!SESSION_TOKEN) {
  console.error('usage: screenshots.ts <session-token>');
  process.exit(1);
}

const BASE = process.env.BASE ?? 'http://localhost:3000';
const OUT_DIR = resolve(__dirname, '..', '..', '..', '..', 'screenshots', 'teamflow');

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();

  // --- Unauthenticated shots ---
  const unauth = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pUnauth = await unauth.newPage();

  for (const [name, path] of [
    ['01-home-logged-out', '/'],
    ['02-auth-signin', '/auth/signin'],
    ['03-auth-verify', '/auth/verify'],
  ] as const) {
    await pUnauth.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    const out = resolve(OUT_DIR, `${name}.png`);
    await pUnauth.screenshot({ path: out, fullPage: true });
    console.log(`✓ ${name}.png`);
  }
  await unauth.close();

  // --- Authenticated shots ---
  const auth = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await auth.addCookies([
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
  const pAuth = await auth.newPage();

  for (const [name, path] of [
    ['04-runbooks-list-populated', '/w/acme-engineering/runbooks'],
    ['05-runbook-detail-with-steps', '/w/acme-engineering/runbooks/'],
    ['06-runbook-new-form', '/w/acme-engineering/runbooks/new'],
  ] as const) {
    if (path.endsWith('/runbooks/')) {
      // Need the first runbook's id
      await pAuth.goto(`${BASE}/w/acme-engineering/runbooks`, { waitUntil: 'networkidle' });
      const href = await pAuth.locator('a[href*="/runbooks/"]').first().getAttribute('href');
      if (href) {
        await pAuth.goto(`${BASE}${href}`, { waitUntil: 'networkidle' });
      }
    } else {
      await pAuth.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    }
    const out = resolve(OUT_DIR, `${name}.png`);
    await pAuth.screenshot({ path: out, fullPage: true });
    console.log(`✓ ${name}.png`);
  }

  // 07 — empty-state. Soft-delete all runbooks for this workspace, refresh.
  {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    await prisma.runbook.updateMany({
      where: { workspace: { slug: 'acme-engineering' } },
      data: { deletedAt: new Date() },
    });
    await prisma.$disconnect();
  }
  await pAuth.goto(`${BASE}/w/acme-engineering/runbooks`, { waitUntil: 'networkidle' });
  await pAuth.screenshot({ path: resolve(OUT_DIR, '07-runbooks-list-empty.png'), fullPage: true });
  console.log('✓ 07-runbooks-list-empty.png');

  // 08 — cross-workspace 404. Try to access bob's-workspace.
  await pAuth.goto(`${BASE}/w/bobs-workspace/runbooks`, { waitUntil: 'networkidle' });
  await pAuth.screenshot({ path: resolve(OUT_DIR, '08-cross-workspace-404.png'), fullPage: true });
  console.log('✓ 08-cross-workspace-404.png');

  await auth.close();
  await browser.close();
  console.log(`\nScreenshots saved to ${OUT_DIR}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
