import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductoService } from '../../../app/core/services/productoService';
import { CarritoService } from '../../../app/core/services/carrito.service';
import { Producto, Categoria } from '../../../app/core/models/producto.model';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-catalogo',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css'
})
export class Catalogo implements OnInit {
  private productoService = inject(ProductoService);
  private carritoService = inject(CarritoService);

  // Estado como signals: cada write dispara el re-render en zonaless.
  productos = signal<Producto[]>([]);
  cargando = signal(true);
  error = signal('');

  // Filtros del catálogo.
  busqueda = signal('');
  categoriaSeleccionada = signal<number | null>(null);

  // Categorías únicas sacadas de los productos cargados.
  categorias = computed(() => {
    const mapa = new Map<number, Categoria>();
    this.productos().forEach(p => {
      if (p.categoria) {
        mapa.set(p.categoria.id, p.categoria);
      }
    });
    return Array.from(mapa.values());
  });

  // Productos filtrados por categoría y por texto de búsqueda.
  productosFiltrados = computed(() => {
    const texto = this.busqueda().toLowerCase().trim();

    return this.productos().filter(producto => {
      // En la tienda pública mostramos solo productos disponibles.
      const tieneStock = producto.stock > 0;

      const coincideCategoria =
        this.categoriaSeleccionada() === null ||
        producto.categoria?.id === this.categoriaSeleccionada();

      const coincideBusqueda =
        texto === '' || producto.nombre.toLowerCase().includes(texto);

      return tieneStock && coincideCategoria && coincideBusqueda;
    });
  });

  ngOnInit(): void {
    this.productoService.obtenerProductosActivos().subscribe({
      next: (data) => {
        this.productos.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar los productos');
        this.cargando.set(false);
        console.error(err);
      }
    });
  }

  seleccionarCategoria(id: number | null): void {
    this.categoriaSeleccionada.set(id);
  }

  agregarAlCarrito(producto: Producto): void {
    if (!this.carritoService.agregarProducto(producto)) {
      alert(`No hay más stock disponible de ${producto.nombre}.`);
      return;
    }

    alert(`${producto.nombre} agregado al carrito`);
  }

}
