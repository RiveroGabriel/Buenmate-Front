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
  productoForm: Producto & { categoria: Categoria } = this.nuevoProductoVacio();
  // Archivo elegido en el selector; null significa que no se eligió una foto nueva.
  archivoImagen: File | null = null;

  // Mensaje para avisar si el tipo o el tamaño de la foto no son válidos.
  errorImagen = signal('');


  ngOnInit(): void {
    this.cargarProductos();
    this.cargarCategorias();
  }

  // Crea un producto vacío para el formulario.
  private nuevoProductoVacio(): Producto & { categoria: Categoria } {
    return {
      id: 0,
      nombre: '',
      descripcion: '',
      precio: 0,
      stock: 0,
      imagenUrl: '',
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



  // Controla si se muestra el campo para crear una categoría desde el modal.
mostrarNuevaCategoria = signal(false);

// Texto que se escribe en el campo de nueva categoría.
// Es una propiedad normal porque se enlaza con ngModel.
nuevaCategoriaNombre = '';

// Estado y mensaje para informar el resultado de la petición.
guardandoCategoria = signal(false);
errorCategoria = signal('');

  // ===== FORMULARIO =====

 abrirFormulario(): void {
  this.mostrarFormulario.set(true);
  this.modoEdicion.set(false);
  this.productoForm = this.nuevoProductoVacio();

  // Empieza el formulario nuevo sin una imagen ni errores anteriores.
  this.archivoImagen = null;
  this.errorImagen.set('');
}

editarProducto(producto: Producto): void {
  this.mostrarFormulario.set(true);
  this.modoEdicion.set(true);
  this.productoForm = {
    ...producto,
    categoria: producto.categoria ? { ...producto.categoria } : { id: 0, nombre: '' }
  };

  // No reemplaza la imagen actual hasta que elijas otra.
  this.archivoImagen = null;
  this.errorImagen.set('');
}

cancelarFormulario(): void {
  this.mostrarFormulario.set(false);
  this.productoForm = this.nuevoProductoVacio();

  // Descarta la imagen elegida si se cancela.
  this.archivoImagen = null;
  this.errorImagen.set('');
}


  // Crea la categoría con el nombre ingresado y selecciona la respuesta del backend.
crearCategoria(): void {
  const nombre = this.nuevaCategoriaNombre.trim();

  // No enviamos nombres vacíos.
  if (!nombre) {
    this.errorCategoria.set('Ingresá un nombre para la categoría.');
    return;
  }

  this.guardandoCategoria.set(true);
  this.errorCategoria.set('');

  this.categoriaService.crearCategoria(nombre).subscribe({
    next: (categoria) => {
      // Agregamos la categoría devuelta a la lista para que aparezca en el selector.
      this.categorias.update(categorias => [...categorias, categoria]);

      // La dejamos seleccionada para el producto que se está creando/editando.
      this.productoForm.categoria = categoria;

      this.nuevaCategoriaNombre = '';
      this.mostrarNuevaCategoria.set(false);
      this.guardandoCategoria.set(false);
    },
    error: (err) => {
      console.error(err);
      this.errorCategoria.set('No se pudo crear la categoría. Puede que ya exista.');
      this.guardandoCategoria.set(false);
    }
  });
}


// Valida el archivo elegido antes de permitir su subida.
seleccionarImagen(event: Event): void {
  const input = event.target as HTMLInputElement;
  const archivo = input.files?.[0];

  // Si se canceló el selector, no cambiamos la selección anterior.
  if (!archivo) {
    return;
  }

  const extensionesPermitidas = ['jpg', 'jpeg', 'png', 'webp'];
  const extension = archivo.name.split('.').pop()?.toLowerCase() ?? '';
  const esImagen = archivo.type.startsWith('image/');
  const pesaMenosDe5MB = archivo.size <= 5 * 1024 * 1024;

  this.errorImagen.set('');

  if (!esImagen || !extensionesPermitidas.includes(extension) || !pesaMenosDe5MB) {
    this.archivoImagen = null;
    this.errorImagen.set('Elegí una imagen JPG, PNG o WEBP de hasta 5 MB.');
    input.value = ''; // Permite volver a elegir el mismo archivo después del error.
    return;
  }

  this.archivoImagen = archivo;
}


  guardarProducto(): void {
  // Preparamos el producto con la categoría seleccionada.
  const categoriaSeleccionada = this.categorias().find(
    categoria => categoria.id === this.productoForm.categoria.id
  ) || this.productoForm.categoria;

  const productoParaEnviar: Producto = {
    ...this.productoForm,
    categoria: categoriaSeleccionada
  };

  // Esta función guarda el producto después de tener lista la imagen,
  // o directamente si no se seleccionó una nueva.
  const guardarEnBackend = (producto: Producto): void => {
    const solicitud = this.modoEdicion()
      ? this.productoService.actualizarProducto(producto.id, producto)
      : this.productoService.crearProducto(producto);

    solicitud.subscribe({
      next: () => {
        this.cargarProductos();
        this.cancelarFormulario();
      },
      error: (err) => {
        console.error(err);
        alert(this.modoEdicion()
          ? 'Error al actualizar el producto'
          : 'Error al crear el producto');
      }
    });
  };

  // Sin archivo nuevo, conserva producto.imagenUrl y guarda normalmente.
  if (!this.archivoImagen) {
    guardarEnBackend(productoParaEnviar);
    return;
  }

  // Primero envía el archivo como multipart/form-data al backend.
  this.errorImagen.set('');
  this.productoService.subirImagen(this.archivoImagen).subscribe({
    next: (imagenUrl) => {
      // La respuesta contiene la URL que el backend espera en imagenUrl.
      this.productoForm.imagenUrl = imagenUrl;
      guardarEnBackend({
        ...productoParaEnviar,
        imagenUrl
      });
    },
    error: (err) => {
      console.error(err);
      this.errorImagen.set('No se pudo subir la foto. Revisá el formato, el tamaño y tu sesión de administrador.');
    }
  });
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
