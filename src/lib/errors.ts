/**
 * Extracts a human-readable message from standard Error instances as well as
 * Supabase PostgREST plain error objects ({ message, code, details }).
 */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (error && typeof error === 'object') {
    const obj = error as { message?: unknown; code?: unknown };
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message;
    }
    if (typeof obj.code === 'string' && obj.code.trim()) {
      return `Request failed (${obj.code}).`;
    }
  }
  if (typeof error === 'string' && error.trim()) {
    return error;
  }
  return fallback;
}
