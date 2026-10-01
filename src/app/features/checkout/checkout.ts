import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CarritoService } from '../../../app/core/services/carrito.service';
import { PedidoService } from '../../core/services/pedido.service';
import { PedidoRequest } from '../../../app/core/models/pedido.model';

@Component({
  selector: 'app-checkout',
  imports: [CommonModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class Checkout {
  protected carritoService = inject(CarritoService);
  private pedidoService = inject(PedidoService);
  private router = inject(Router);

  // Señales del servicio: la UI reacciona sola a los cambios del carrito.
  items = this.carritoService.carrito;
  total = this.carritoService.total;

  vaciarCarrito(): void {
    this.carritoService.vaciarCarrito();
  }

  crearPedido(): void {
    const pedido: PedidoRequest = {
      items: this.items().map(item => ({
        productoId: item.productoId,
        cantidad: item.cantidad
      }))
    };

    this.pedidoService.crearPedido(pedido).subscribe({
      next: (respuesta) => {
        this.carritoService.vaciarCarrito();
        // Redirigimos pasando el pedido creado a la pantalla de confirmación.
        this.router.navigate(['/pedido-creado'], { state: { pedido: respuesta } });
      },
      error: (err) => {
        alert('Error al crear el pedido');
        console.error(err);
      }
    });
  }
}
