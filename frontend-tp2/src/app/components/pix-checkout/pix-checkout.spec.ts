import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { Compra, MinhaCompra, PurchaseService } from '../../services/purchase.service';
import { PixCheckout } from './pix-checkout';

describe('PixCheckout', () => {
  beforeAll(() => registerLocaleData(localePt, 'pt-BR'));

  function setup(purchaseServiceMock: Partial<PurchaseService>, carroId = '1') {
    TestBed.configureTestingModule({
      imports: [PixCheckout],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ carroId }) },
          },
        },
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
          useValue: purchaseServiceMock,
        },
      ],
    });
    const fixture = TestBed.createComponent(PixCheckout);
    fixture.detectChanges();
    return fixture;
  }

  it('creates a Mercado Pago reservation, renders Pix code and countdown, and cancels on request', async () => {
    const compra: Compra = {
      id: 10,
      status: 'AGUARDANDO_PAGAMENTO',
      valor: 500,
      carroNome: 'Toyota Corolla',
      pixTxid: 'TP2TESTE123456',
      pixCopiaECola: '00020101021226830014br.gov.bcb.pix',
      criadaEm: new Date().toISOString(),
      expiraEm: new Date(Date.now() + 90_000).toISOString(),
    };
    const cancelled: MinhaCompra = {
      id: 10,
      carroId: 1,
      status: 'CANCELADA',
      valor: 500,
      carroNome: 'Toyota Corolla',
      criadaEm: compra.criadaEm,
      expiraEm: compra.expiraEm,
    };
    const cancelForCustomer = vi.fn(() => of(cancelled));
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    const fixture = setup({
      create: () => of(compra),
      getById: () => of(compra),
      cancelForCustomer,
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Toyota Corolla');
    expect(page.textContent).toContain('Aguardando pagamento');
    expect(page.textContent).toContain('TP2TESTE123456');
    expect(page.textContent).toContain('Tempo restante:');
    expect((page.querySelector('#pix-copy-code') as HTMLTextAreaElement)?.value).toBe(compra.pixCopiaECola);

    const cancelBtn = [...page.querySelectorAll('button')].find((btn) =>
      btn.textContent?.includes('Cancelar reserva'),
    );
    expect(cancelBtn).toBeDefined();
    cancelBtn?.click();
    fixture.detectChanges();

    expect(confirmSpy).toHaveBeenCalled();
    expect(cancelForCustomer).toHaveBeenCalledWith(10);
    expect(page.textContent).toContain('Reserva cancelada');
    confirmSpy.mockRestore();
  });

  it('displays paid confirmation state when purchase is already PAGA', () => {
    const paid: Compra = {
      id: 11,
      status: 'PAGA',
      valor: 500,
      carroNome: 'Honda Civic',
      pixTxid: 'TP2PAGO123456',
      pixCopiaECola: null,
      criadaEm: '2026-12-01T10:00:00Z',
      expiraEm: '2026-12-01T10:02:00Z',
    };

    const fixture = setup({
      create: () => of(paid),
    });

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Pagamento confirmado');
    expect(page.textContent).toContain('O veículo foi marcado como vendido.');
  });

  it('shows unavailable error when Mercado Pago returns 503', () => {
    const fixture = setup({
      create: () => throwError(() => ({ status: 503 })),
    });

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('O pagamento não está disponível no momento.');
  });
});
