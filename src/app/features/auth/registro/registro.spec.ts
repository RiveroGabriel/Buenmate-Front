import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { MockInstance } from 'vitest';
import { Registro } from './registro';
import { URL, errorHttp, providersDePrueba, sinConexion } from '../../../../testing/http-de-prueba.helper';
import { alertas, botonPorTexto, escribir, linkPorTexto } from '../../../../testing/dom.helper';
import { CLAVE_TOKEN, cerrarSesionDePrueba, crearTokenDePrueba } from '../../../../testing/sesion-de-prueba.helper';

describe('Registro', () => {
  let fixture: ComponentFixture<Registro>;
  let http: HttpTestingController;
  let navigate: MockInstance<Router['navigate']>;

  const MENSAJE_ERROR = 'Error al registrar. El email ya puede estar en uso.';

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Registro], providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(Registro);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    cerrarSesionDePrueba();
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;
  const botonRegistrarse = () => botonPorTexto(dom(), 'Registrarse');

  async function completar(nombre: string, email: string, password: string): Promise<void> {
    escribir(dom(), '#nombre', nombre);
    escribir(dom(), '#email', email);
    escribir(dom(), '#password', password);
    await fixture.whenStable();
  }

  async function clic(texto: string): Promise<void> {
    botonPorTexto(dom(), texto).click();
    await fixture.whenStable();
  }

  it('al abrir → botón deshabilitado y link a iniciar sesión', () => {
    expect(dom().querySelector('h1')?.textContent).toContain('Crear cuenta');
    expect(botonRegistrarse().disabled).toBe(true);
    expect(linkPorTexto(dom(), 'Iniciá sesión')?.getAttribute('href')).toBe('/login');
  });

  it('datos válidos → POST con nombre, email y contraseña, inicia sesión y navega al inicio', async () => {
    await completar('Juana', 'juana@gmail.com', 'Clave2026');
    const token = crearTokenDePrueba();

    await clic('Registrarse');
    const req = http.expectOne(URL.registro);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Juana', email: 'juana@gmail.com', password: 'Clave2026' });
    req.flush({ token });
    await fixture.whenStable();

    expect(localStorage.getItem(CLAVE_TOKEN)).toBe(token);
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  describe('validaciones (límites de cada campo)', () => {
    it.each([
      { caso: 'todo vacío', nombre: '', email: '', password: '', habilitado: false },
      { caso: 'nombre de 1 letra', nombre: 'J', email: 'j@b.com', password: '123456', habilitado: false },
      { caso: 'nombre de 2 letras', nombre: 'Jo', email: 'j@b.com', password: '123456', habilitado: true },
      { caso: 'email inválido', nombre: 'Juana', email: 'juana.com', password: '123456', habilitado: false },
      { caso: 'contraseña de 5', nombre: 'Juana', email: 'j@b.com', password: '12345', habilitado: false },
      { caso: 'contraseña de 6', nombre: 'Juana', email: 'j@b.com', password: '123456', habilitado: true },
    ])('$caso → botón habilitado: $habilitado', async ({ nombre, email, password, habilitado }) => {
      await completar(nombre, email, password);

      expect(botonRegistrarse().disabled).toBe(!habilitado);
    });

    it('enviar el formulario inválido (Enter) → no sale la petición', async () => {
      await completar('J', 'mal', '1');

      dom().querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();

      http.expectNone(URL.registro);
    });
  });

  describe('errores del backend', () => {
    it.each([409, 400, 500])('backend %i → muestra el mensaje de error y no navega', async status => {
      await completar('Juana', 'juana@gmail.com', 'Clave2026');

      await clic('Registrarse');
      http.expectOne(URL.registro).flush(null, errorHttp(status));
      await fixture.whenStable();

      expect(alertas(dom())).toEqual([MENSAJE_ERROR]);
      expect(navigate).not.toHaveBeenCalled();
    });

    it('sin conexión → muestra el mensaje de error', async () => {
      await completar('Juana', 'juana@gmail.com', 'Clave2026');

      await clic('Registrarse');
      http.expectOne(URL.registro).error(sinConexion());
      await fixture.whenStable();

      expect(alertas(dom())).toEqual([MENSAJE_ERROR]);
    });
  });
});
