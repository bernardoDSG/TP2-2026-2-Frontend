import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, Subscription, catchError, exhaustMap, finalize, takeWhile, timer } from 'rxjs';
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
  private pollingSubscription?: Subscription;

  protected readonly compra = signal<Compra | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly isCancelling = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly copied = signal(false);
  protected readonly qrImage = signal('');
  protected readonly nowMs = signal(Date.now());

  protected readonly remainingSeconds = computed(() => {
    const order = this.compra();
    if (!order || order.status !== 'AGUARDANDO_PAGAMENTO' || !order.expiraEm) {
      return null;
    }
    const diffMs = Date.parse(order.expiraEm) - this.nowMs();
    if (Number.isNaN(diffMs)) return null;
    return Math.max(0, Math.ceil(diffMs / 1000));
  });

  protected readonly formattedRemaining = computed(() => {
    const total = this.remainingSeconds();
    if (total === null) return '';
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  });

  constructor() {
    const countdownId = setInterval(() => this.nowMs.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(countdownId));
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
      case 'EXPIRADA': return 'Reserva expirada';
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
        if (updated.status !== 'AGUARDANDO_PAGAMENTO') {
          this.stopPolling();
        }
      },
      error: () => this.errorMessage.set('Não foi possível atualizar o estado da compra.'),
    });
  }

  protected cancelReservation(): void {
    const order = this.compra();
    if (!order || order.status !== 'AGUARDANDO_PAGAMENTO' || this.isCancelling()) return;
    if (!window.confirm(`Deseja cancelar a reserva do ${order.carroNome}?`)) return;

    this.isCancelling.set(true);
    this.errorMessage.set('');
    this.purchaseService.cancelForCustomer(order.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isCancelling.set(false)),
    ).subscribe({
      next: (updated) => {
        this.stopPolling();
        this.compra.set({
          ...order,
          status: updated.status,
          pixCopiaECola: null,
        });
      },
      error: (error: { status?: number }) => {
        if (error.status === 409) {
          this.refreshStatus();
          this.errorMessage.set('Esta reserva não pode mais ser cancelada; o status foi atualizado.');
          return;
        }
        this.errorMessage.set(error.status === 403
          ? 'Esta reserva pertence a outro usuário.'
          : 'Não foi possível cancelar a reserva no momento. Tente novamente.');
      },
    });
  }

  private iniciarCompra(): void {
    const carroId = Number(this.route.snapshot.paramMap.get('carroId'));
    if (!Number.isSafeInteger(carroId) || carroId < 1) {
      this.isLoading.set(false);
      this.errorMessage.set('Identificador de veículo inválido.');
      return;
    }

    this.stopPolling();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.qrImage.set('');
    this.copied.set(false);
    this.purchaseService.create(carroId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: async (compra) => {
        this.compra.set(compra);
        this.nowMs.set(Date.now());
        this.isLoading.set(false);
        if (compra.status === 'AGUARDANDO_PAGAMENTO') {
          if (compra.pixCopiaECola) {
            try {
              this.qrImage.set(await QRCode.toDataURL(compra.pixCopiaECola, {
                errorCorrectionLevel: 'M',
                margin: 1,
                width: 280,
              }));
            } catch {
              this.errorMessage.set('Não foi possível gerar a imagem do QR Code. Use o código Pix copia e cola.');
            }
          } else {
            this.errorMessage.set('O código Pix ainda não está disponível. Clique em Atualizar status em instantes.');
          }
          this.acompanharStatus(compra.id);
        }
      },
      error: (error: { status?: number }) => {
        this.isLoading.set(false);
        this.errorMessage.set(error.status === 503
          ? 'O pagamento não está disponível no momento. Tente novamente mais tarde.'
          : error.status === 409
            ? 'Este veículo não está mais disponível para compra.'
            : error.status === 400
              ? 'Não foi possível iniciar a compra. Saia da conta, entre novamente e tente outra vez.'
              : error.status === 401
                ? 'Sua sessão expirou. Entre novamente para continuar.'
                : 'Não foi possível iniciar a compra. Verifique sua conexão e tente novamente.');
      },
    });
  }

  private acompanharStatus(compraId: number): void {
    this.stopPolling();
    this.pollingSubscription = timer(5000, 5000).pipe(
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

  private stopPolling(): void {
    this.pollingSubscription?.unsubscribe();
    this.pollingSubscription = undefined;
  }
}
