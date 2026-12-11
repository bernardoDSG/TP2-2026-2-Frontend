import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { MinhaCompra, PurchaseService } from '../../services/purchase.service';
import { MyPurchases } from './my-purchases';

describe('MyPurchases', () => {
  beforeAll(() => registerLocaleData(localePt, 'pt-BR'));

  it('shows the customer reservations in each status without admin confirmation controls', () => {
    const purchases: MinhaCompra[] = [
      {
        id: 1,
        carroId: 10,
        status: 'AGUARDANDO_PAGAMENTO',
        valor: 100,
        carroNome: 'Toyota Corolla',
        criadaEm: '2026-12-01T10:00:00Z',
        expiraEm: '2026-12-01T10:02:00Z',
      },
      {
        id: 2,
        carroId: 11,
        status: 'PAGA',
        valor: 200,
        carroNome: 'Honda Civic',
        criadaEm: '2026-12-02T10:00:00Z',
        expiraEm: null,
      },
      {
        id: 3,
        carroId: 12,
        status: 'CANCELADA',
        valor: 300,
        carroNome: 'Nissan Kicks',
        criadaEm: '2026-12-03T10:00:00Z',
        expiraEm: null,
      },
      {
        id: 4,
        carroId: 13,
        status: 'EXPIRADA',
        valor: 400,
        carroNome: 'Fiat Argo',
        criadaEm: '2026-12-04T10:00:00Z',
        expiraEm: '2026-12-04T10:02:00Z',
      },
    ];

    TestBed.configureTestingModule({
      imports: [MyPurchases],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            loadUser: () => of(null),
            isCliente: () => true,
            isAdmin: () => false,
            currentUser: () => null,
            logout: () => undefined,
          },
        },
        {
          provide: PurchaseService,
          useValue: {
            listMine: () => of(purchases),
            cancelForCustomer: () => of(purchases[0]),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(MyPurchases);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const cards = [...page.querySelectorAll('article.order-card')];
    expect(page.textContent).toContain('Minhas reservas');
    expect(cards).toHaveLength(4);
    expect(cards[0].textContent).toContain('Aguardando pagamento');
    expect(cards[1].textContent).toContain('Pagamento confirmado');
    expect(cards[2].textContent).toContain('Reserva cancelada');
    expect(cards[3].textContent).toContain('Reserva expirada');
    expect(page.textContent).not.toContain('Confirmar recebimento');
    expect(cards[0].textContent).toContain('Cancelar reserva');
    expect(cards[1].textContent).not.toContain('Cancelar reserva');
  });
});
