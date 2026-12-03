/** Factories for realistic backend DTOs shared across unit tests. */
import { Categoria, Producto } from '../app/core/models/producto.model';
import { ItemCarrito } from '../app/core/models/carrito.model';
import { PedidoResponseDTO } from '../app/core/models/pedido.model';
import { DatosTransferencia } from '../app/core/models/datosTransferencia';
import { LoginRequest, RegisterRequest } from '../app/core/models/auth.model';
import { CLAVE_CARRITO } from './sesion-de-prueba.helper';

export const CATEGORIA_MATES: Categoria = { id: 1, nombre: 'Mates' };
export const CATEGORIA_BOMBILLAS: Categoria = { id: 2, nombre: 'Bombillas' };

export function crearCategoria(cambios: Partial<Categoria> = {}): Categoria {
  return { ...CATEGORIA_MATES, ...cambios };
}

export function crearProducto(cambios: Partial<Producto> = {}): Producto {
  return {
    id: 1,
    nombre: 'Mate Imperial',
    descripcion: 'Mate de calabaza con virola de alpaca',
    precio: 25000,
    stock: 15,
    imagenUrl: 'http://localhost:8080/uploads/mate.jpg',
    categoria: { ...CATEGORIA_MATES },
    ...cambios,
  };
}

export function crearProductoSinCategoria(cambios: Partial<Producto> = {}): Producto {
  return { ...crearProducto(cambios), categoria: null as unknown as Categoria };
}

export function crearCatalogo(): Producto[] {
  return [
    crearProducto({ id: 1, nombre: 'Mate Imperial', precio: 25000, stock: 15 }),
    crearProducto({ id: 2, nombre: 'Mate Camionero', precio: 18000, stock: 5, imagenUrl: undefined }),
    crearProducto({ id: 3, nombre: 'Bombilla Pico de Loro', precio: 8000, stock: 30, categoria: { ...CATEGORIA_BOMBILLAS } }),
    crearProducto({ id: 4, nombre: 'Bombilla Resorte', precio: 6000, stock: 2, categoria: { ...CATEGORIA_BOMBILLAS } }),
  ];
}

export function crearItemCarrito(cambios: Partial<ItemCarrito> = {}): ItemCarrito {
  return {
    productoId: 1,
    nombre: 'Mate Imperial',
    precio: 25000,
    imagenUrl: 'http://localhost:8080/uploads/mate.jpg',
    cantidad: 1,
    ...cambios,
  };
}

export function guardarCarritoDePrueba(items: ItemCarrito[]): void {
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items));
}

export function crearPedidoDto(cambios: Partial<PedidoResponseDTO> = {}): PedidoResponseDTO {
  return {
    id: 10,
    fecha: '2026-11-20',
    estado: 'PENDIENTE',
    total: 50000,
    usuarioNombre: 'Juana Pérez',
    usuarioEmail: 'juana@gmail.com',
    items: [],
    ...cambios,
  };
}

export function crearDatosTransferencia(cambios: Partial<DatosTransferencia> = {}): DatosTransferencia {
  return {
    cbu: '0000003100012345678901',
    alias: 'BUEN.MATE.TIENDA',
    titular: 'BuenMate SRL',
    ...cambios,
  };
}

export function crearLoginRequest(cambios: Partial<LoginRequest> = {}): LoginRequest {
  return { email: 'cliente@buenmate.com', password: 'Clave2026', ...cambios };
}

export function crearRegisterRequest(cambios: Partial<RegisterRequest> = {}): RegisterRequest {
  return { email: 'nuevo@buenmate.com', password: 'Clave2026', ...cambios };
}
