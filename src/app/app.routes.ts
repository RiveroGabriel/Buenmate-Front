import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/inicio').then(m => m.Inicio) },
  { path: 'tienda', loadComponent: () => import('./features/catalogo/catalogo').then(m => m.Catalogo) },
  { path: 'productos/:id', loadComponent: () => import('./features/catalogo/producto-detalle').then(m => m.ProductoDetalle) },

  // Auth.
  { path: 'login', loadComponent: () => import('./features/auth/login/login').then(m => m.Login) },
  { path: 'registro', loadComponent: () => import('./features/auth/registro/registro').then(m => m.Registro) },

  // Checkout protegido.
  {
    path: 'checkout', canActivate: [authGuard], loadComponent: () => import('./features/checkout/checkout').then(m => m.Checkout)
  },
  {
  path: 'pedido-creado', loadComponent: () => import('./features/checkout/features/pedido-creado').then(m => m.PedidoCreado)
  },
{
    path: 'mis-compras', canActivate: [authGuard], loadComponent: () => import('./features/checkout/mis-compras').then(m => m.MisCompras)
  }
  ,


  // Admin protegido (solo usuarios con rol ADMIN).
  {
    path: 'admin/pedidos', canActivate: [adminGuard], loadComponent: () => import('./features/admin/pedidos/pedidos').then(m => m.Pedidos)
  },
   {
    path: 'admin/productos', canActivate: [adminGuard], loadComponent: () => import('./features/admin/pedidos/productos/productos').then(m => m.AdminProductos)
  },



  // Ruta comodín.
  { path: '**', redirectTo: '', pathMatch: 'full' }
];
