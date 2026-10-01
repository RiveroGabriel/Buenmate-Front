import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { DatosTransferenciaService } from '../../../core/services/datosTransferencia.service';
import { PedidoResponseDTO } from '../../../core/models/pedido.model';
import { DatosTransferencia } from '../../../core/models/datosTransferencia';

@Component({
  selector: 'app-pedido-creado',
  imports: [CommonModule, RouterLink],
  templateUrl: './pedido-creado.html',
  styleUrl: './pedido-creado.css'
})
export class PedidoCreado implements OnInit {
  private router = inject(Router);
  private datosService = inject(DatosTransferenciaService);

  // Estado como signals: cada write dispara el re-render en zonaless.
  pedido = signal<PedidoResponseDTO | null>(null);
  datos = signal<DatosTransferencia | null>(null);

  ngOnInit(): void {
    // Leemos el pedido que nos pasó el checkout por el state de navegación.
    const state = history.state as { pedido?: PedidoResponseDTO };

    if (state?.pedido) {
      this.pedido.set(state.pedido);
    } else {
      this.router.navigate(['/']);
      return;
    }

    this.datosService.obtenerDatos().subscribe({
      next: (data) => {
        this.datos.set(data);
      },
      error: (err) => {
        console.error(err);
      }
    });
  }

  copiarCBU(): void {
    const cbu = this.datos()?.cbu;
    if (cbu) {
      navigator.clipboard.writeText(cbu);
      alert('CBU copiado');
    }
  }
}
