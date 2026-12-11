import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './auth.service';

export interface Compra {
  id: number;
  status: 'AGUARDANDO_PAGAMENTO' | 'PAGA' | 'CANCELADA' | 'EXPIRADA';
  valor: number;
  carroNome: string;
  pixTxid: string;
  pixCopiaECola: string | null;
  criadaEm: string;
  expiraEm: string | null;
}

export interface CompraAdmin {
  id: number;
  status: 'AGUARDANDO_PAGAMENTO' | 'PAGA';
  valor: number;
  carroNome: string;
  compradorEmail: string;
  pixTxid: string;
  criadaEm: string;
  expiraEm: string | null;
}

export interface CompraAdminAction {
  id: number;
  status: 'AGUARDANDO_PAGAMENTO' | 'PAGA' | 'CANCELADA';
  valor: number;
  carroNome: string;
  compradorEmail: string;
  pixTxid: string;
  criadaEm: string;
  expiraEm: string | null;
}

export interface MinhaCompra {
  id: number;
  carroId: number;
  status: 'AGUARDANDO_PAGAMENTO' | 'PAGA' | 'CANCELADA' | 'EXPIRADA';
  valor: number;
  carroNome: string;
  criadaEm: string;
  expiraEm: string | null;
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

  listForAdmin(): Observable<CompraAdmin[]> {
    return this.http.get<CompraAdmin[]>(`${API_BASE_URL}/compras/admin`);
  }

  confirm(id: number): Observable<CompraAdminAction> {
    return this.http.post<CompraAdminAction>(`${API_BASE_URL}/compras/${id}/confirmar`, {});
  }

  cancel(id: number): Observable<CompraAdminAction> {
    return this.http.post<CompraAdminAction>(`${API_BASE_URL}/compras/${id}/cancelar`, {});
  }

  cancelForCustomer(id: number): Observable<MinhaCompra> {
    return this.http.post<MinhaCompra>(`${API_BASE_URL}/compras/${id}/cancelar`, {});
  }
}
