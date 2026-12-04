import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { MockInstance } from 'vitest';
import { adminGuard } from './admin.guard';
import { providersDePrueba } from '../../../testing/http-de-prueba.helper';
import {
  CLAVE_TOKEN,
  cerrarSesionDePrueba,
  crearTokenConPayload,
  iniciarSesionAdmin,
  iniciarSesionCorrupta,
  iniciarSesionDePrueba,
} from '../../../testing/sesion-de-prueba.helper';

describe('adminGuard', () => {
  let navigate: MockInstance<Router['navigate']>;

  const ejecutar = () =>
    TestBed.runInInjectionContext(() =>
      adminGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  function preparar(): void {
    TestBed.configureTestingModule({ providers: providersDePrueba() });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  }

  afterEach(() => {
    cerrarSesionDePrueba();
    vi.restoreAllMocks();
  });

  it('con sesión de ADMIN → deja pasar sin redirigir', () => {
    iniciarSesionAdmin();
    preparar();

    expect(ejecutar()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('con claim "role" ADMIN → también deja pasar', () => {
    localStorage.setItem(CLAVE_TOKEN, crearTokenConPayload({ role: 'ADMIN' }));
    preparar();

    expect(ejecutar()).toBe(true);
  });

  it('sin sesión → bloquea y redirige a /login', () => {
    preparar();

    expect(ejecutar()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('token ilegible → bloquea y redirige a /login', () => {
    iniciarSesionCorrupta();
    preparar();

    expect(ejecutar()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it.each([
    { descripcion: 'cliente logueado', preparar: () => iniciarSesionDePrueba() },
    { descripcion: 'token sin rol', preparar: () => localStorage.setItem(CLAVE_TOKEN, crearTokenConPayload({ sub: 'x' })) },
  ])('$descripcion (no admin) → bloquea y redirige al inicio', ({ preparar: prepararSesion }) => {
    prepararSesion();
    preparar();

    expect(ejecutar()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(navigate).not.toHaveBeenCalledWith(['/login']);
  });
});
