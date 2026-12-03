import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, ParamMap, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { ProductoDetalle } from './producto-detalle';
import { CarritoService } from '../../core/services/carrito.service';
import { URL, errorHttp, providersDePrueba, sinConexion } from '../../../testing/http-de-prueba.helper';
import { alertas, botonPorTexto, linkPorTexto, textoVisible } from '../../../testing/dom.helper';
import { crearCatalogo, crearProducto, crearProductoSinCategoria } from '../../../testing/datos-de-prueba.helper';
import { cerrarSesionDePrueba } from '../../../testing/sesion-de-prueba.helper';

describe('ProductoDetalle', () => {
  let fixture: ComponentFixture<ProductoDetalle>;
  let http: HttpTestingController;
  let parametros: BehaviorSubject<ParamMap>;

  /** Abre la pantalla como si la URL fuera /productos/:id. */
  async function abrir(id: string): Promise<void> {
    parametros = new BehaviorSubject(convertToParamMap({ id }));
    TestBed.configureTestingModule({
      imports: [ProductoDetalle],
      providers: [...providersDePrueba(), { provide: ActivatedRoute, useValue: { paramMap: parametros } }],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductoDetalle);
    await fixture.whenStable();
  }

  async function responderProductos(productos = crearCatalogo()): Promise<void> {
    http.expectOne(URL.productosActivos).flush(productos);
    await fixture.whenStable();
  }

  afterEach(() => {
    http.verify();
    cerrarSesionDePrueba();
  });

  const dom = () => fixture.nativeElement as HTMLElement;

  it('mientras carga → muestra "Cargando producto..."', async () => {
    await abrir('1');

    expect(textoVisible(dom())).toContain('Cargando producto...');
    http.expectOne(URL.productosActivos).flush([]);
  });

  it('id existente → muestra nombre, categoría, precio, descripción y stock', async () => {
    await abrir('3');
    await responderProductos();

    const texto = textoVisible(dom());
    expect(dom().querySelector('h1')?.textContent).toBe('Bombilla Pico de Loro');
    expect(texto).toContain('Bombillas');
    expect(texto).toContain('$8000');
    expect(texto).toContain('Mate de calabaza con virola de alpaca');
    expect(texto).toContain('Stock disponible: 30');
    expect(texto).not.toContain('Cargando');
  });

  it.each([
    { caso: 'con imagen', imagenUrl: 'mate.jpg', tieneImg: true },
    { caso: 'sin imagen', imagenUrl: undefined, tieneImg: false },
  ])('producto $caso → imagen visible: $tieneImg', async ({ imagenUrl, tieneImg }) => {
    await abrir('1');
    await responderProductos([crearProducto({ id: 1, imagenUrl })]);

    expect(dom().querySelector('img') !== null).toBe(tieneImg);
    expect(textoVisible(dom()).includes('Sin imagen')).toBe(!tieneImg);
  });

  it.each(['99', 'abc', ''])('id "%s" que no está entre los activos → "No encontramos ese producto"', async id => {
    await abrir(id);
    await responderProductos();

    expect(textoVisible(dom())).toContain('No encontramos ese producto');
  });

  it('clic en "Agregar al carrito" → agrega el producto al carrito', async () => {
    await abrir('2');
    await responderProductos();

    botonPorTexto(dom(), 'Agregar al carrito').click();
    await fixture.whenStable();

    expect(TestBed.inject(CarritoService).carrito()).toEqual([
      expect.objectContaining({ productoId: 2, nombre: 'Mate Camionero', cantidad: 1 }),
    ]);
  });

  it('cambia el id en la URL → vuelve a cargar y muestra el nuevo producto', async () => {
    await abrir('1');
    await responderProductos();

    parametros.next(convertToParamMap({ id: '4' }));
    await fixture.whenStable();
    expect(textoVisible(dom())).toContain('Cargando producto...');
    await responderProductos();

    expect(dom().querySelector('h1')?.textContent).toBe('Bombilla Resorte');
  });

  it('producto sin categoría (regresión) → muestra "Sin categoría" y el resto del detalle', async () => {
    await abrir('5');
    await responderProductos([crearProductoSinCategoria({ id: 5, nombre: 'Yerbera' })]);

    expect(dom().querySelector('h1')?.textContent).toBe('Yerbera');
    expect(textoVisible(dom())).toContain('Sin categoría');
  });

  it('tiene un link para volver a los productos', async () => {
    await abrir('1');
    await responderProductos();

    expect(linkPorTexto(dom(), 'Volver a productos')?.getAttribute('href')).toBe('/');
  });

  it.each([
    { caso: 'backend 500', responder: (h: HttpTestingController) => h.expectOne(URL.productosActivos).flush(null, errorHttp(500)) },
    { caso: 'sin conexión', responder: (h: HttpTestingController) => h.expectOne(URL.productosActivos).error(sinConexion()) },
  ])('$caso → muestra el error y no el producto', async ({ responder }) => {
    await abrir('1');

    responder(http);
    await fixture.whenStable();

    expect(alertas(dom())).toEqual(['No pudimos cargar este producto. Probá de nuevo más tarde.']);
    expect(textoVisible(dom())).not.toContain('Cargando');
    expect(textoVisible(dom())).not.toContain('No encontramos ese producto');
  });
});
