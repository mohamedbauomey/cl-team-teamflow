import type { Role } from '@prisma/client';

export type Action =
  | 'workspace.update'
  | 'workspace.delete'
  | 'workspace.member.invite'
  | 'workspace.member.remove'
  | 'runbook.create'
  | 'runbook.update'
  | 'runbook.delete'
  | 'runbook.view'
  | 'step.create'
  | 'step.update'
  | 'step.delete'
  | 'step.reorder'
  | 'audit.view';

export type Member = { role: Role; userId: string };
export type Resource = { ownerId?: string };

// Centralized permission check. Never check role strings inline; call this.
//
// Reproduction note vs book: the third `resource` argument is in the book's
// signature but the book's v1 doesn't actually use it. We keep it in the
// signature for forward-compatibility and use it for one new check
// (runbook.delete defers to ownership for members).
export function canDo(member: Member, action: Action, resource?: Resource): boolean {
  const { role } = member;

  // owner can do anything
  if (role === 'owner') return true;

  // admin can do most things
  if (role === 'admin') {
    switch (action) {
      case 'workspace.delete':
        return false; // only owner can delete the workspace
      default:
        return true;
    }
  }

  // member — most permissive default is "view"
  switch (action) {
    case 'runbook.view':
    case 'audit.view':
      return true;
    case 'runbook.update':
    case 'runbook.delete':
    case 'step.create':
    case 'step.update':
    case 'step.delete':
    case 'step.reorder':
      // Members can edit their own runbooks (creator).
      // resource?.ownerId being the same as the acting user.
      return resource?.ownerId === member.userId;
    case 'runbook.create':
      return true;
    default:
      return false;
  }
}
