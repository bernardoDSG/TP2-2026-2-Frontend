import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './auth.service';

export interface Compra {
  id: number;
  status: 'AGUARDANDO_PAGAMENTO' | 'PAGA' | 'CANCELADA';
  valor: number;
  carroNome: string;
  pixTxid: string;
  pixCopiaECola: string | null;
  criadaEm: string;
}

export interface CompraPendente {
  id: number;
  status: 'AGUARDANDO_PAGAMENTO';
  valor: number;
  carroNome: string;
  compradorEmail: string;
  pixTxid: string;
  criadaEm: string;
}

export interface CompraAdminAction {
  id: number;
  status: 'AGUARDANDO_PAGAMENTO' | 'PAGA' | 'CANCELADA';
  valor: number;
  carroNome: string;
  compradorEmail: string;
  pixTxid: string;
  criadaEm: string;
}

export interface MinhaCompra {
  id: number;
  carroId: number;
  status: 'AGUARDANDO_PAGAMENTO' | 'PAGA' | 'CANCELADA';
  valor: number;
  carroNome: string;
  criadaEm: string;
}

@Injectable({ providedIn: 'root' })
export class PurchaseService {
  private readonly http = inject(HttpClient);

  create(carId: number): Observable<Compra> {
    return this.http.post<Compra>(`${API_BASE_URL}/compras`, { carroId: carId });
  }

  getById(id: number): Observable<Compra> {
    return this.http.get<Compra>(`${API_BASE_URL}/compras/${id}`);
  }

  listMine(): Observable<MinhaCompra[]> {
    return this.http.get<MinhaCompra[]>(`${API_BASE_URL}/compras/minhas`);
  }

  listPending(): Observable<CompraPendente[]> {
    return this.http.get<CompraPendente[]>(`${API_BASE_URL}/compras/pendentes`);
  }

  confirm(id: number): Observable<CompraAdminAction> {
    return this.http.post<CompraAdminAction>(`${API_BASE_URL}/compras/${id}/confirmar`, {});
  }

  cancel(id: number): Observable<CompraAdminAction> {
    return this.http.post<CompraAdminAction>(`${API_BASE_URL}/compras/${id}/cancelar`, {});
  }
}
