import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService, AuthenticatedUser } from '../../services/auth.service';
import { API_BASE_URL } from '../../services/api-url';
import { LandingPage } from './landing-page';

describe('LandingPage', () => {
  let http: HttpTestingController;
  let currentUser: WritableSignal<AuthenticatedUser | null>;

  beforeAll(() => registerLocaleData(localePt, 'pt-BR'));

  beforeEach(async () => {
    currentUser = signal<AuthenticatedUser | null>(null);
    await TestBed.configureTestingModule({
      imports: [LandingPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            currentUser: currentUser.asReadonly(),
            loadUser: () => of(currentUser()),
            logout: vi.fn(),
          },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('shows one photographed representative per category, with category-specific copy', async () => {
    const fixture = TestBed.createComponent(LandingPage);
    fixture.detectChanges();

    const request = http.expectOne(`${API_BASE_URL}/carros?page=0&pageSize=100`);
    request.flush([
      { id: 1, nome: 'Toyota Corolla', nomeCarro: 'Corolla', marcaNome: 'Toyota', categoriaNome: 'Sedan', statusUso: 'SEMINOVO', imagemUrl: '/carros/1/imagem', preco: 100 },
      { id: 2, nome: 'Honda Civic', nomeCarro: 'Civic', marcaNome: 'Honda', categoriaNome: 'Sedan', statusUso: 'USADO', imagemUrl: '/carros/2/imagem', preco: 200 },
      { id: 3, nome: 'Onix', nomeCarro: 'Onix', marcaNome: 'Chevrolet', categoriaNome: 'Hatch', statusUso: 'SEMINOVO', imagemUrl: '/carros/3/imagem', preco: 300 },
      { id: 4, nome: 'Kicks', nomeCarro: 'Kicks', marcaNome: 'Nissan', categoriaNome: 'SUV', statusUso: 'USADO', imagemUrl: '/carros/4/imagem', preco: 400 },
      { id: 5, nome: 'Sem foto', nomeCarro: 'Sem foto', marcaNome: 'Marca', categoriaNome: 'SUV', statusUso: 'USADO', imagemUrl: null, preco: 500 },
    ]);

    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('.story-step').length).toBe(3);
    expect(element.querySelectorAll('.story-car img').length).toBe(3);
    expect([...element.querySelectorAll('.story-step .landing-eyebrow')].map((node) => node.textContent?.split('·')[1]?.trim()))
      .toEqual(['Sedan', 'Hatch', 'SUV']);
    expect(element.querySelectorAll('.step-description')[0].textContent)
      .not.toBe(element.querySelectorAll('.step-description')[1].textContent);
    expect(element.querySelectorAll('.step-description')[1].textContent)
      .not.toBe(element.querySelectorAll('.step-description')[2].textContent);
    expect(element.querySelector('.story-steps')?.textContent).not.toContain('R$');
    expect(element.querySelector('.story-steps')?.textContent).not.toContain('Seminovo');
    expect(element.querySelector('[routerLink="/carros"]')).toBeTruthy();
    expect(element.querySelector('a[href="/carros/detalhes/1"]')).toBeTruthy();
  });

  it('keeps the catalog link available when the car API fails', async () => {
    const fixture = TestBed.createComponent(LandingPage);
    fixture.detectChanges();

    http.expectOne(`${API_BASE_URL}/carros?page=0&pageSize=100`).flush('Unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Não foi possível carregar as fotos agora');
    expect(element.querySelector('a[href="/carros"]')).toBeTruthy();
  });

  it('shows the signed-in account instead of the login link', async () => {
    currentUser.set({
      subject: 'user-123',
      username: 'maria@example.com',
      nome: 'Maria',
      email: 'maria@example.com',
      roles: ['CLIENTE'],
    });

    const fixture = TestBed.createComponent(LandingPage);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/carros?page=0&pageSize=100`).flush([]);
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.header-account-name')?.textContent?.trim()).toBe('Maria');
    expect(element.querySelector('.header-account-actions')).toBeTruthy();
    expect(element.querySelector('.header-login')).toBeNull();
    expect(element.querySelector('.landing-header nav .text-button')?.textContent?.trim()).toBe('Sair');
  });
});
