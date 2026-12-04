import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { URL, errorHttp, providersDePrueba } from '../../../testing/http-de-prueba.helper';
import {
  ADMIN_PRUEBA,
  CLAVE_TOKEN,
  CLIENTE_PRUEBA,
  cerrarSesionDePrueba,
  crearTokenConPayload,
  crearTokenDePrueba,
  iniciarSesionAdmin,
  iniciarSesionCorrupta,
  iniciarSesionDePrueba,
} from '../../../testing/sesion-de-prueba.helper';
import { crearLoginRequest, crearRegisterRequest } from '../../../testing/datos-de-prueba.helper';

describe('AuthService', () => {
  let http: HttpTestingController;

  /** Crea el servicio DESPUÉS de preparar el storage: lo lee una sola vez al construirse. */
  function crearAuthService(): AuthService {
    TestBed.configureTestingModule({ providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  afterEach(() => {
    http.verify();
    cerrarSesionDePrueba();
    vi.restoreAllMocks();
  });

  describe('estado inicial', () => {
    it('sin token guardado → no está logueado ni es admin', () => {
      const auth = crearAuthService();

      expect(auth.isLoggedIn()).toBe(false);
      expect(auth.isAdmin()).toBe(false);
      expect(auth.getToken()).toBeNull();
      expect(auth.getRol()).toBeNull();
    });

    it('con sesión de cliente guardada → restaura el token y el rol', () => {
      const token = iniciarSesionDePrueba(CLIENTE_PRUEBA);

      const auth = crearAuthService();

      expect(auth.isLoggedIn()).toBe(true);
      expect(auth.getToken()).toBe(token);
      expect(auth.getRol()).toBe('CLIENTE');
      expect(auth.isAdmin()).toBe(false);
    });

    it('con sesión de admin guardada → isAdmin es true', () => {
      iniciarSesionAdmin();

      const auth = crearAuthService();

      expect(auth.isAdmin()).toBe(true);
      expect(auth.getRol()).toBe('ADMIN');
    });
  });

  describe('getTokenPayload', () => {
    it('token válido → devuelve el payload decodificado', () => {
      iniciarSesionDePrueba(ADMIN_PRUEBA);

      const payload = crearAuthService().getTokenPayload();

      expect(payload).toMatchObject({ sub: ADMIN_PRUEBA.email, rol: 'ADMIN' });
    });

    it.each([
      { descripcion: 'payload que no es Base64', token: 'header.@@@.firma' },
      { descripcion: 'Base64 que no es JSON', token: `header.${btoa('no-json')}.firma` },
      { descripcion: 'token sin puntos', token: 'no-es-jwt' },
    ])('$descripcion → payload null, sin rol y sin admin', ({ token }) => {
      localStorage.setItem(CLAVE_TOKEN, token);

      const auth = crearAuthService();

      expect(auth.getTokenPayload()).toBeNull();
      expect(auth.getRol()).toBeNull();
      expect(auth.isAdmin()).toBe(false);
    });

    it('token corrupto → no cuenta como sesión válida', () => {
      iniciarSesionCorrupta();

      const auth = crearAuthService();

      expect(auth.isLoggedIn()).toBe(false);
      expect(auth.isAdmin()).toBe(false);
    });

    it('JWT vencido → no cuenta como sesión válida', () => {
      iniciarSesionDePrueba(CLIENTE_PRUEBA, -1);

      const auth = crearAuthService();

      expect(auth.isLoggedIn()).toBe(false);
      expect(auth.isAdmin()).toBe(false);
    });
  });

  describe('rol: acepta el claim "rol" o "role"', () => {
    it.each([
      { payload: { rol: 'ADMIN' }, rol: 'ADMIN', admin: true },
      { payload: { role: 'ADMIN' }, rol: 'ADMIN', admin: true },
      { payload: { rol: 'CLIENTE' }, rol: 'CLIENTE', admin: false },
      { payload: { role: 'CLIENTE' }, rol: 'CLIENTE', admin: false },
      { payload: { rol: 'admin' }, rol: 'admin', admin: false }, // límite: distingue mayúsculas
      { payload: {}, rol: null, admin: false }, // límite: sin claim de rol
    ])('payload $payload → rol $rol, admin: $admin', ({ payload, rol, admin }) => {
      localStorage.setItem(CLAVE_TOKEN, crearTokenConPayload(payload));

      const auth = crearAuthService();

      expect(auth.getRol()).toBe(rol);
      expect(auth.isAdmin()).toBe(admin);
    });
  });

  describe('login', () => {
    it('credenciales válidas → POST al backend, guarda el token y queda logueado', () => {
      const auth = crearAuthService();
      const token = crearTokenDePrueba(ADMIN_PRUEBA);
      const credenciales = crearLoginRequest();
      let respuesta: unknown;

      auth.login(credenciales).subscribe(r => (respuesta = r));
      const req = http.expectOne(URL.login);
      req.flush({ token });

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(credenciales);
      expect(respuesta).toEqual({ token });
      expect(localStorage.getItem(CLAVE_TOKEN)).toBe(token);
      expect(auth.isLoggedIn()).toBe(true);
      expect(auth.isAdmin()).toBe(true);
    });

    it.each([401, 500])('backend %i → propaga el error y no guarda token', status => {
      const auth = crearAuthService();
      const error = vi.fn();

      auth.login(crearLoginRequest()).subscribe({ error });
      http.expectOne(URL.login).flush(null, errorHttp(status));

      expect(error).toHaveBeenCalledOnce();
      expect(error.mock.calls[0][0].status).toBe(status);
      expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
      expect(auth.isLoggedIn()).toBe(false);
    });
  });

  describe('register', () => {
    it('datos válidos → POST al backend y deja la sesión iniciada', () => {
      const auth = crearAuthService();
      const token = crearTokenDePrueba();
      const datos = crearRegisterRequest();

      auth.register(datos).subscribe();
      const req = http.expectOne(URL.registro);
      req.flush({ token });

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datos);
      expect(auth.getToken()).toBe(token);
      expect(localStorage.getItem(CLAVE_TOKEN)).toBe(token);
    });

    it('backend 409 (email en uso) → no inicia sesión', () => {
      const auth = crearAuthService();

      auth.register(crearRegisterRequest()).subscribe({ error: () => {} });
      http.expectOne(URL.registro).flush(null, errorHttp(409));

      expect(auth.isLoggedIn()).toBe(false);
    });
  });

  describe('logout', () => {
    it('con sesión → borra el token, actualiza el estado y navega a /login', () => {
      iniciarSesionAdmin();
      const auth = crearAuthService();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      auth.logout();

      expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
      expect(auth.getToken()).toBeNull();
      expect(auth.isLoggedIn()).toBe(false);
      expect(auth.isAdmin()).toBe(false);
      expect(navigate).toHaveBeenCalledWith(['/login']);
    });
  });
});
