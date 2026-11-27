import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_BASE_URL, AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.url === API_BASE_URL || request.url.startsWith(`${API_BASE_URL}/`)) {
    const auth = inject(AuthService);
    return next(request.clone({ withCredentials: true })).pipe(
      catchError((error: unknown) => {
        const isAuthenticationEndpoint = request.url.startsWith(`${API_BASE_URL}/auth/`);
        if (!(error instanceof HttpErrorResponse) || error.status !== 401 || isAuthenticationEndpoint) {
          return throwError(() => error);
        }
        return auth.refreshSession().pipe(
          switchMap(() => next(request.clone({ withCredentials: true }))),
          catchError((refreshError: unknown) => {
            if (refreshError instanceof HttpErrorResponse && refreshError.status === 401) {
              auth.clearSession();
            }
            return throwError(() => refreshError);
          }),
        );
      }),
    );
  }
  return next(request);
};
