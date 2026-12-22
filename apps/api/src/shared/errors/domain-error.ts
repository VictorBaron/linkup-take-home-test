export abstract class DomainError extends Error {
  abstract readonly code: string;
}

export abstract class NotFoundError extends DomainError {}
