import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PedidoService } from '../../../core/services/pedido.service';
import { PedidoResponseDTO } from '../../../core/models/pedido.model';

@Component({
  selector: 'app-pedidos',
  imports: [CommonModule, FormsModule],
  templateUrl: './pedidos.html',
  styleUrl: './pedidos.css'
})
export class Pedidos implements OnInit {
  private pedidoService = inject(PedidoService);

  // Estado como signals: cada write dispara el re-render en zonaless.
  pedidos = signal<PedidoResponseDTO[]>([]);
  cargando = signal(true);
  busqueda = signal('');

  ngOnInit(): void {
    this.cargarPedidos();
  }

  cargarPedidos(): void {
    this.pedidoService.obtenerPedidos().subscribe({
      next: (data) => {
        this.pedidos.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        console.error(err);
      }
    });
  }

  // Pedidos filtrados por nombre o email del cliente.
  pedidosFiltrados = computed(() => {
    const texto = this.busqueda().toLowerCase().trim();
    if (texto === '') {
      return this.pedidos();
    }
    return this.pedidos().filter(p =>
      p.usuarioNombre?.toLowerCase().includes(texto) ||
      p.usuarioEmail?.toLowerCase().includes(texto)
    );
  });

  // Estadísticas calculadas desde los pedidos.
  totalPedidos = computed(() => this.pedidos().length);

  pendientes = computed(() => this.pedidos().filter(p => p.estado === 'PENDIENTE').length);

  pagados = computed(() => this.pedidos().filter(p => p.estado === 'PAGADO').length);

  ingresos = computed(() => this.pedidos()
    .filter(p => p.estado === 'PAGADO')
    .reduce((suma, p) => suma + Number(p.total), 0));

  marcarPagado(id: number): void {
    this.pedidoService.marcarComoPagado(id).subscribe({
      next: () => {
        this.cargarPedidos();
      },
      error: (err) => {
        console.error(err);
      }
    });
  }
}
