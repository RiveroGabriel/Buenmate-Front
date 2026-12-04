import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { MockInstance } from 'vitest';
import { authGuard } from './auth.guard';
import { providersDePrueba } from '../../../testing/http-de-prueba.helper';
import {
  cerrarSesionDePrueba,
  iniciarSesionAdmin,
  iniciarSesionCorrupta,
  iniciarSesionDePrueba,
} from '../../../testing/sesion-de-prueba.helper';

describe('authGuard', () => {
  let navigate: MockInstance<Router['navigate']>;

  /** Act: el guard usa inject(), por eso corre dentro del contexto de inyección. */
  const ejecutar = () =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  /** Se configura después de preparar el storage: AuthService lo lee al crearse. */
  function preparar(): void {
    TestBed.configureTestingModule({ providers: providersDePrueba() });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  }

  afterEach(() => {
    cerrarSesionDePrueba();
    vi.restoreAllMocks();
  });

  it('con sesión de cliente → deja pasar', () => {
    iniciarSesionDePrueba();
    preparar();

    expect(ejecutar()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('con sesión de admin → deja pasar', () => {
    iniciarSesionAdmin();
    preparar();

    expect(ejecutar()).toBe(true);
  });

  it('con token ilegible → bloquea y redirige a /login', () => {
    iniciarSesionCorrupta();
    preparar();

    expect(ejecutar()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('sin sesión → bloquea y redirige a /login', () => {
    preparar();

    expect(ejecutar()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
