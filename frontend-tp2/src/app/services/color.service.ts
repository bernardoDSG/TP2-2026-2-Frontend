import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Color, ColorPayload } from '../models/color.model';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class ColorService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/cores`;

  getAll(page = 0, pageSize = 100): Observable<Color[]> {
    return this.http.get<Color[]>(this.apiUrl, { params: { page, pageSize } });
  }

  getById(id: number): Observable<Color> {
    return this.http.get<Color>(`${this.apiUrl}/${id}`);
  }

  findByName(name: string, page = 0, pageSize = 100): Observable<Color[]> {
    return this.http.get<Color[]>(`${this.apiUrl}/nome/${encodeURIComponent(name)}`, { params: { page, pageSize } });
  }

  findByTone(toneId: number, page = 0, pageSize = 100): Observable<Color[]> {
    return this.http.get<Color[]>(`${this.apiUrl}/tonalidade/${toneId}`, { params: { page, pageSize } });
  }

  create(color: ColorPayload): Observable<Color> {
    return this.http.post<Color>(this.apiUrl, color);
  }

  update(id: number, color: ColorPayload): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, color);
  }

  delete(id: number, replacementColorId?: number): Observable<void> {
    let params = new HttpParams();
    if (replacementColorId !== undefined) params = params.set('replacementColorId', replacementColorId);
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { params });
  }
}
