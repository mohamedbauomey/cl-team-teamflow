'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useState } from 'react';

export type StepEditable = {
  id: string;
  position: number;
  title: string;
  body: string;
};

type Props = {
  step: StepEditable;
  onChange: (next: Pick<StepEditable, 'title' | 'body'>) => void;
  onDelete: () => void;
  disabled?: boolean;
};

export function StepEditor({ step, onChange, onDelete, disabled }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: step.id });

  const [collapsed, setCollapsed] = useState(false);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border bg-white dark:bg-zinc-900 ${
        isDragging
          ? 'border-zinc-900 shadow-lg dark:border-zinc-100'
          : 'border-zinc-200 dark:border-zinc-800'
      }`}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        <button
          type="button"
          aria-label="Drag to reorder"
          {...attributes}
          {...listeners}
          disabled={disabled}
          className="mt-1 cursor-grab touch-none rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 active:cursor-grabbing disabled:cursor-not-allowed dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden
          >
            <circle cx="5" cy="3" r="1.4" />
            <circle cx="11" cy="3" r="1.4" />
            <circle cx="5" cy="8" r="1.4" />
            <circle cx="11" cy="8" r="1.4" />
            <circle cx="5" cy="13" r="1.4" />
            <circle cx="11" cy="13" r="1.4" />
          </svg>
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-500 tabular-nums">
              {step.position + 1}.
            </span>
            <input
              type="text"
              value={step.title}
              onChange={(e) => onChange({ title: e.target.value, body: step.body })}
              maxLength={120}
              disabled={disabled}
              placeholder="Step title"
              className="flex-1 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-sm font-medium focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
            />
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="rounded p-1 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label={collapsed ? 'Expand' : 'Collapse'}
            >
              {collapsed ? '▸' : '▾'}
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={disabled}
              className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed dark:hover:bg-red-950/40"
              aria-label="Delete step"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
                <path d="M5 1.5h4M2 3.5h10M3.5 3.5l.5 8a1 1 0 001 1h4a1 1 0 001-1l.5-8" stroke="currentColor" strokeWidth="1.2" fill="none" />
              </svg>
            </button>
          </div>
          {!collapsed && (
            <textarea
              value={step.body}
              onChange={(e) => onChange({ title: step.title, body: e.target.value })}
              maxLength={50_000}
              disabled={disabled}
              rows={3}
              placeholder="Instructions, commands, verification criteria…"
              className="block w-full resize-y rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
            />
          )}
        </div>
      </div>
    </li>
  );
}
