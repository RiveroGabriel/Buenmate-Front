import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Producto } from '../core/models/producto.model';
import { ProductoService } from '../core/services/productoService';

@Component({
  selector: 'app-inicio',
  imports: [CommonModule, RouterLink],
  templateUrl: './inicio.html'
})
export class Inicio implements OnInit {
  private readonly productoService = inject(ProductoService);
  productosDestacados = signal<Producto[]>([]);
  cargando = signal(true);
  error = signal(false);

  ngOnInit(): void {
    this.productoService.obtenerProductosActivos().subscribe({
      next: productos => {
        // Inicio solo promociona productos disponibles.
        this.productosDestacados.set(
          productos
            .filter(producto => producto.stock > 0)
            .slice(0, 3)
        );
        this.cargando.set(false);
      },
      error: error => {
        this.error.set(true);
        this.cargando.set(false);
        console.error('No se pudieron cargar los productos destacados', error);
      }
    });
  }
}
