import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Pedidos } from './pedidos';
import { URL, errorHttp, providersDePrueba } from '../../../../testing/http-de-prueba.helper';
import { botonesPorTexto, escribir, existeBoton, textoVisible } from '../../../../testing/dom.helper';
import { crearPedidoDto } from '../../../../testing/datos-de-prueba.helper';

describe('Pedidos (admin)', () => {
  let fixture: ComponentFixture<Pedidos>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Pedidos], providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(Pedidos);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;
  const filas = () => Array.from(dom().querySelectorAll('tbody tr')).map(tr => tr.textContent ?? '');
  /** Valor de una tarjeta de estadística por su título ("Pedidos", "Pendientes"...). */
  const estadistica = (titulo: string) => {
    const tarjeta = Array.from(dom().querySelectorAll('p')).find(p => p.textContent?.trim() === titulo);
    return tarjeta?.nextElementSibling?.textContent?.trim();
  };

  const PEDIDOS = () => [
    crearPedidoDto({ id: 1, estado: 'PENDIENTE', total: 10000, usuarioNombre: 'Juana Pérez', usuarioEmail: 'juana@gmail.com' }),
    crearPedidoDto({ id: 2, estado: 'PAGADO', total: 25000, usuarioNombre: 'Pedro Gómez', usuarioEmail: 'pedro@hotmail.com' }),
    crearPedidoDto({ id: 3, estado: 'PAGADO', total: 5000, usuarioNombre: 'Ana López', usuarioEmail: 'ana@gmail.com' }),
  ];

  async function responderPedidos(pedidos = PEDIDOS()): Promise<void> {
    http.expectOne(URL.adminPedidos).flush(pedidos);
    await fixture.whenStable();
  }

  it('mientras carga → "Cargando pedidos..."', async () => {
    expect(textoVisible(dom())).toContain('Cargando pedidos...');

    await responderPedidos([]);
  });

  it('con pedidos → muestra una fila por pedido con cliente, total y estado', async () => {
    await responderPedidos();

    expect(filas()).toHaveLength(3);
    expect(filas()[0]).toContain('#1');
    expect(filas()[0]).toContain('Juana Pérez');
    expect(filas()[0]).toContain('juana@gmail.com');
    expect(filas()[0]).toContain('$10000');
    expect(filas()[0]).toContain('PENDIENTE');
  });

  it('calcula las estadísticas: total, pendientes, pagados e ingresos (solo pagados)', async () => {
    await responderPedidos();

    expect(estadistica('Pedidos')).toBe('3');
    expect(estadistica('Pendientes')).toBe('1');
    expect(estadistica('Pagados')).toBe('2');
    expect(estadistica('Ingresos')).toBe('$30000');
  });

  it('total que llega como texto → igual suma bien los ingresos', async () => {
    await responderPedidos([
      crearPedidoDto({ id: 1, estado: 'PAGADO', total: '1500.50' as unknown as number }),
      crearPedidoDto({ id: 2, estado: 'PAGADO', total: 500 }),
    ]);

    expect(estadistica('Ingresos')).toBe('$2000.5');
  });

  it('sin pedidos → "No hay pedidos." y estadísticas en 0', async () => {
    await responderPedidos([]);

    expect(textoVisible(dom())).toContain('No hay pedidos.');
    expect(dom().querySelector('table')).toBeNull();
    expect(estadistica('Ingresos')).toBe('$0');
  });

  it('solo los PENDIENTE tienen el botón "Marcar pagado"', async () => {
    await responderPedidos();

    expect(botonesPorTexto(dom(), 'Marcar pagado')).toHaveLength(1);
    expect(filas()[0]).toContain('Marcar pagado');
    expect(filas()[1]).not.toContain('Marcar pagado');
  });

  describe('búsqueda por cliente', () => {
    beforeEach(() => responderPedidos());

    it.each([
      { texto: 'juana', ids: ['#1'] }, // por nombre
      { texto: 'HOTMAIL', ids: ['#2'] }, // por email, sin importar mayúsculas
      { texto: 'gmail', ids: ['#1', '#3'] },
      { texto: '   ', ids: ['#1', '#2', '#3'] }, // solo espacios = sin filtro
    ])('buscar "$texto" → $ids', async ({ texto, ids }) => {
      escribir(dom(), 'input[placeholder="Buscar por cliente"]', texto);
      await fixture.whenStable();

      expect(filas().map(f => f.match(/#\d+/)?.[0])).toEqual(ids);
    });

    it('sin coincidencias → "No hay pedidos."', async () => {
      escribir(dom(), 'input[placeholder="Buscar por cliente"]', 'nadie');
      await fixture.whenStable();

      expect(textoVisible(dom())).toContain('No hay pedidos.');
    });
  });

  it('pedido sin nombre ni email → la búsqueda no rompe', async () => {
    await responderPedidos([crearPedidoDto({ id: 8, usuarioNombre: null as never, usuarioEmail: null as never })]);

    escribir(dom(), 'input[placeholder="Buscar por cliente"]', 'x');
    await fixture.whenStable();

    expect(filas()).toHaveLength(0);
  });

  describe('marcar pagado', () => {
    it('clic → PATCH al pedido y recarga la lista', async () => {
      await responderPedidos();

      botonesPorTexto(dom(), 'Marcar pagado')[0].click();
      const patch = http.expectOne(URL.marcarPagado(1));
      expect(patch.request.method).toBe('PATCH');
      patch.flush(crearPedidoDto({ id: 1, estado: 'PAGADO' }));

      // Recarga: ahora el pedido 1 viene PAGADO.
      await responderPedidos(PEDIDOS().map(p => ({ ...p, estado: 'PAGADO' })));

      expect(existeBoton(dom(), 'Marcar pagado')).toBe(false);
      expect(estadistica('Pagados')).toBe('3');
      expect(estadistica('Ingresos')).toBe('$40000');
    });

    it('backend 500 al marcar → no recarga y deja la lista como estaba', async () => {
      await responderPedidos();

      botonesPorTexto(dom(), 'Marcar pagado')[0].click();
      http.expectOne(URL.marcarPagado(1)).flush(null, errorHttp(500));
      await fixture.whenStable();

      http.expectNone(URL.adminPedidos);
      expect(existeBoton(dom(), 'Marcar pagado')).toBe(true);
      expect(console.error).toHaveBeenCalled();
    });
  });

  it('backend 500 al cargar → deja de cargar y muestra "No hay pedidos."', async () => {
    http.expectOne(URL.adminPedidos).flush(null, errorHttp(500));
    await fixture.whenStable();

    expect(textoVisible(dom())).not.toContain('Cargando pedidos');
    expect(textoVisible(dom())).toContain('No hay pedidos.');
  });
});
