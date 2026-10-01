import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductoService } from '../../../../core/services/productoService';
import { Categoria, Producto } from '../../../../core/models/producto.model';
import { CategoriaService } from '../../../../core/services/categoria.service';


@Component({
  selector: 'app-admin-productos',
  imports: [CommonModule, FormsModule],
  templateUrl: './productos.html',
  styleUrl: './productos.css'
})
export class AdminProductos implements OnInit {
  private productoService = inject(ProductoService);
  private categoriaService = inject(CategoriaService);

  // Lista de productos y estado como signals.
  productos = signal<Producto[]>([]);
  categorias = signal<Categoria[]>([]);
  cargando = signal(true);
  busqueda = signal('');

  // Estadísticas calculadas a partir de los productos.
  totalProductos = computed(() => this.productos().length);
  stockTotal = computed(() => this.productos().reduce((total, p) => total + p.stock, 0));
  stockBajo = computed(() => this.productos().filter(p => p.stock < 10).length);
  valorInventario = computed(() => this.productos().reduce((total, p) => total + (p.precio * p.stock), 0));

  // Productos filtrados por nombre o categoría.
  productosFiltrados = computed(() => {
    const texto = this.busqueda().toLowerCase().trim();

    if (texto === '') {
      return this.productos();
    }

    return this.productos().filter(p =>
      p.nombre.toLowerCase().includes(texto) ||
      p.categoria?.nombre?.toLowerCase().includes(texto)
    );
  });

  // Control del formulario
  mostrarFormulario = signal(false);
  modoEdicion = signal(false);
  // Objeto del formulario: lo maneja ngModel, no necesita ser signal.
  productoForm: Producto = this.nuevoProductoVacio();

  ngOnInit(): void {
    this.cargarProductos();
    this.cargarCategorias();
  }

  // Crea un producto vacío para el formulario.
  private nuevoProductoVacio(): Producto {
    return {
      id: 0,
      nombre: '',
      descripcion: '',
      precio: 0,
      stock: 0,
      imagen: '',
      categoria: { id: 0, nombre: '' }
    };
  }

  // Trae los productos del backend.
  cargarProductos(): void {
    this.cargando.set(true);
    this.productoService.obtenerProductos().subscribe({
      next: (data) => {
        this.productos.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargando.set(false);
      }
    });
  }

  // Trae las categorías del backend.
  cargarCategorias(): void {
    this.categoriaService.obtenerCategorias().subscribe({
      next: (data) => {
        this.categorias.set(data);
      },
      error: (err) => {
        console.error(err);
      }
    });
  }

  // ===== FORMULARIO =====

  abrirFormulario(): void {
    this.mostrarFormulario.set(true);
    this.modoEdicion.set(false);
    this.productoForm = this.nuevoProductoVacio();
  }

  editarProducto(producto: Producto): void {
    this.mostrarFormulario.set(true);
    this.modoEdicion.set(true);
    // Copiamos el producto para no modificar la lista directamente.
    this.productoForm = { ...producto, categoria: { ...producto.categoria } };
  }

  cancelarFormulario(): void {
    this.mostrarFormulario.set(false);
    this.productoForm = this.nuevoProductoVacio();
  }

  guardarProducto(): void {
    // Armamos el objeto con la categoría completa seleccionada.
    const categoriaSeleccionada = this.categorias().find(
      c => c.id === this.productoForm.categoria.id
    ) || this.productoForm.categoria;

    const productoParaEnviar: Producto = {
      ...this.productoForm,
      categoria: categoriaSeleccionada
    };

    if (this.modoEdicion()) {
      this.productoService.actualizarProducto(productoParaEnviar.id, productoParaEnviar).subscribe({
        next: () => {
          this.cargarProductos();
          this.cancelarFormulario();
        },
        error: (err) => {
          console.error(err);
          alert('Error al actualizar el producto');
        }
      });
    } else {
      this.productoService.crearProducto(productoParaEnviar).subscribe({
        next: () => {
          this.cargarProductos();
          this.cancelarFormulario();
        },
        error: (err) => {
          console.error(err);
          alert('Error al crear el producto');
        }
      });
    }
  }

  // ===== ELIMINAR =====

  eliminarProducto(id: number): void {
    if (!confirm('¿Estás seguro de eliminar este producto?')) {
      return;
    }

    this.productoService.eliminarProducto(id).subscribe({
      next: () => {
        this.cargarProductos();
      },
      error: (err) => {
        console.error(err);
        alert('Error al eliminar el producto');
      }
    });
  }
}
