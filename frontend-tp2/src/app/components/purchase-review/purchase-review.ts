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
  protected readonly confirmedPayment = signal<Set<number>>(new Set());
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

  protected setPaymentChecked(id: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const next = new Set(this.confirmedPayment());
    if (checked) next.add(id);
    else next.delete(id);
    this.confirmedPayment.set(next);
  }

  protected confirmPayment(purchase: CompraAdmin): void {
    if (!this.confirmedPayment().has(purchase.id)) return;
    this.busyId.set(purchase.id);
    this.errorMessage.set('');
    this.notice.set('');
    this.purchaseService.confirm(purchase.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busyId.set(null)),
    ).subscribe({
      next: () => {
        this.notice.set(`Reserva #${purchase.id} confirmada; veículo marcado como vendido.`);
        this.confirmedPayment.update((checked) => {
          const next = new Set(checked);
          next.delete(purchase.id);
          return next;
        });
        this.load();
      },
      error: () => this.errorMessage.set('Não foi possível confirmar a reserva. Atualize a lista e confira o status.'),
    });
  }

  protected cancelPurchase(purchase: CompraAdmin): void {
    const confirmed = window.confirm(
      'Confirme que você verificou o extrato Nubank e que o cliente foi avisado para não pagar. ' +
      'Um QR Pix estático não pode ser revogado; qualquer pagamento posterior precisará ser tratado manualmente. Cancelar esta reserva?',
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
