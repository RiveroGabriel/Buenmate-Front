// Item individual del pedido que enviamos al backend.
export interface ItemPedidoRequest {
  productoId: number;
  cantidad: number;
}

// Pedido completo que enviamos al backend.
export interface PedidoRequest {
  items: ItemPedidoRequest[];
}

// Respuesta del backend al crear el pedido.
export interface PedidoResponseDTO {
  id: number;
  fecha: string;
  estado: string;
  total: number;
  usuarioNombre: string;
  usuarioEmail: string;
  items: ItemPedidoResponseDTO[];
}

// El backend devuelve el precio por unidad y la cantidad.
// El subtotal de cada fila se puede calcular como precioUnitario * cantidad.
export interface ItemPedidoResponseDTO {
  productoId: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}
