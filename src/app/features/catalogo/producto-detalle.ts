import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';
import { CarritoService } from '../../core/services/carrito.service';
import { ProductoService } from '../../core/services/productoService';
import { Producto } from '../../core/models/producto.model';

@Component({
  selector: 'app-producto-detalle',
  imports: [CommonModule, RouterLink],
  templateUrl: './producto-detalle.html'
})
export class ProductoDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productoService = inject(ProductoService);
  private readonly carritoService = inject(CarritoService);

  producto = signal<Producto | null>(null);
  cargando = signal(true);
  error = signal(false);

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap(params => {
        const id = Number(params.get('id'));
        this.cargando.set(true);
        this.error.set(false);
        this.producto.set(null);

        // El endpoint público trae activos; buscamos aquí el que corresponde a la URL.
        return this.productoService.obtenerProductosActivos().pipe(
          map(productos => productos.find(producto => producto.id === id) ?? null)
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: producto => {
        this.producto.set(producto);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      }
    });
  }

  agregarAlCarrito(producto: Producto): void {
    if (!this.carritoService.agregarProducto(producto)) {
      alert(`No hay más stock disponible de ${producto.nombre}.`);
      return;
    }

    alert(`${producto.nombre} agregado al carrito`);
  }
}
