/** Shared HTTP test providers, API URLs, and simulated network errors. */
import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Routes } from '@angular/router';
import { environment } from '../environments/environments';
import { authInterceptor } from '../app/core/interceptors/auth.interceptor';

export const API = environment.apiUrl;

export const URL = {
  login: `${API}/v1/auth/login`,
  registro: `${API}/v1/auth/register`,
  productos: `${API}/productos`,
  productosActivos: `${API}/productos/activos`,
  producto: (id: number) => `${API}/productos/${id}`,
  subirImagen: `${API}/imagenes/subir`,
  categorias: `${API}/categorias`,
  pedidos: `${API}/pedidos`,
  adminPedidos: `${API}/admin/pedidos`,
  marcarPagado: (id: number) => `${API}/admin/pedidos/${id}/estado?estadoPedido=PAGADO`,
  datosTransferencia: `${API}/datos-transferencia`,
};

const RUTAS_DE_PRUEBA: Routes = [
  { path: '', children: [] },
  { path: 'login', children: [] },
  { path: 'pedido-creado', children: [] },
];

export function providersDePrueba(conInterceptor = false): (Provider | EnvironmentProviders)[] {
  return [
    provideRouter(RUTAS_DE_PRUEBA),
    conInterceptor ? provideHttpClient(withInterceptors([authInterceptor])) : provideHttpClient(),
    provideHttpClientTesting(),
  ];
}

export function errorHttp(status: number) {
  return { status, statusText: 'Error' };
}

export function sinConexion(): ProgressEvent {
  return new ProgressEvent('error');
}
