import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { StatusUso } from '../models/status-uso.model';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class StatusUsoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/status-usos`;

  getAll(): Observable<StatusUso[]> {
    return this.http.get<StatusUso[]>(this.apiUrl);
  }
}
