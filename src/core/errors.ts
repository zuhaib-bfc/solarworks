import { ZodError } from "zod";

export type ErrorCode =
  | "bad_request"
  | "validation_error"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "internal_error";

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

const make = (code: ErrorCode, status: number) => (message: string, details?: unknown) =>
  new AppError(code, message, status, details);

/** Usage: `throw errors.notFound("Lead not found")`. */
export const errors = {
  badRequest: make("bad_request", 400),
  unauthorized: make("unauthorized", 401),
  forbidden: make("forbidden", 403),
  notFound: make("not_found", 404),
  conflict: make("conflict", 409),
};

export type ErrorBody = { error: { code: ErrorCode; message: string; details?: unknown } };

/** Postgres 23505, possibly wrapped by the ORM as `cause`. */
function isUniqueViolation(e: unknown): boolean {
  const code = (x: unknown) => (x && typeof x === "object" ? (x as { code?: unknown }).code : undefined);
  return code(e) === "23505" || code((e as { cause?: unknown } | null)?.cause) === "23505";
}

/** Single place that turns any thrown value into an HTTP status + JSON body. */
export function toErrorResponse(e: unknown): { status: number; body: ErrorBody } {
  if (e instanceof AppError) {
    return { status: e.status, body: { error: { code: e.code, message: e.message, details: e.details } } };
  }
  if (e instanceof ZodError) {
    const message = "Invalid input";
    return { status: 400, body: { error: { code: "validation_error", message, details: e.issues } } };
  }
  if (isUniqueViolation(e)) {
    return { status: 409, body: { error: { code: "conflict", message: "That value is already in use (it must be unique)" } } };
  }
  console.error(e);
  return { status: 500, body: { error: { code: "internal_error", message: "Something went wrong" } } };
}
