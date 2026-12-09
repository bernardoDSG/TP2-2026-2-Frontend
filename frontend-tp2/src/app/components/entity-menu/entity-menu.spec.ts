import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { EntityMenu } from './entity-menu';
import { authInterceptor } from '../../services/auth.interceptor';
import { API_BASE_URL, AuthenticatedUser } from '../../services/auth.service';

describe('EntityMenu', () => {
  function createMenu(user: AuthenticatedUser) {
    TestBed.configureTestingModule({
      imports: [EntityMenu],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    const fixture = TestBed.createComponent(EntityMenu);
    TestBed.inject(HttpTestingController).expectOne(`${API_BASE_URL}/auth/me`).flush(user);
    return fixture;
  }

  it('does not render appearance controls', async () => {
    TestBed.configureTestingModule({
      imports: [EntityMenu],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    const fixture = TestBed.createComponent(EntityMenu);
    TestBed.inject(HttpTestingController).expectOne(`${API_BASE_URL}/auth/me`).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.theme-control')).toBeNull();
    expect(host.querySelector('.theme-button')).toBeNull();
  });

  it('shows only admin reservations to administrators who also have the customer role', async () => {
    const fixture = createMenu({
      subject: 'admin',
      username: 'admin@example.com',
      nome: 'Administrador',
      email: 'admin@example.com',
      roles: ['ADMIN', 'CLIENTE'],
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.nav-item')];
    const reservations = links.filter((link) => link.textContent?.trim() === 'Reservas');
    expect(reservations).toHaveLength(1);
    expect(reservations[0].getAttribute('href')).toBe('/compras/pendentes');
  });

  it('shows customer reservations to customers', async () => {
    const fixture = createMenu({
      subject: 'customer',
      username: 'cliente@example.com',
      nome: 'Cliente',
      email: 'cliente@example.com',
      roles: ['CLIENTE'],
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.nav-item')];
    const reservations = links.filter((link) => link.textContent?.trim() === 'Reservas');
    expect(reservations).toHaveLength(1);
    expect(reservations[0].getAttribute('href')).toBe('/meus-pedidos');
  });
});
