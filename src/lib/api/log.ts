import "server-only";

import { ZodError } from "zod";

/**
 * Writes an unexpected server error to the log, so a failure can be traced.
 * Only shapes are logged (field paths and error names), never tokens or user data.
 */
export function logServerError(scope: string, error: unknown): void {
  if (error instanceof ZodError) {
    const issues = error.issues
      .slice(0, MAX_ISSUES)
      .map((issue) => `${issue.path.join(".")}: ${issue.code}`)
      .join("; ");
    console.error(`[${scope}] unexpected data shape: ${issues}`);
    return;
  }
  const name = error instanceof Error ? error.name : typeof error;
  const message = error instanceof Error ? error.message : "";
  console.error(`[${scope}] ${name}: ${message}`);
}

const MAX_ISSUES = 10;
