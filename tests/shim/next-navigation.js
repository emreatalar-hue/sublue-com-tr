export class NotFoundError extends Error { constructor() { super('NEXT_NOT_FOUND'); this.notFound = true; } }
export function notFound() { throw new NotFoundError(); }
