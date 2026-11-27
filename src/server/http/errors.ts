/** Errors with a message that is safe to show. Anything else becomes "Something went wrong". */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, "INVALID_INPUT", message, details);
  }
}
export class UnauthenticatedError extends AppError {
  constructor(message = "Sign in to continue.") {
    super(401, "UNAUTHENTICATED", message);
  }
}
export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to do this.") {
    super(403, "FORBIDDEN", message);
  }
}
export class NotFoundError extends AppError {
  constructor(message = "This record was not found.") {
    super(404, "NOT_FOUND", message);
  }
}
export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, "CONFLICT", message);
  }
}
export class UnavailableError extends AppError {
  constructor(message: string, status = 503) {
    super(status, "UNAVAILABLE", message);
  }
}

const CONNECTION = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "PROTOCOL_CONNECTION_LOST", "ER_CON_COUNT_ERROR", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "ER_NO_SUCH_TABLE"]);

/** Any thrown value as an AppError. The original is for the server log only. */
export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  const code = (e as { code?: string } | null)?.code;
  if (code && CONNECTION.has(code)) return new UnavailableError("The database is not available. Try again in a moment.");
  if (code === "ER_DUP_ENTRY") return new ConflictError("This record already exists.");
  return new AppError(500, "INTERNAL", "Something went wrong. Try again, or call the help desk.");
}
