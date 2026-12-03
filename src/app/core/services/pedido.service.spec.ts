import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { PedidoService } from './pedido.service';
import { PedidoRequest } from '../models/pedido.model';
import { URL, errorHttp, providersDePrueba } from '../../../testing/http-de-prueba.helper';
import { crearPedidoDto } from '../../../testing/datos-de-prueba.helper';

describe('PedidoService', () => {
  let servicio: PedidoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: providersDePrueba() });
    servicio = TestBed.inject(PedidoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('crearPedido → POST /pedidos con los items y devuelve el pedido creado', () => {
    const pedido: PedidoRequest = { items: [{ productoId: 1, cantidad: 2 }, { productoId: 3, cantidad: 1 }] };
    const creado = crearPedidoDto();
    let respuesta: unknown;

    servicio.crearPedido(pedido).subscribe(r => (respuesta = r));
    const req = http.expectOne(URL.pedidos);
    req.flush(creado);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(pedido);
    expect(respuesta).toEqual(creado);
  });

  describe('obtenerPedidos', () => {
    it('sin estado → GET /admin/pedidos sin filtro', () => {
      const pedidos = [crearPedidoDto({ id: 1 }), crearPedidoDto({ id: 2 })];
      let respuesta: unknown;

      servicio.obtenerPedidos().subscribe(r => (respuesta = r));
      const req = http.expectOne(URL.adminPedidos);
      req.flush(pedidos);

      expect(req.request.method).toBe('GET');
      expect(respuesta).toEqual(pedidos);
    });

    it.each(['PENDIENTE', 'PAGADO'])('estado %s → GET con ?estado=%s', estado => {
      servicio.obtenerPedidos(estado).subscribe();

      http.expectOne(`${URL.adminPedidos}?estado=${estado}`).flush([]);
    });

    it('estado vacío ("") → se trata como sin filtro', () => {
      servicio.obtenerPedidos('').subscribe();

      http.expectOne(URL.adminPedidos).flush([]);
    });
  });

  it('marcarComoPagado → PATCH al estado PAGADO con body vacío', () => {
    servicio.marcarComoPagado(10).subscribe();
    const req = http.expectOne(URL.marcarPagado(10));
    req.flush(crearPedidoDto({ id: 10, estado: 'PAGADO' }));

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({});
  });

  it('backend 500 al crear → el observable falla', () => {
    const error = vi.fn();

    servicio.crearPedido({ items: [] }).subscribe({ error });
    http.expectOne(URL.pedidos).flush(null, errorHttp(500));

    expect(error).toHaveBeenCalledOnce();
  });
});
