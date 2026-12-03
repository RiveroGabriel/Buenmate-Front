export interface Categoria {
  id: number;
  nombre: string;
}

export interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  imagenUrl?: string | null; // El backend puede devolver una URL o null si no hay foto.
  categoria: Categoria | null;
}

