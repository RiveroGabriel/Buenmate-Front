import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { appConfig } from './app.config';
import { routes } from './app.routes';
import { URL } from '../testing/http-de-prueba.helper';
import { cerrarSesionDePrueba, iniciarSesionDePrueba } from '../testing/sesion-de-prueba.helper';

describe('appConfig', () => {
  afterEach(() => cerrarSesionDePrueba());

  it('registra el router con las rutas de la app', () => {
    TestBed.configureTestingModule({ providers: [...appConfig.providers] });

    expect(TestBed.inject(Router).config).toEqual(routes);
  });

  it('registra HttpClient con el authInterceptor (con sesión → agrega el Bearer)', () => {
    const token = iniciarSesionDePrueba();
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);

    TestBed.inject(HttpClient).get(URL.pedidos).subscribe();

    const req = http.expectOne(URL.pedidos);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush([]);
    http.verify();
  });
});
