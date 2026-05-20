import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { OnboardingForm } from './onboarding-form';

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  // If the user already belongs to a workspace, send them there.
  const existing = await prisma.workspaceMember.findFirst({
    where: { userId: session.user.id },
    include: { workspace: { select: { slug: true } } },
  });
  if (existing) {
    redirect(`/w/${existing.workspace.slug}/runbooks`);
  }

  return (
    <main className="flex-1 flex items-center justify-center px-6">
      <div className="w-full max-w-md space-y-6 rounded-lg border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold">Create your workspace</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            A workspace holds your runbooks and your team. You can rename it later.
          </p>
        </header>
        <OnboardingForm />
      </div>
    </main>
  );
}
