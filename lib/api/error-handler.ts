import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ForbiddenError,
  RunbookNotFoundError,
  StepNotFoundError,
  UnauthorizedError,
  WorkspaceNotFoundError,
} from '@/lib/errors';
import { logger } from '@/lib/logger';

export function handleApiError(error: unknown, context: string) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: error.publicMessage }, { status: 401 });
  }
  if (error instanceof WorkspaceNotFoundError || error instanceof RunbookNotFoundError || error instanceof StepNotFoundError) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (error instanceof ForbiddenError) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: 'Invalid input', issues: error.issues },
      { status: 400 },
    );
  }
  logger.error(`${context}.unexpected`, { error: String(error) });
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
