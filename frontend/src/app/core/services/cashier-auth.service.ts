import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { AdminProfile } from './admin-auth.service';

const TOKEN_KEY = 'robobite_cashier_token';
const USER_KEY = 'robobite_cashier_user';

@Injectable({
  providedIn: 'root'
})
export class CashierAuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/cashier/auth`;

  token = signal<string | null>(this.loadToken());
  currentCashier = signal<AdminProfile | null>(this.loadUser());

  isAuthenticated = computed(() => !!this.token() && !!this.currentCashier());

  private loadToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private loadUser(): AdminProfile | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private persistSession(token: string, user: AdminProfile) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.token.set(token);
    this.currentCashier.set(user);
  }

  clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.token.set(null);
    this.currentCashier.set(null);
  }

  login(email: string, password: string): Observable<{ token: string; user: AdminProfile }> {
    return this.http
      .post<ApiResponse<{ token: string; user: AdminProfile }>>(`${this.apiUrl}/login`, {
        email,
        password
      })
      .pipe(
        map(res => res.data),
        tap(data => this.persistSession(data.token, data.user))
      );
  }

  requestAccess(payload: {
    name: string;
    email: string;
    password: string;
    note?: string;
  }): Observable<{ request: AdminProfile; message: string }> {
    return this.http
      .post<ApiResponse<{ request: AdminProfile }>>(`${this.apiUrl}/request-access`, payload)
      .pipe(
        map(res => ({
          request: res.data.request,
          message: res.message || ''
        }))
      );
  }

  checkRequestStatus(email: string): Observable<any> {
    return this.http
      .get<ApiResponse<any>>(`${this.apiUrl}/request-status?email=${encodeURIComponent(email)}`)
      .pipe(map(res => res.data));
  }

  logout() {
    this.clearSession();
    this.router.navigate(['/cashier/login']);
  }
}
