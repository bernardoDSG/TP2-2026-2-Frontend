import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { CompraAdmin, PurchaseService } from '../../services/purchase.service';
import { EntityMenu } from '../entity-menu/entity-menu';

@Component({
  selector: 'app-purchase-review',
  imports: [CommonModule, EntityMenu],
  templateUrl: './purchase-review.html',
  styleUrl: './purchase-review.css',
})
export class PurchaseReview {
  private readonly purchaseService = inject(PurchaseService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly purchases = signal<CompraAdmin[]>([]);
  protected readonly loading = signal(true);
  protected readonly busyId = signal<number | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly notice = signal('');

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.purchaseService.listForAdmin().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (purchases) => this.purchases.set(purchases),
      error: () => this.errorMessage.set('Não foi possível carregar as reservas.'),
    });
  }

  protected statusLabel(status: CompraAdmin['status']): string {
    return status === 'PAGA' ? 'Pagamento confirmado' : 'Aguardando pagamento';
  }

  protected confirmPayment(purchase: CompraAdmin): void {
    this.busyId.set(purchase.id);
    this.errorMessage.set('');
    this.notice.set('');
    this.purchaseService.confirm(purchase.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busyId.set(null)),
    ).subscribe({
      next: () => {
        this.notice.set(`Pagamento da reserva #${purchase.id} sincronizado com o Mercado Pago.`);
        this.load();
      },
      error: (error: { status?: number }) => {
        this.errorMessage.set(error.status === 409
          ? 'O Mercado Pago ainda não confirmou o pagamento desta reserva.'
          : 'Não foi possível consultar o pagamento. Atualize a lista e confira o status.');
      },
    });
  }

  protected cancelPurchase(purchase: CompraAdmin): void {
    const confirmed = window.confirm(
      'O Mercado Pago cancelará a cobrança antes de liberar o veículo. Se o pagamento já tiver sido aprovado, a venda será concluída. Deseja continuar?',
    );
    if (!confirmed) return;
    this.busyId.set(purchase.id);
    this.errorMessage.set('');
    this.notice.set('');
    this.purchaseService.cancel(purchase.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busyId.set(null)),
    ).subscribe({
      next: () => {
        this.notice.set(`Reserva #${purchase.id} cancelada.`);
        this.load();
      },
      error: () => this.errorMessage.set('Não foi possível cancelar a reserva. Atualize a lista e confira o status.'),
    });
  }
}
