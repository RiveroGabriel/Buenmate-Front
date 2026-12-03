import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { MockInstance } from 'vitest';
import { Checkout } from './checkout';
import { URL, errorHttp, providersDePrueba, sinConexion } from '../../../testing/http-de-prueba.helper';
import { botonPorTexto, linkPorTexto, textoVisible } from '../../../testing/dom.helper';
import { crearItemCarrito, crearPedidoDto, guardarCarritoDePrueba } from '../../../testing/datos-de-prueba.helper';
import { CLAVE_CARRITO, cerrarSesionDePrueba } from '../../../testing/sesion-de-prueba.helper';

describe('Checkout', () => {
  let fixture: ComponentFixture<Checkout>;
  let http: HttpTestingController;
  let navigate: MockInstance<Router['navigate']>;

  /** Se crea después de dejar el carrito en el storage. */
  async function abrirCheckout(): Promise<void> {
    TestBed.configureTestingModule({ imports: [Checkout], providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(Checkout);
    await fixture.whenStable();
  }

  afterEach(() => {
    http.verify();
    cerrarSesionDePrueba();
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;

  async function clic(texto: string): Promise<void> {
    botonPorTexto(dom(), texto).click();
    await fixture.whenStable();
  }

  const DOS_ITEMS = () => [
    crearItemCarrito({ productoId: 1, nombre: 'Mate Imperial', precio: 25000, cantidad: 2 }),
    crearItemCarrito({ productoId: 3, nombre: 'Bombilla', precio: 8000, cantidad: 1, imagenUrl: undefined }),
  ];

  it('carrito vacío → "Tu carrito está vacío" con link para ver productos', async () => {
    await abrirCheckout();

    expect(textoVisible(dom())).toContain('Tu carrito está vacío');
    expect(linkPorTexto(dom(), 'Ver productos')?.getAttribute('href')).toBe('/');
    expect(dom().querySelectorAll('article')).toHaveLength(0);
  });

  it('con items → muestra cada item con su subtotal y el total del pedido', async () => {
    guardarCarritoDePrueba(DOS_ITEMS());
    await abrirCheckout();

    const articulos = Array.from(dom().querySelectorAll('article')).map(a => a.textContent);
    expect(articulos).toHaveLength(2);
    expect(articulos[0]).toContain('Mate Imperial');
    expect(articulos[0]).toContain('$25000 por unidad');
    expect(articulos[0]).toContain('Cantidad: 2');
    expect(articulos[0]).toContain('$50000');
    expect(textoVisible(dom())).toContain('2 productos');
    expect(textoVisible(dom())).toContain('Total$58000');
  });

  it('item con imagen → muestra la foto; sin imagen → no hay <img>', async () => {
    guardarCarritoDePrueba(DOS_ITEMS());
    await abrirCheckout();

    const [conImagen, sinImagen] = Array.from(dom().querySelectorAll('article'));
    expect(conImagen.querySelector('img')?.getAttribute('alt')).toBe('Mate Imperial');
    expect(sinImagen.querySelector('img')).toBeNull();
  });

  it('quitar una unidad → actualiza cantidad y total sin vaciar los demás productos', async () => {
    guardarCarritoDePrueba(DOS_ITEMS());
    await abrirCheckout();

    dom().querySelector<HTMLButtonElement>('[aria-label="Quitar una unidad de Mate Imperial"]')!.click();
    await fixture.whenStable();

    expect(textoVisible(dom())).toContain('Cantidad: 1');
    expect(textoVisible(dom())).toContain('Total$33000');
    expect(dom().querySelectorAll('article')).toHaveLength(2);
  });

  it('quitar un producto → conserva los demás items del carrito', async () => {
    guardarCarritoDePrueba(DOS_ITEMS());
    await abrirCheckout();

    dom().querySelector<HTMLButtonElement>('[aria-label="Quitar Bombilla del carrito"]')!.click();
    await fixture.whenStable();

    expect(dom().querySelectorAll('article')).toHaveLength(1);
    expect(textoVisible(dom())).toContain('Total$50000');
  });

  it('un solo item → dice "1 producto" en singular', async () => {
    guardarCarritoDePrueba([crearItemCarrito()]);
    await abrirCheckout();

    expect(textoVisible(dom())).toContain('1 producto');
    expect(textoVisible(dom())).not.toContain('1 productos');
  });

  it('clic en "Vaciar carrito" → queda vacío y se borra del storage', async () => {
    guardarCarritoDePrueba(DOS_ITEMS());
    await abrirCheckout();

    await clic('Vaciar carrito');

    expect(textoVisible(dom())).toContain('Tu carrito está vacío');
    expect(localStorage.getItem(CLAVE_CARRITO)).toBeNull();
  });

  describe('Finalizar compra', () => {
    beforeEach(async () => {
      guardarCarritoDePrueba(DOS_ITEMS());
      await abrirCheckout();
    });

    it('→ POST /pedidos solo con productoId y cantidad', async () => {
      await clic('Finalizar compra');
      const req = http.expectOne(URL.pedidos);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        items: [
          { productoId: 1, cantidad: 2 },
          { productoId: 3, cantidad: 1 },
        ],
      });
      req.flush(crearPedidoDto());
    });

    it('pedido creado → vacía el carrito y navega a /pedido-creado con el pedido', async () => {
      const pedido = crearPedidoDto({ id: 77 });

      await clic('Finalizar compra');
      http.expectOne(URL.pedidos).flush(pedido);
      await fixture.whenStable();

      expect(navigate).toHaveBeenCalledWith(['/pedido-creado'], { state: { pedido } });
      expect(localStorage.getItem(CLAVE_CARRITO)).toBeNull();
      expect(textoVisible(dom())).toContain('Tu carrito está vacío');
    });

    it.each([
      { caso: 'backend 400', responder: (h: HttpTestingController) => h.expectOne(URL.pedidos).flush(null, errorHttp(400)) },
      { caso: 'backend 500', responder: (h: HttpTestingController) => h.expectOne(URL.pedidos).flush(null, errorHttp(500)) },
      { caso: 'sin conexión', responder: (h: HttpTestingController) => h.expectOne(URL.pedidos).error(sinConexion()) },
    ])('$caso → muestra el error en pantalla, no navega y conserva el carrito', async ({ responder }) => {
      await clic('Finalizar compra');
      responder(http);
      await fixture.whenStable();

      expect(dom().querySelector('[role="alert"]')?.textContent).toContain('No se pudo crear el pedido');
      expect(navigate).not.toHaveBeenCalled();
      expect(dom().querySelectorAll('article')).toHaveLength(2);
    });
  });
});
