'use client';

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { StepEditor, type StepEditable } from './step-editor';

type Props = {
  workspaceSlug: string;
  runbookId: string;
  initialSteps: StepEditable[];
  canEdit: boolean;
};

export function RunbookEditor({ workspaceSlug, runbookId, initialSteps, canEdit }: Props) {
  const [steps, setSteps] = useState<StepEditable[]>(initialSteps);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function apiPath(...parts: string[]) {
    return `/api/workspaces/${workspaceSlug}/runbooks/${runbookId}${parts.length ? '/' + parts.join('/') : ''}`;
  }

  async function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = steps.findIndex((s) => s.id === active.id);
    const newIndex = steps.findIndex((s) => s.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const next = arrayMove(steps, oldIndex, newIndex).map((s, i) => ({ ...s, position: i }));
    setSteps(next);
    setError(null);
    try {
      const res = await fetch(apiPath('steps', 'reorder'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ stepIds: next.map((s) => s.id) }),
      });
      if (!res.ok) throw new Error(await safeError(res));
    } catch (e) {
      setError(`Reorder failed: ${e instanceof Error ? e.message : 'unknown error'}`);
      setSteps(steps); // revert
    }
  }

  async function addStep() {
    setError(null);
    try {
      const res = await fetch(apiPath('steps'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'New step', body: '' }),
      });
      if (!res.ok) throw new Error(await safeError(res));
      const { step } = (await res.json()) as { step: StepEditable };
      setSteps((prev) => [...prev, step]);
    } catch (e) {
      setError(`Add failed: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
  }

  async function saveStep(id: string, patch: Pick<StepEditable, 'title' | 'body'>) {
    setSavingId(id);
    setError(null);
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    );
    try {
      const res = await fetch(apiPath('steps', id), {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(await safeError(res));
    } catch (e) {
      setError(`Save failed: ${e instanceof Error ? e.message : 'unknown error'}`);
    } finally {
      setSavingId(null);
    }
  }

  async function deleteStep(id: string) {
    if (!confirm('Delete this step?')) return;
    setError(null);
    const previous = steps;
    setSteps((prev) =>
      prev.filter((s) => s.id !== id).map((s, i) => ({ ...s, position: i })),
    );
    try {
      const res = await fetch(apiPath('steps', id), { method: 'DELETE' });
      if (!res.ok) throw new Error(await safeError(res));
      startTransition(() => router.refresh());
    } catch (e) {
      setError(`Delete failed: ${e instanceof Error ? e.message : 'unknown error'}`);
      setSteps(previous);
    }
  }

  if (!canEdit) {
    return (
      <p className="rounded-md bg-zinc-100 px-3 py-2 text-sm text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
        You don&apos;t have permission to edit this runbook.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </div>
      )}

      {steps.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            This runbook has no steps yet.
          </p>
          <button
            type="button"
            onClick={addStep}
            className="mt-4 inline-flex items-center justify-center rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            + Add the first step
          </button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={steps.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="space-y-2" data-testid="step-list">
              {steps.map((step) => (
                <StepEditor
                  key={step.id}
                  step={step}
                  onChange={(patch) => saveStep(step.id, patch)}
                  onDelete={() => deleteStep(step.id)}
                  disabled={savingId === step.id}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {steps.length > 0 && (
        <button
          type="button"
          onClick={addStep}
          className="w-full rounded-md border-2 border-dashed border-zinc-200 px-4 py-3 text-sm font-medium text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          + Add step
        </button>
      )}
    </div>
  );
}

async function safeError(res: Response) {
  try {
    const data = await res.json();
    return data.error ?? `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}
