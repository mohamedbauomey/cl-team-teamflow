// Typed error classes. Route handlers catch these and map to HTTP responses.
//
// Reproduction note vs book: the book lists these as a 40+-line block. They
// are mechanical; included in full here so route handlers compile.

export class UnauthorizedError extends Error {
  publicMessage = 'Sign in required';
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

export class WorkspaceNotFoundError extends Error {
  publicMessage = 'Not found';
  constructor() {
    super('Workspace not found');
    this.name = 'WorkspaceNotFoundError';
  }
}

export class ForbiddenError extends Error {
  publicMessage = 'Forbidden';
  constructor(public action?: string) {
    super(action ? `Forbidden: ${action}` : 'Forbidden');
    this.name = 'ForbiddenError';
  }
}

export class RunbookNotFoundError extends Error {
  publicMessage = 'Not found';
  constructor() {
    super('Runbook not found');
    this.name = 'RunbookNotFoundError';
  }
}

export class StepNotFoundError extends Error {
  publicMessage = 'Not found';
  constructor() {
    super('Step not found');
    this.name = 'StepNotFoundError';
  }
}
