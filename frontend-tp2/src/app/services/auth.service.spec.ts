import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { API_BASE_URL, AuthService, AuthenticatedUser } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('uses the backend session cookie and caches the authenticated user', () => {
    const user: AuthenticatedUser = {
      subject: 'keycloak-user-id',
      username: 'admin@example.com',
      nome: 'Admin',
      email: 'admin@example.com',
      roles: ['ADMIN'],
    };
    let response: AuthenticatedUser | null | undefined;

    service.loadUser().subscribe((value) => { response = value; });
    const request = http.expectOne(`${API_BASE_URL}/auth/me`);
    expect(request.request.withCredentials).toBe(true);
    request.flush(user);

    expect(response).toEqual(user);
    expect(service.currentUser()).toEqual(user);
    expect(service.isAdmin()).toBe(true);
    service.loadUser().subscribe((cached) => { response = cached; });
    expect(response).toEqual(user);
    http.expectNone(`${API_BASE_URL}/auth/me`);
  });

  it('refreshes an expired session and treats a rejected refresh as anonymous', () => {
    let response: AuthenticatedUser | null | undefined;
    service.loadUser().subscribe((value) => { response = value; });
    http.expectOne(`${API_BASE_URL}/auth/me`).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    http.expectOne(`${API_BASE_URL}/auth/refresh`).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });

    expect(response).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(service.isAdmin()).toBe(false);
  });

  it('submits credentials to the backend and loads the new session', () => {
    const user: AuthenticatedUser = {
      subject: 'keycloak-user-id',
      username: 'cliente@example.com',
      nome: 'Cliente',
      email: 'cliente@example.com',
      roles: ['CLIENTE'],
    };
    let response: AuthenticatedUser | undefined;

    service.login({ email: 'cliente@example.com', senha: 'correct horse battery staple' })
      .subscribe((value) => { response = value; });
    const login = http.expectOne(`${API_BASE_URL}/auth/login`);
    expect(login.request.method).toBe('POST');
    expect(login.request.body).toEqual({ email: 'cliente@example.com', senha: 'correct horse battery staple' });
    expect(login.request.withCredentials).toBe(true);
    login.flush(null);

    http.expectOne(`${API_BASE_URL}/auth/me`).flush(user);
    expect(response).toEqual(user);
    expect(service.currentUser()).toEqual(user);
  });
});
