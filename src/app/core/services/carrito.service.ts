import { Injectable, computed, signal } from '@angular/core';
import { ItemCarrito } from '../models/carrito.model';
import { Producto } from '../models/producto.model';

@Injectable({
  providedIn: 'root'
})
export class CarritoService {
  // Clave para guardar el carrito en localStorage.
  private readonly CARRITO_KEY = 'carrito';

  // Estado del carrito como signal: al cambiar, la UI se re-renderiza sola.
  private readonly items = signal<ItemCarrito[]>(this.leerDelStorage());

  // Señales de solo lectura para los componentes.
  readonly carrito = this.items.asReadonly();

  // Cuenta la cantidad total de unidades en el carrito.
  readonly cantidadItems = computed(() => this.items().reduce((total, item) => total + item.cantidad, 0));

  // Calcula el total del carrito.
  readonly total = computed(() => this.items().reduce((total, item) => total + (item.precio * item.cantidad), 0));

  // Trae los items del carrito guardados en localStorage.
  private leerDelStorage(): ItemCarrito[] {
    const carrito = localStorage.getItem(this.CARRITO_KEY);
    return carrito ? JSON.parse(carrito) : [];
  }

  // Guarda el carrito en localStorage y avisa a la signal.
  private guardarCarrito(items: ItemCarrito[]): void {
    localStorage.setItem(this.CARRITO_KEY, JSON.stringify(items));
    this.items.set(items);
  }

  // Agrega un producto solo si queda stock para otra unidad.
  agregarProducto(producto: Producto): boolean {
    if (producto.stock <= 0) {
      return false;
    }

    // Leemos del storage para trabajar con copias frescas.
    const carrito = this.leerDelStorage();

    const itemExistente = carrito.find(item => item.productoId === producto.id);

    if (itemExistente) {
      if (itemExistente.cantidad >= producto.stock) {
        return false;
      }

      // Si ya está, aumentamos la cantidad.
      itemExistente.cantidad++;
    } else {
      // Si no está, lo agregamos.
      carrito.push({
        productoId: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        imagenUrl: producto.imagenUrl,
        cantidad: 1
      });
    }
    this.guardarCarrito(carrito);
    return true;
  }

  quitarUnidad(productoId: number): void {
    const carrito = this.leerDelStorage();
    const item = carrito.find(item => item.productoId === productoId);
    if (!item) return;

    if (item.cantidad <= 1) {
      this.guardarCarrito(carrito.filter(item => item.productoId !== productoId));
      return;
    }

    item.cantidad--;
    this.guardarCarrito(carrito);
  }

  eliminarProducto(productoId: number): void {
    const carrito = this.leerDelStorage();
    this.guardarCarrito(carrito.filter(item => item.productoId !== productoId));
  }

  // Vacía el carrito.
  vaciarCarrito(): void {
    localStorage.removeItem(this.CARRITO_KEY);
    this.items.set([]);
  }
}
