import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Opcional } from '../models/car.model';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class OpcionalService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/opcionais`;

  getAll(): Observable<Opcional[]> {
    return this.http.get<Opcional[]>(this.apiUrl);
  }
}
