import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginRequest, RegisterRequest, AuthResponse } from '../models/auth.model';
import { environment } from '../../../environments/environments';


@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // URL base donde están los endpoints de autenticación del backend.
  private readonly API_URL = `${environment.apiUrl}/v1/auth`;

  // Nombre con el que vamos a guardar el JWT en localStorage.
  private readonly TOKEN_KEY = 'token';

  // Token como signal: la UI reacciona sola cuando cambia.
  private readonly token = signal<string | null>(this.leerToken());

  // Inyectamos HttpClient para hacer peticiones HTTP y Router para navegar entre páginas.
  constructor(private http: HttpClient, private router: Router) {}

  isLoggedIn(): boolean {
    const expiracion = this.getTokenPayload()?.exp;
    return typeof expiracion === 'number' && expiracion > Date.now() / 1000;
  }

  isAdmin(): boolean {
    if (!this.isLoggedIn()) return false;

    const payload = this.getTokenPayload();
    return payload?.rol === 'ADMIN' || payload?.role === 'ADMIN';
  }

  private leerToken(): string | null {
    // Devuelve el JWT guardado o null si no existe.
    return localStorage.getItem(this.TOKEN_KEY);
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    // Observable → representa una respuesta que llega después.
    return this.http.post<AuthResponse>(`${this.API_URL}/login`, data).pipe(
      // tap() → ejecuta una acción cuando llega la respuesta.
      tap(response => this.saveToken(response.token))
    );
  }

  register(data: RegisterRequest): Observable<AuthResponse> {
    // Enviamos los datos de registro al backend mediante POST.
    return this.http.post<AuthResponse>(`${this.API_URL}/register`, data).pipe(
      // Cuando llega el token, lo guardamos en localStorage.
      tap(response => this.saveToken(response.token))
    );
  }

  logout(): void {
    // Eliminamos el JWT guardado y volvemos al login.
    this.clearToken();
    this.router.navigate(['/login']);
  }

  private clearToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this.token.set(null);
  }

  getToken(): string | null {
    // Lo usa el interceptor para armar el header Authorization.
    return this.token();
  }

  private saveToken(token: string): void {
    // localStorage → guarda datos en el navegador.
    // Acá guardamos el JWT para utilizarlo en futuras peticiones.
    localStorage.setItem(this.TOKEN_KEY, token);
    this.token.set(token);
  }

  // Decodifica el JWT y devuelve el payload como objeto.
  // No verifica la firma: eso lo hace el backend. Solo leemos datos.
  getTokenPayload(): any | null {
    const token = this.token();  // Leemos el token guardado

    if (!token) {
      return null;  // No hay token
    }

    try {
      const payloadBase64 = token.split('.')[1];  // La parte del medio (payload)
      const base64 = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
      const payloadJson = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
      return JSON.parse(payloadJson);              // Convertimos a objeto
    } catch (error) {
      return null;  // Si el token está corrupto
    }
  }

  // Devuelve el rol del usuario, o null si no hay token.
  getRol(): string | null {
    const payload = this.getTokenPayload();
    return payload?.rol || payload?.role || null;
  }
}
