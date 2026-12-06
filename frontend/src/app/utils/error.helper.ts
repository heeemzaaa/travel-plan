import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from '../models/types';

export function formatApiError(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) {
    return 'An unexpected error occurred.';
  }

  const body = err.error as ApiErrorBody | null;
  const trace = body?.traceId ? ` (Trace ID: ${body.traceId})` : '';

  if (err.status === 400) {
    if (body?.fieldErrors) {
      const details = Object.entries(body.fieldErrors)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join(', ');
      return `400 Bad Request — ${details}${trace}`;
    }
    return `400 Bad Request — ${body?.message || 'Invalid input'}${trace}`;
  }
  if (err.status === 401) {
    return `401 Unauthorized — Please sign in again.${trace}`;
  }
  if (err.status === 403) {
    return `403 Forbidden — Admin role is required for this action.${trace}`;
  }
  if (err.status === 404) {
    return `404 Not Found — ${body?.message || 'The requested resource was not found.'}${trace}`;
  }
  if (err.status === 409) {
    return `409 Conflict — ${body?.message || 'Resource already exists.'}${trace}`;
  }
  if (err.status === 0) {
    return 'Cannot reach the API server. Please check that the backend is running.';
  }
  return `Error ${err.status} — ${body?.message || err.statusText || 'Server error'}${trace}`;
}
