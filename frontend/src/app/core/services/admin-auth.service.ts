import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';

export interface AdminProfile {
  _id: string;
  name: string;
  email: string;
  role: 'PRIMARY_ADMIN' | 'ADMIN';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note?: string;
  reviewedAt?: string | null;
  createdAt?: string;
}

const TOKEN_KEY = 'robobite_admin_token';
const USER_KEY = 'robobite_admin_user';

@Injectable({
  providedIn: 'root'
})
export class AdminAuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/admin/auth`;

  token = signal<string | null>(this.loadToken());
  currentAdmin = signal<AdminProfile | null>(this.loadUser());

  isAuthenticated = computed(() => !!this.token() && !!this.currentAdmin());
  isPrimaryAdmin = computed(() => this.currentAdmin()?.role === 'PRIMARY_ADMIN');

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

  private persistSession(token: string, admin: AdminProfile) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(admin));
    this.token.set(token);
    this.currentAdmin.set(admin);
  }

  clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.token.set(null);
    this.currentAdmin.set(null);
  }

  login(email: string, password: string): Observable<{ token: string; admin: AdminProfile }> {
    return this.http
      .post<ApiResponse<{ token: string; admin: AdminProfile }>>(`${this.apiUrl}/login`, {
        email,
        password
      })
      .pipe(
        map(res => res.data),
        tap(data => this.persistSession(data.token, data.admin))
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

  checkRequestStatus(email: string): Observable<{
    found: boolean;
    name?: string;
    email?: string;
    role?: string;
    status?: 'PENDING' | 'APPROVED' | 'REJECTED';
    reviewedAt?: string;
  }> {
    return this.http
      .get<ApiResponse<any>>(`${this.apiUrl}/request-status?email=${encodeURIComponent(email)}`)
      .pipe(map(res => res.data));
  }

  fetchMe(): Observable<AdminProfile> {
    return this.http
      .get<ApiResponse<{ admin: AdminProfile }>>(`${this.apiUrl}/me`)
      .pipe(
        map(res => res.data.admin),
        tap(admin => {
          localStorage.setItem(USER_KEY, JSON.stringify(admin));
          this.currentAdmin.set(admin);
        })
      );
  }

  logout() {
    this.clearSession();
    this.router.navigate(['/admin/login']);
  }
}
