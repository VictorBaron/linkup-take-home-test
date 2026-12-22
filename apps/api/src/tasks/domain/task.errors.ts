import { DomainError, NotFoundError } from '../../shared/errors/domain-error';

export class TaskNotFoundError extends NotFoundError {
  readonly code = 'task_not_found';

  constructor() {
    super('Task not found');
  }
}

export class TaskAlreadyCompletedError extends DomainError {
  readonly code = 'task_already_completed';

  constructor() {
    super('Task is already completed');
  }
}
