import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Carro, CarroPayload, EstimativaCustos, SimulacaoFinanciamento } from '../models/car.model';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class CarService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/carros`;

  getAll(page = 0, pageSize = 100): Observable<Carro[]> {
    return this.http.get<Carro[]>(this.apiUrl, { params: { page, pageSize } });
  }

  getById(id: number): Observable<Carro> {
    return this.http.get<Carro>(`${this.apiUrl}/${id}`);
  }

  getSimilares(id: number, limit = 4): Observable<Carro[]> {
    return this.http.get<Carro[]>(`${this.apiUrl}/${id}/similares`, { params: { limit } });
  }

  getCustos(
    id: number,
    options: { estadoId?: number | null; kmMes?: number; precoCombustivel?: number } = {},
  ): Observable<EstimativaCustos> {
    let params = new HttpParams();
    if (options.estadoId != null) params = params.set('estadoId', options.estadoId);
    if (options.kmMes != null) params = params.set('kmMes', options.kmMes);
    if (options.precoCombustivel != null) params = params.set('precoCombustivel', options.precoCombustivel);
    return this.http.get<EstimativaCustos>(`${this.apiUrl}/${id}/custos`, { params });
  }

  simularFinanciamento(
    id: number,
    options: { entrada?: number; parcelas?: number; taxaMensal?: number; sistema?: 'PRICE' | 'SAC' },
  ): Observable<SimulacaoFinanciamento> {
    let params = new HttpParams();
    if (options.entrada != null) params = params.set('entrada', options.entrada);
    if (options.parcelas != null) params = params.set('parcelas', options.parcelas);
    if (options.taxaMensal != null) params = params.set('taxaMensal', options.taxaMensal);
    if (options.sistema) params = params.set('sistema', options.sistema);
    return this.http.get<SimulacaoFinanciamento>(`${this.apiUrl}/${id}/simulacao-financiamento`, { params });
  }

  findByName(name: string, page = 0, pageSize = 100): Observable<Carro[]> {
    return this.http.get<Carro[]>(`${this.apiUrl}/nome/${encodeURIComponent(name)}`, { params: { page, pageSize } });
  }

  findByColor(colorId: number, page = 0, pageSize = 100): Observable<Carro[]> {
    return this.http.get<Carro[]>(`${this.apiUrl}/cor/${colorId}`, { params: { page, pageSize } });
  }

  findByStatus(statusId: number, page = 0, pageSize = 100): Observable<Carro[]> {
    return this.http.get<Carro[]>(`${this.apiUrl}/status-uso/${statusId}`, { params: { page, pageSize } });
  }

  findByBrand(brandId: number, page = 0, pageSize = 100): Observable<Carro[]> {
    return this.http.get<Carro[]>(`${this.apiUrl}/marca/${brandId}`, { params: { page, pageSize } });
  }

  findByCategory(categoryId: number, page = 0, pageSize = 100): Observable<Carro[]> {
    return this.http.get<Carro[]>(`${this.apiUrl}/categoria/${categoryId}`, { params: { page, pageSize } });
  }

  create(carro: CarroPayload): Observable<Carro> {
    return this.http.post<Carro>(this.apiUrl, carro);
  }

  uploadImage(id: number, image: File): Observable<void> {
    const data = new FormData();
    data.append('imagem', image, image.name);
    return this.http.post<void>(`${this.apiUrl}/${id}/imagem`, data);
  }

  deleteImage(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/imagem`);
  }

  imageDownloadUrl(id: number): string {
    return `${this.apiUrl}/${id}/imagem/download`;
  }

  update(id: number, carro: CarroPayload): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, carro);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
