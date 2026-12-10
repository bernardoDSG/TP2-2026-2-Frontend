import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EstadoIpva } from '../models/car.model';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class IpvaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/ipva/estados`;

  getEstados(): Observable<EstadoIpva[]> {
    return this.http.get<EstadoIpva[]>(this.apiUrl);
  }
}
