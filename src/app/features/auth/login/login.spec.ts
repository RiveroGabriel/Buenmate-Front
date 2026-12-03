import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { MockInstance } from 'vitest';
import { Login } from './login';
import { URL, errorHttp, providersDePrueba, sinConexion } from '../../../../testing/http-de-prueba.helper';
import { alertas, botonPorTexto, escribir, linkPorTexto } from '../../../../testing/dom.helper';
import { CLAVE_TOKEN, cerrarSesionDePrueba, crearTokenDePrueba } from '../../../../testing/sesion-de-prueba.helper';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let http: HttpTestingController;
  let navigate: MockInstance<Router['navigate']>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Login], providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    cerrarSesionDePrueba();
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;
  const botonIngresar = () => botonPorTexto(dom(), 'Ingresar');

  async function completar(email: string, password: string): Promise<void> {
    escribir(dom(), '#email', email);
    escribir(dom(), '#password', password);
    await fixture.whenStable();
  }

  async function clic(texto: string): Promise<void> {
    botonPorTexto(dom(), texto).click();
    await fixture.whenStable();
  }

  it('al abrir → muestra el formulario con el botón deshabilitado y sin alertas', () => {
    expect(dom().querySelector('h1')?.textContent).toContain('Iniciar sesión');
    expect(botonIngresar().disabled).toBe(true);
    expect(alertas(dom())).toEqual([]);
    expect(linkPorTexto(dom(), 'Registrate')?.getAttribute('href')).toBe('/registro');
  });

  it('datos válidos → POST con credenciales, guarda el token y navega al inicio', async () => {
    await completar('cliente@buenmate.com', 'Clave2026');
    const token = crearTokenDePrueba();

    await clic('Ingresar');
    const req = http.expectOne(URL.login);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'cliente@buenmate.com', password: 'Clave2026' });
    req.flush({ token });
    await fixture.whenStable();

    expect(localStorage.getItem(CLAVE_TOKEN)).toBe(token);
    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(alertas(dom())).toEqual([]);
  });

  describe('validaciones', () => {
    it.each([
      { caso: 'campos vacíos', email: '', password: '' },
      { caso: 'email vacío', email: '', password: 'Clave2026' },
      { caso: 'email con formato inválido', email: 'no-es-email', password: 'Clave2026' },
      { caso: 'contraseña vacía', email: 'a@b.com', password: '' },
      { caso: 'contraseña de 3 caracteres (límite inferior)', email: 'a@b.com', password: '123' },
    ])('$caso → botón deshabilitado', async ({ email, password }) => {
      await completar(email, password);

      expect(botonIngresar().disabled).toBe(true);
    });

    it('contraseña de 4 caracteres (justo en el mínimo) → botón habilitado', async () => {
      await completar('a@b.com', '1234');

      expect(botonIngresar().disabled).toBe(false);
    });

    it('enviar el formulario inválido (Enter) → no sale la petición', async () => {
      await completar('no-es-email', '1');

      dom().querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();

      http.expectNone(URL.login);
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('errores del backend', () => {
    it.each([401, 403, 500])('backend %i → muestra "Email o contraseña incorrectos" y no navega', async status => {
      await completar('cliente@buenmate.com', 'incorrecta');

      await clic('Ingresar');
      http.expectOne(URL.login).flush(null, errorHttp(status));
      await fixture.whenStable();

      expect(alertas(dom())).toEqual(['Email o contraseña incorrectos']);
      expect(navigate).not.toHaveBeenCalled();
      expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
    });

    it('sin conexión → muestra el mismo mensaje de error', async () => {
      await completar('cliente@buenmate.com', 'Clave2026');

      await clic('Ingresar');
      http.expectOne(URL.login).error(sinConexion());
      await fixture.whenStable();

      expect(alertas(dom())).toContain('Email o contraseña incorrectos');
    });
  });
});
