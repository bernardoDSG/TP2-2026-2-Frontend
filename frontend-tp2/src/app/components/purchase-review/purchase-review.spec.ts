import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CompraAdmin, PurchaseService } from '../../services/purchase.service';
import { PurchaseReview } from './purchase-review';

describe('PurchaseReview', () => {
  beforeAll(() => registerLocaleData(localePt, 'pt-BR'));

  it('shows pending and paid reservations, with confirmation controls only on pending ones', () => {
    const purchases: CompraAdmin[] = [
      {
        id: 1,
        status: 'AGUARDANDO_PAGAMENTO',
        valor: 100,
        carroNome: 'Toyota Corolla',
        compradorEmail: 'cliente@example.com',
        pixTxid: 'TXID-PENDENTE',
        criadaEm: '2026-12-01T10:00:00Z',
      },
      {
        id: 2,
        status: 'PAGA',
        valor: 200,
        carroNome: 'Honda Civic',
        compradorEmail: 'outro@example.com',
        pixTxid: 'TXID-PAGO',
        criadaEm: '2026-12-02T10:00:00Z',
      },
    ];

    TestBed.configureTestingModule({
      imports: [PurchaseReview],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            loadUser: () => of(null),
            isCliente: () => false,
            isAdmin: () => true,
            currentUser: () => null,
            logout: () => undefined,
          },
        },
        {
          provide: PurchaseService,
          useValue: { listForAdmin: () => of(purchases) },
        },
      ],
    });

    const fixture = TestBed.createComponent(PurchaseReview);
    fixture.detectChanges();

    const cards = [...(fixture.nativeElement as HTMLElement).querySelectorAll('article.purchase-card')];
    expect(cards).toHaveLength(2);
    expect(cards[0].textContent).toContain('Aguardando pagamento');
    expect(cards[0].querySelector('.confirm-check')).not.toBeNull();
    expect(cards[0].textContent).toContain('Confirmar recebimento');
    expect(cards[1].textContent).toContain('Pagamento confirmado');
    expect(cards[1].querySelector('.confirm-check')).toBeNull();
    expect(cards[1].textContent).not.toContain('Confirmar recebimento');
  });
});
