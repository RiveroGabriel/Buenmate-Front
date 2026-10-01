import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Guard de administrador.
 * Se pone en las rutas de /admin/** y hace dos cosas:
 * 1. Si no hay token → manda al login.
 * 2. Si hay token pero no es ADMIN → manda al inicio.
 */
export const adminGuard: CanActivateFn = (route, state) => {
  // inject() nos permite obtener servicios dentro de funciones (sin constructor).
  const authService = inject(AuthService);
  const router = inject(Router);

  // Paso 1: ¿Está logueado?
  if (!authService.isLoggedIn()) {
    // No hay token → al login.
    router.navigate(['/login']);
    return false;
  }

  // Paso 2: ¿Es admin?
  if (!authService.isAdmin()) {
    // Está logueado pero no tiene permisos → al inicio.
    router.navigate(['/']);
    return false;
  }

  // Si llegó acá: está logueado Y es admin → permite el acceso.
  return true;
};
