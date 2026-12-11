import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MinhaCompra, PurchaseService } from '../../services/purchase.service';
import { EntityMenu } from '../entity-menu/entity-menu';

@Component({
  selector: 'app-my-purchases',
  imports: [CommonModule, RouterLink, EntityMenu],
  templateUrl: './my-purchases.html',
  styleUrl: './my-purchases.css',
})
export class MyPurchases {
  private readonly purchaseService = inject(PurchaseService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly purchases = signal<MinhaCompra[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly busyId = signal<number | null>(null);
  protected readonly notice = signal('');

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.purchaseService.listMine().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (purchases) => this.purchases.set(purchases),
      error: () => this.errorMessage.set('Não foi possível carregar suas reservas. Tente novamente.'),
    });
  }

  protected statusLabel(status: MinhaCompra['status']): string {
    switch (status) {
      case 'PAGA': return 'Pagamento confirmado';
      case 'CANCELADA': return 'Reserva cancelada';
      case 'EXPIRADA': return 'Reserva expirada';
      default: return 'Aguardando pagamento';
    }
  }

  protected cancelReservation(purchase: MinhaCompra): void {
    if (!window.confirm(`Deseja cancelar a reserva do ${purchase.carroNome}?`)) return;

    this.busyId.set(purchase.id);
    this.errorMessage.set('');
    this.notice.set('');
    this.purchaseService.cancelForCustomer(purchase.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busyId.set(null)),
    ).subscribe({
      next: () => {
        this.notice.set('Cobrança cancelada no Mercado Pago. O veículo voltou a ficar disponível.');
        this.load();
      },
      error: (error: { status?: number }) => {
        this.errorMessage.set(error.status === 403
          ? 'Esta reserva pertence a outro usuário.'
          : error.status === 409
            ? 'Esta reserva não pode mais ser cancelada.'
            : 'Não foi possível cancelar a reserva. Tente novamente.');
      },
    });
  }
}
