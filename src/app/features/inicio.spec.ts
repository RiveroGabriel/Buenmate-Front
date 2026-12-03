import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Inicio } from './inicio';
import { URL, errorHttp, providersDePrueba, sinConexion } from '../../testing/http-de-prueba.helper';
import { alertas, linkPorTexto, textoVisible } from '../../testing/dom.helper';
import { crearCatalogo, crearProducto, crearProductoSinCategoria } from '../../testing/datos-de-prueba.helper';

describe('Inicio', () => {
  let fixture: ComponentFixture<Inicio>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Inicio], providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(Inicio);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;
  const tarjetas = () => Array.from(dom().querySelectorAll('#destacados article'));

  /** Responde el GET de productos activos que hace ngOnInit. */
  async function responderProductos(productos = crearCatalogo()): Promise<void> {
    http.expectOne(URL.productosActivos).flush(productos);
    await fixture.whenStable();
  }

  it('mientras carga → muestra "Cargando productos..."', () => {
    expect(textoVisible(dom())).toContain('Cargando productos destacados...');

    http.expectOne(URL.productosActivos).flush([]);
  });

  it('con productos → muestra solo los 3 primeros como destacados', async () => {
    await responderProductos(crearCatalogo()); // 4 productos

    expect(tarjetas()).toHaveLength(3);
    expect(textoVisible(dom())).toContain('Mate Imperial');
    expect(textoVisible(dom())).not.toContain('Bombilla Resorte');
  });

  it('cada tarjeta → link al detalle del producto con su categoría y precio', async () => {
    await responderProductos([crearProducto({ id: 7, nombre: 'Termo', precio: 45000 })]);

    const link = linkPorTexto(dom(), 'Ver Termo')!;
    expect(link.getAttribute('href')).toBe('/productos/7');
    expect(link.textContent).toContain('Mates');
    expect(link.textContent).toContain('$45000');
  });

  it('primer producto con imagen → se muestra en el hero', async () => {
    await responderProductos([crearProducto({ nombre: 'Mate Hero', imagenUrl: 'hero.jpg' })]);

    expect(textoVisible(dom())).toContain('Producto destacado');
    expect(dom().querySelector('img[alt="Mate Hero"]')?.getAttribute('src')).toBe('hero.jpg');
  });

  it('primer producto sin imagen → el hero pide agregar una imagen', async () => {
    await responderProductos([crearProducto({ imagenUrl: undefined })]);

    expect(textoVisible(dom())).toContain('Agregá una imagen a este producto para destacarla en Inicio.');
    expect(textoVisible(dom())).toContain('Sin imagen');
  });

  it('producto sin categoría (regresión) → la tarjeta dice "Sin categoría" y no rompe', async () => {
    await responderProductos([crearProductoSinCategoria({ nombre: 'Yerbera' })]);

    expect(tarjetas()).toHaveLength(1);
    expect(linkPorTexto(dom(), 'Ver Yerbera')?.textContent).toContain('Sin categoría');
  });

  it('lista vacía → mensajes de que no hay productos', async () => {
    await responderProductos([]);

    expect(tarjetas()).toHaveLength(0);
    expect(textoVisible(dom())).toContain('Todavía no hay productos destacados.');
    expect(textoVisible(dom())).toContain('Agregá productos activos para mostrar la colección en Inicio.');
  });

  it.each([
    { caso: 'backend 500', responder: (h: HttpTestingController) => h.expectOne(URL.productosActivos).flush(null, errorHttp(500)) },
    { caso: 'sin conexión', responder: (h: HttpTestingController) => h.expectOne(URL.productosActivos).error(sinConexion()) },
  ])('$caso → muestra el error y deja de cargar', async ({ responder }) => {
    responder(http);
    await fixture.whenStable();

    expect(alertas(dom())).toEqual(['No pudimos cargar los productos destacados.']);
    expect(textoVisible(dom())).not.toContain('Cargando');
    expect(tarjetas()).toHaveLength(0);
  });
});
