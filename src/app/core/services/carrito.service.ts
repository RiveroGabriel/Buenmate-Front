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

  // Agrega un producto al carrito. Si ya existe, suma 1 a la cantidad.
  agregarProducto(producto: Producto): void {
    // Leemos del storage para trabajar con copias frescas.
    const carrito = this.leerDelStorage();

    const itemExistente = carrito.find(item => item.productoId === producto.id);

    if (itemExistente) {
      // Si ya está, aumentamos la cantidad.
      itemExistente.cantidad++;
    } else {
      // Si no está, lo agregamos.
      carrito.push({
        productoId: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        imagen: producto.imagen,
        cantidad: 1
      });
    }
    this.guardarCarrito(carrito);
  }

  // Vacía el carrito.
  vaciarCarrito(): void {
    localStorage.removeItem(this.CARRITO_KEY);
    this.items.set([]);
  }
}
