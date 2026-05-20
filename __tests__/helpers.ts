// Test helpers — seed users, workspaces, runbooks, sessions; make
// authenticated API calls. This file is the "test seed helpers" referenced
// in the manuscript (Ch 15 Day 4 morning).
//
// Tests assume the dev server is running on http://localhost:3000.

import { PrismaClient, type Role } from '@prisma/client';
import { randomBytes } from 'node:crypto';

export const BASE_URL = process.env.TEST_BASE_URL ?? 'http://localhost:3000';

export const prisma = new PrismaClient();

let counter = 0;

function nextEmail(): string {
  counter += 1;
  return `test-${Date.now()}-${counter}@teamflow.test`;
}

function nextSlug(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

export async function resetDb() {
  // Wipe all test rows. Order matters because of FKs even with cascades.
  await prisma.$transaction([
    prisma.auditEvent.deleteMany({}),
    prisma.runbookStep.deleteMany({}),
    prisma.runbook.deleteMany({}),
    prisma.workspaceMember.deleteMany({}),
    prisma.workspace.deleteMany({}),
    prisma.session.deleteMany({}),
    prisma.account.deleteMany({}),
    prisma.verificationToken.deleteMany({}),
    prisma.user.deleteMany({}),
  ]);
}

export type TestUser = {
  id: string;
  email: string;
  sessionToken: string;
  cookie: string;
};

export async function seedUser(opts: { email?: string; name?: string } = {}): Promise<TestUser> {
  const email = opts.email ?? nextEmail();
  const name = opts.name ?? email.split('@')[0];
  const user = await prisma.user.create({
    data: { email, name, emailVerified: new Date() },
  });
  const sessionToken = randomBytes(32).toString('hex');
  await prisma.session.create({
    data: {
      userId: user.id,
      sessionToken,
      expires: new Date(Date.now() + 1000 * 60 * 60 * 24),
    },
  });
  return {
    id: user.id,
    email,
    sessionToken,
    cookie: `authjs.session-token=${sessionToken}`,
  };
}

export type TestWorkspace = {
  id: string;
  slug: string;
  name: string;
  ownerId: string;
};

export async function seedWorkspace(opts: {
  ownerId: string;
  name?: string;
  members?: Array<{ userId: string; role: Role }>;
}): Promise<TestWorkspace> {
  const name = opts.name ?? `Test Workspace ${counter + 1}`;
  const slug = nextSlug('w');
  const ws = await prisma.workspace.create({
    data: {
      name,
      slug,
      ownerId: opts.ownerId,
      members: {
        create: [
          { userId: opts.ownerId, role: 'owner' },
          ...(opts.members ?? []),
        ],
      },
    },
  });
  return { id: ws.id, slug: ws.slug, name: ws.name, ownerId: ws.ownerId };
}

export type TestRunbook = {
  id: string;
  workspaceId: string;
  ownerId: string;
  title: string;
};

export async function seedRunbook(opts: {
  workspaceId: string;
  ownerId: string;
  title?: string;
  description?: string;
  steps?: Array<{ title: string; body: string }>;
}): Promise<TestRunbook> {
  const title = opts.title ?? `Test runbook ${counter + 1}`;
  const rb = await prisma.runbook.create({
    data: {
      workspaceId: opts.workspaceId,
      ownerId: opts.ownerId,
      title,
      description: opts.description,
      steps: opts.steps
        ? {
            create: opts.steps.map((s, i) => ({
              position: i,
              title: s.title,
              body: s.body,
            })),
          }
        : undefined,
    },
  });
  return {
    id: rb.id,
    workspaceId: rb.workspaceId,
    ownerId: rb.ownerId,
    title: rb.title,
  };
}

// Authenticated API call. Returns Response (status, json available).
export async function api(
  user: TestUser | null,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers ?? {});
  if (user) headers.set('cookie', user.cookie);
  if (init.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }
  return fetch(`${BASE_URL}${path}`, { ...init, headers });
}

export const apiAsUser = api; // alias matching the chapter's name
