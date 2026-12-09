import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, catchError, exhaustMap, takeWhile, timer } from 'rxjs';
import QRCode from 'qrcode';
import { Compra, PurchaseService } from '../../services/purchase.service';
import { EntityMenu } from '../entity-menu/entity-menu';

@Component({
  selector: 'app-pix-checkout',
  imports: [CommonModule, RouterLink, EntityMenu],
  templateUrl: './pix-checkout.html',
  styleUrl: './pix-checkout.css',
})
export class PixCheckout {
  private readonly route = inject(ActivatedRoute);
  private readonly purchaseService = inject(PurchaseService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly compra = signal<Compra | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly copied = signal(false);
  protected readonly qrImage = signal('');

  constructor() {
    this.iniciarCompra();
  }

  protected retry(): void {
    this.iniciarCompra();
  }

  protected async copyPixCode(): Promise<void> {
    const code = this.compra()?.pixCopiaECola;
    if (!code) return;
    if (!navigator.clipboard) {
      this.errorMessage.set('Seu navegador não permite copiar automaticamente. Selecione e copie o código Pix.');
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
      this.errorMessage.set('');
    } catch {
      this.errorMessage.set('Não foi possível copiar o código Pix. Selecione e copie o texto.');
    }
  }

  protected formatStatus(status: Compra['status']): string {
    switch (status) {
      case 'PAGA': return 'Pagamento confirmado';
      case 'CANCELADA': return 'Reserva cancelada';
      default: return 'Aguardando pagamento';
    }
  }

  protected refreshStatus(): void {
    const compra = this.compra();
    if (!compra || compra.status !== 'AGUARDANDO_PAGAMENTO') return;
    this.purchaseService.getById(compra.id).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (updated) => {
        this.compra.set(updated);
        this.errorMessage.set('');
      },
      error: () => this.errorMessage.set('Não foi possível atualizar o estado da compra.'),
    });
  }

  private iniciarCompra(): void {
    const carroId = Number(this.route.snapshot.paramMap.get('carroId'));
    if (!Number.isSafeInteger(carroId) || carroId < 1) {
      this.isLoading.set(false);
      this.errorMessage.set('Identificador de veículo inválido.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.qrImage.set('');
    this.purchaseService.create(carroId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: async (compra) => {
        this.compra.set(compra);
        this.isLoading.set(false);
        if (compra.status === 'AGUARDANDO_PAGAMENTO' && compra.pixCopiaECola) {
          try {
            this.qrImage.set(await QRCode.toDataURL(compra.pixCopiaECola, {
              errorCorrectionLevel: 'M',
              margin: 1,
              width: 280,
            }));
          } catch {
            this.errorMessage.set('Não foi possível gerar a imagem do QR Code. Use o código Pix copia e cola.');
          }
          this.acompanharStatus(compra.id);
        }
      },
      error: (error: { status?: number }) => {
        this.isLoading.set(false);
        this.errorMessage.set(error.status === 503
          ? 'O Pix não está configurado no backend. Configure os dados do recebedor localmente.'
          : error.status === 409
            ? 'Este veículo não está mais disponível para compra.'
            : error.status === 400
              ? 'O backend não recebeu um e-mail válido da sessão. Saia, entre novamente e confira o e-mail cadastrado na conta.'
              : error.status === 401
                ? 'Sua sessão expirou. Entre novamente para continuar.'
                : error.status && error.status > 0
                  ? `O backend respondeu com HTTP ${error.status}. Consulte a resposta da requisição para mais detalhes.`
                  : 'Não foi possível conectar ao backend. Verifique se a API está em execução.');
      },
    });
  }

  private acompanharStatus(compraId: number): void {
    timer(5000, 5000).pipe(
      exhaustMap(() => this.purchaseService.getById(compraId).pipe(
        catchError(() => {
          this.errorMessage.set('Não foi possível atualizar o pagamento. A consulta será tentada novamente.');
          return EMPTY;
        }),
      )),
      takeWhile((compra) => compra.status === 'AGUARDANDO_PAGAMENTO', true),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (compra) => {
        this.compra.set(compra);
      },
      error: () => this.errorMessage.set('Não foi possível consultar o estado do pagamento.'),
    });
  }
}
