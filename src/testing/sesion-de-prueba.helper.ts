/** Helpers for creating and clearing test sessions in localStorage. */

export const CLAVE_TOKEN = 'token';
export const CLAVE_CARRITO = 'carrito';

export type RolPrueba = 'ADMIN' | 'CLIENTE';

export interface UsuarioPrueba {
  email: string;
  rol: RolPrueba;
}

export const CLIENTE_PRUEBA: UsuarioPrueba = { email: 'cliente@buenmate.com', rol: 'CLIENTE' };
export const ADMIN_PRUEBA: UsuarioPrueba = { email: 'admin@buenmate.com', rol: 'ADMIN' };

export function crearTokenConPayload(payload: object): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const ahora = Math.floor(Date.now() / 1000);
  const cuerpo = btoa(JSON.stringify({ iat: ahora, exp: ahora + 3600, ...payload }));
  return `${header}.${cuerpo}.firma-de-prueba`;
}

export function crearTokenDePrueba(usuario: UsuarioPrueba = CLIENTE_PRUEBA, expEnSegundos = 3600): string {
  const ahora = Math.floor(Date.now() / 1000);
  return crearTokenConPayload({ sub: usuario.email, rol: usuario.rol, iat: ahora, exp: ahora + expEnSegundos });
}

export function iniciarSesionDePrueba(usuario: UsuarioPrueba = CLIENTE_PRUEBA, expEnSegundos = 3600): string {
  const token = crearTokenDePrueba(usuario, expEnSegundos);
  localStorage.setItem(CLAVE_TOKEN, token);
  return token;
}

export function iniciarSesionAdmin(): string {
  return iniciarSesionDePrueba(ADMIN_PRUEBA);
}

export function iniciarSesionCorrupta(): void {
  localStorage.setItem(CLAVE_TOKEN, 'header.@@@no-es-base64@@@.firma');
}

export function cerrarSesionDePrueba(): void {
  localStorage.removeItem(CLAVE_TOKEN);
  localStorage.removeItem(CLAVE_CARRITO);
}
