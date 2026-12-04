import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const esAutenticacion = /\/v1\/auth\/(login|register)$/.test(request.url);
  const token = esAutenticacion ? null : authService.getToken();

  const requestAutenticada = token
    ? request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    })
    : request;

  return next(requestAutenticada).pipe(
    catchError(error => {
      if (token && error instanceof HttpErrorResponse && error.status === 401) {
        authService.logout();
      }

      return throwError(() => error);
    })
  );
};
