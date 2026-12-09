import { HttpErrorResponse } from '@angular/common/http';
import { formatApiError } from './error.helper';

describe('formatApiError', () => {
  it('formats 400 validation errors with fieldErrors', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: {
        message: 'Validation failed',
        traceId: 'trace-1',
        fieldErrors: { email: 'must be valid' },
      },
    });
    const text = formatApiError(err);
    expect(text).toContain('400 Bad Request');
    expect(text).toContain('email: must be valid');
    expect(text).toContain('trace-1');
  });

  it('formats 401, 403, and 404 responses clearly', () => {
    expect(formatApiError(new HttpErrorResponse({ status: 401 }))).toContain('401 Unauthorized');
    expect(formatApiError(new HttpErrorResponse({ status: 403 }))).toContain('403 Forbidden');
    expect(
      formatApiError(new HttpErrorResponse({ status: 404, error: { message: 'User not found' } }))
    ).toContain('404 Not Found — User not found');
  });

  it('formats default 400, conflict, unavailable, and server failures', () => {
    expect(formatApiError(new HttpErrorResponse({ status: 400 }))).toContain('400 Bad Request — Invalid input');
    expect(formatApiError(new HttpErrorResponse({ status: 409 }))).toContain('409 Conflict — Resource already exists.');
    expect(formatApiError(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach the API server.');
    expect(formatApiError(new HttpErrorResponse({ status: 502, statusText: 'Bad Gateway' })))
      .toContain('Error 502 — Bad Gateway');
    expect(formatApiError(new Error('unexpected'))).toBe('An unexpected error occurred.');
  });
});
