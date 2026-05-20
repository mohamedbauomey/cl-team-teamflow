import { z } from 'zod';

export const CreateRunbookSchema = z.object({
  title: z.string().min(1, 'Title is required').max(120, 'Title too long'),
  description: z.string().max(500, 'Description too long').optional().nullable(),
});
export type CreateRunbookInput = z.infer<typeof CreateRunbookSchema>;

export const UpdateRunbookSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  description: z.string().max(500).optional().nullable(),
});
export type UpdateRunbookInput = z.infer<typeof UpdateRunbookSchema>;

export const CreateStepSchema = z.object({
  title: z.string().min(1).max(120),
  body: z.string().max(50_000, 'Step body capped at 50K chars'),
});
export type CreateStepInput = z.infer<typeof CreateStepSchema>;
