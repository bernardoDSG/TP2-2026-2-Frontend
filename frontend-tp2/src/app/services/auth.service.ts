import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, catchError, finalize, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_BASE_URL } from './api-url';

export { API_BASE_URL } from './api-url';

export interface AuthenticatedUser {
  subject: string;
  username: string;
  nome: string;
  email: string;
  roles: string[];
}

export interface UserRegistration {
  nome: string;
  email: string;
  senha: string;
}

export interface LoginCredentials {
  email: string;
  senha: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly userState = signal<AuthenticatedUser | null>(null);
  private readonly loadedState = signal(false);
  private loadRequest?: Observable<AuthenticatedUser | null>;
  private refreshRequest?: Observable<void>;

  readonly currentUser = this.userState.asReadonly();
  readonly isAdmin = computed(() => this.userState()?.roles.includes('ADMIN') ?? false);
  readonly isCliente = computed(() => this.userState()?.roles.includes('CLIENTE') ?? false);

  loadUser(): Observable<AuthenticatedUser | null> {
    if (this.loadedState()) return of(this.userState());
    if (this.loadRequest) return this.loadRequest;

    this.loadRequest = this.http.get<AuthenticatedUser>(`${API_BASE_URL}/auth/me`).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401) return throwError(() => error);
        return this.refreshSession().pipe(
          switchMap(() => this.http.get<AuthenticatedUser>(`${API_BASE_URL}/auth/me`)),
          catchError((refreshError: HttpErrorResponse) => {
            if (refreshError.status === 401) {
              this.userState.set(null);
              this.loadedState.set(true);
              return of(null);
            }
            return throwError(() => refreshError);
          }),
        );
      }),
      tap((user) => {
        this.userState.set(user);
        this.loadedState.set(true);
      }),
      finalize(() => { this.loadRequest = undefined; }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.loadRequest;
  }

  login(credentials: LoginCredentials): Observable<AuthenticatedUser> {
    this.loadedState.set(false);
    return this.http.post<void>(`${API_BASE_URL}/auth/login`, credentials).pipe(
      switchMap(() => this.http.get<AuthenticatedUser>(`${API_BASE_URL}/auth/me`)),
      tap((user) => {
        this.userState.set(user);
        this.loadedState.set(true);
      }),
    );
  }

  register(request: UserRegistration): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}/auth/register`, request);
  }

  requestPasswordReset(email: string): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}/auth/forgot-password`, { email });
  }

  refreshSession(): Observable<void> {
    if (!this.refreshRequest) {
      this.refreshRequest = this.http.post<void>(`${API_BASE_URL}/auth/refresh`, {}).pipe(
        finalize(() => { this.refreshRequest = undefined; }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.refreshRequest;
  }

  logout(): void {
    window.location.assign(`${API_BASE_URL}/auth/logout`);
  }

  clearSession(): void {
    this.userState.set(null);
    this.loadedState.set(true);
  }
}
