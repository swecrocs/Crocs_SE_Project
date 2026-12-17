import { HttpErrorResponse } from '@angular/common/http';

// A message worth showing to the user: the backend's own when it sent one
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) return "Can't reach the server. Please try again.";
  return error.error?.error ?? fallback;
}
