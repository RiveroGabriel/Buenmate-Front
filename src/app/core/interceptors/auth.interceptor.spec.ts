import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { API, URL, errorHttp, providersDePrueba } from '../../../testing/http-de-prueba.helper';
import { crearTokenDePrueba, cerrarSesionDePrueba, iniciarSesionDePrueba } from '../../../testing/sesion-de-prueba.helper';

describe('authInterceptor', () => {
  let http: HttpTestingController;
  let cliente: HttpClient;

  /** Registra solo el interceptor bajo prueba (después de preparar el storage). */
  function preparar(): void {
    TestBed.configureTestingModule({ providers: providersDePrueba(true) });
    http = TestBed.inject(HttpTestingController);
    cliente = TestBed.inject(HttpClient);
  }

  afterEach(() => {
    http.verify();
    cerrarSesionDePrueba();
  });

  describe('con sesión', () => {
    let token: string;

    beforeEach(() => {
      token = iniciarSesionDePrueba();
      preparar();
    });

    it('petición a la API → agrega Authorization: Bearer <token>', () => {
      cliente.get(URL.productos).subscribe();

      const req = http.expectOne(URL.productos);
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
      req.flush([]);
    });

    it.each(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])('método %s → también lleva el Bearer', metodo => {
      cliente.request(metodo, `${API}/algo`, { body: {} }).subscribe();

      const req = http.expectOne(`${API}/algo`);
      expect(req.request.headers.get('Authorization')).toMatch(/^Bearer /);
      req.flush({});
    });

    it('conserva los headers que ya traía la petición', () => {
      cliente.get(URL.productos, { headers: { 'X-Prueba': '1' } }).subscribe();

      const req = http.expectOne(URL.productos);
      expect(req.request.headers.get('X-Prueba')).toBe('1');
      expect(req.request.headers.has('Authorization')).toBe(true);
      req.flush([]);
    });

    it('401 en una petición autenticada → cierra la sesión y redirige al login', () => {
      const auth = TestBed.inject(AuthService);
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const error = vi.fn();

      cliente.get(URL.pedidos).subscribe({ error });
      const req = http.expectOne(URL.pedidos);
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
      req.flush(null, errorHttp(401));

      expect(error).toHaveBeenCalledOnce();
      expect(error.mock.calls[0][0].status).toBe(401);
      expect(auth.getToken()).toBeNull();
      expect(auth.isLoggedIn()).toBe(false);
      expect(navigate).toHaveBeenCalledWith(['/login']);
    });

    it('401 en login → no cierra una sesión existente ni agrega el token al login', () => {
      const auth = TestBed.inject(AuthService);
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      cliente.post(URL.login, {}).subscribe({ error: () => {} });
      const req = http.expectOne(URL.login);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush(null, errorHttp(401));

      expect(auth.getToken()).toBe(token);
      expect(auth.isLoggedIn()).toBe(true);
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('sin sesión', () => {
    beforeEach(() => preparar());

    it('petición → sale sin Authorization', () => {
      cliente.get(URL.productosActivos).subscribe();

      const req = http.expectOne(URL.productosActivos);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush([]);
    });

    it('después del login → las siguientes peticiones ya llevan el nuevo token', () => {
      const token = crearTokenDePrueba();
      TestBed.inject(AuthService).login({ email: 'a@b.com', password: '1234' }).subscribe();
      const login = http.expectOne(URL.login);
      expect(login.request.headers.has('Authorization')).toBe(false);
      login.flush({ token });

      cliente.get(URL.pedidos).subscribe();

      const req = http.expectOne(URL.pedidos);
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
      req.flush([]);
    });
  });
});
