// Workspace slug generation. URL-safe, lowercase, dash-separated, with
// numeric suffix on collision.

import { prisma } from '@/lib/db';

const RESERVED = new Set([
  'api', 'auth', 'onboarding', 'admin', 'w', 'www', 'app', 'help', 'docs',
  'pricing', 'about', 'contact', 'login', 'logout', 'signin', 'signup',
  'settings', 'dashboard',
]);

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .slice(0, 40)
    || 'workspace';
}

export async function generateUniqueWorkspaceSlug(name: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  if (RESERVED.has(candidate)) candidate = `${base}-1`;

  for (let attempt = 0; attempt < 50; attempt++) {
    const existing = await prisma.workspace.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${attempt + 2}`;
  }
  // Pathological collision — fall back to a longer random-ish suffix.
  return `${base}-${Date.now().toString(36)}`;
}
