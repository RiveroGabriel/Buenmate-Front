import { Producto } from './producto.model';

// Item que guardamos en el carrito.
export interface ItemCarrito {
  productoId: number;
  nombre: string;
  precio: number;
  imagenUrl?: string | null; // El backend puede devolver una URL o null si no hay foto.
  cantidad: number;
}