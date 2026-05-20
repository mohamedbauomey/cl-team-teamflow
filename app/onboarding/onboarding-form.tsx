'use client';

import { useActionState } from 'react';
import { createWorkspace, type OnboardingState } from './actions';

const initial: OnboardingState = {};

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(createWorkspace, initial);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-200">
          {state.error}
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="workspaceName" className="block text-sm font-medium">
          Workspace name
        </label>
        <input
          type="text"
          id="workspaceName"
          name="workspaceName"
          required
          autoFocus
          autoComplete="organization"
          maxLength={60}
          placeholder="Acme Engineering"
          className="block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {pending ? 'Creating…' : 'Create workspace'}
      </button>
    </form>
  );
}
