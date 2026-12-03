import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PedidoService } from '../../core/services/pedido.service';
import { MisCompras } from './mis-compras';

describe('MisCompras', () => {
  let fixture: ComponentFixture<MisCompras>;

  it('muestra el pedido y sus artículos del usuario', async () => {
    await crearComponente([{
      id: 12,
      fecha: '2026-11-12T12:00:00',
      estado: 'PENDIENTE',
      total: 250,
      usuarioNombre: 'Ana',
      usuarioEmail: 'ana@example.com',
      items: [{ productoId: 4, productoNombre: 'Mate', cantidad: 2, precioUnitario: 125, subtotal: 250 }]
    }]);

    expect(fixture.nativeElement.textContent).toContain('Mis compras');
    expect(fixture.nativeElement.textContent).toContain('PENDIENTE');
    expect(fixture.nativeElement.textContent).toContain('Mate');
  });

  it('muestra un estado vacío cuando el usuario no tiene pedidos', async () => {
    await crearComponente([]);

    expect(fixture.nativeElement.textContent).toContain('Todavía no hiciste compras');
    expect(fixture.nativeElement.querySelector('a[href="/tienda"]')).not.toBeNull();
  });

  async function crearComponente(pedidos: unknown[]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [MisCompras],
      providers: [
        provideRouter([]),
        { provide: PedidoService, useValue: { obtenerMisPedidos: () => of(pedidos) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MisCompras);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
});
