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
      default: return 'Aguardando pagamento';
    }
  }
}
