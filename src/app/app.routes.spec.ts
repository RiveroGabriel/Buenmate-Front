import { Type } from '@angular/core';
import { Route } from '@angular/router';
import { routes } from './app.routes';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { Inicio } from './features/inicio';
import { Catalogo } from './features/catalogo/catalogo';
import { ProductoDetalle } from './features/catalogo/producto-detalle';
import { Login } from './features/auth/login/login';
import { Registro } from './features/auth/registro/registro';
import { Checkout } from './features/checkout/checkout';
import { PedidoCreado } from './features/checkout/features/pedido-creado';
import { Pedidos } from './features/admin/pedidos/pedidos';
import { AdminProductos } from './features/admin/pedidos/productos/productos';

describe('routes', () => {
  const ruta = (path: string): Route => {
    const encontrada = routes.find(r => r.path === path);
    if (!encontrada) throw new Error(`No existe la ruta "${path}"`);
    return encontrada;
  };

  it.each<{ path: string; componente: Type<unknown> }>([
    { path: '', componente: Inicio },
    { path: 'tienda', componente: Catalogo },
    { path: 'productos/:id', componente: ProductoDetalle },
    { path: 'login', componente: Login },
    { path: 'registro', componente: Registro },
    { path: 'checkout', componente: Checkout },
    { path: 'pedido-creado', componente: PedidoCreado },
    { path: 'admin/pedidos', componente: Pedidos },
    { path: 'admin/productos', componente: AdminProductos },
  ])('"/$path" → carga $componente.name de forma lazy', async ({ path, componente }) => {
    const cargado = await (ruta(path).loadComponent as () => Promise<Type<unknown>>)();

    expect(cargado).toBe(componente);
  });

  it('checkout → protegido por authGuard', () => {
    expect(ruta('checkout').canActivate).toEqual([authGuard]);
  });

  it.each(['admin/pedidos', 'admin/productos'])('"/%s" → protegido por adminGuard', path => {
    expect(ruta(path).canActivate).toEqual([adminGuard]);
  });

  it.each(['', 'tienda', 'productos/:id', 'login', 'registro', 'pedido-creado'])('"/%s" → pública (sin guard)', path => {
    expect(ruta(path).canActivate).toBeUndefined();
  });

  it('ruta comodín → redirige al inicio y es la última', () => {
    const ultima = routes[routes.length - 1];

    expect(ultima).toEqual({ path: '**', redirectTo: '', pathMatch: 'full' });
  });
});
