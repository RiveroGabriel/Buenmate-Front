import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PedidoResponseDTO } from '../../core/models/pedido.model';
import { PedidoService } from '../../core/services/pedido.service';

@Component({
  selector: 'app-mis-compras',
  imports: [CommonModule, RouterLink],
  templateUrl: './mis-compras.html'
})
export class MisCompras implements OnInit {
  private readonly pedidoService = inject(PedidoService);

  pedidos = signal<PedidoResponseDTO[]>([]);
  cargando = signal(true);
  error = signal('');

  ngOnInit(): void {
    // El backend identifica al usuario mediante el JWT de la petición.
    this.pedidoService.obtenerMisPedidos().subscribe({
      next: (pedidos) => {
        this.pedidos.set(pedidos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('No pudimos cargar tus compras.');
        this.cargando.set(false);
      }
    });
  }
}
