import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { MockInstance } from 'vitest';
import { Catalogo } from './catalogo';
import { CarritoService } from '../../core/services/carrito.service';
import { URL, errorHttp, providersDePrueba } from '../../../testing/http-de-prueba.helper';
import { alertas, botonPorTexto, escribir, linkPorTexto, textoVisible } from '../../../testing/dom.helper';
import { crearCatalogo, crearProducto, crearProductoSinCategoria } from '../../../testing/datos-de-prueba.helper';
import { cerrarSesionDePrueba } from '../../../testing/sesion-de-prueba.helper';

describe('Catalogo', () => {
  let fixture: ComponentFixture<Catalogo>;
  let http: HttpTestingController;
  let alerta: MockInstance<typeof window.alert>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Catalogo], providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    alerta = vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(Catalogo);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    cerrarSesionDePrueba();
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;
  const nombres = () => Array.from(dom().querySelectorAll('article h2')).map(h => h.textContent?.trim());
  const contador = () => dom().querySelector('section[aria-label="Listado de productos"] span')?.textContent?.trim();

  async function responderProductos(productos = crearCatalogo()): Promise<void> {
    http.expectOne(URL.productosActivos).flush(productos);
    await fixture.whenStable();
  }

  async function clic(texto: string): Promise<void> {
    botonPorTexto(dom(), texto).click();
    await fixture.whenStable();
  }

  async function buscar(texto: string): Promise<void> {
    escribir(dom(), 'input[placeholder="Buscar productos"]', texto);
    await fixture.whenStable();
  }

  it('mientras carga → muestra "Cargando productos..."', () => {
    expect(textoVisible(dom())).toContain('Cargando productos...');

    http.expectOne(URL.productosActivos).flush([]);
  });

  it('con productos → lista todos con su contador', async () => {
    await responderProductos();

    expect(nombres()).toEqual(['Mate Imperial', 'Mate Camionero', 'Bombilla Pico de Loro', 'Bombilla Resorte']);
    expect(contador()).toBe('4 productos');
    expect(textoVisible(dom())).not.toContain('Cargando');
  });

  it('cada producto → link a su detalle; sin imagen muestra "Sin imagen"', async () => {
    await responderProductos();

    expect(linkPorTexto(dom(), 'Ver Mate Camionero')?.getAttribute('href')).toBe('/productos/2');
    expect(linkPorTexto(dom(), 'Ver Mate Camionero')?.textContent).toContain('Sin imagen');
    expect(dom().querySelector('img[alt="Mate Imperial"]')).not.toBeNull();
  });

  it('arma los botones de categoría sin repetir, a partir de los productos', async () => {
    await responderProductos(); // 2 mates y 2 bombillas

    // Cada categoría aparece una vez en la barra mobile y otra en el aside (más "Todas").
    const botones = Array.from(dom().querySelectorAll('button')).map(b => b.textContent?.trim());
    expect(botones.filter(t => t === 'Mates')).toHaveLength(2);
    expect(botones.filter(t => t === 'Bombillas')).toHaveLength(2);
    expect(botones.filter(t => t === 'Todas')).toHaveLength(2);
  });

  it('producto sin categoría (regresión) → se lista con "Sin categoría", no rompe y no genera botón de categoría', async () => {
    await responderProductos([
      crearProducto({ id: 1, nombre: 'Mate Imperial' }),
      crearProductoSinCategoria({ id: 2, nombre: 'Yerbera' }),
    ]);

    expect(nombres()).toEqual(['Mate Imperial', 'Yerbera']);
    expect(linkPorTexto(dom(), 'Ver Yerbera')?.textContent).toContain('Sin categoría');
    expect(fixture.componentInstance.categorias().map(c => c.nombre)).toEqual(['Mates']);
  });

  it('producto sin categoría y filtro por categoría → queda afuera del filtro', async () => {
    await responderProductos([crearProducto({ id: 1 }), crearProductoSinCategoria({ id: 2, nombre: 'Yerbera' })]);

    await clic('Mates');

    expect(nombres()).toEqual(['Mate Imperial']);
  });

  describe('filtros', () => {
    beforeEach(() => responderProductos());

    it('elegir categoría "Bombillas" → solo muestra bombillas', async () => {
      await clic('Bombillas');

      expect(nombres()).toEqual(['Bombilla Pico de Loro', 'Bombilla Resorte']);
      expect(contador()).toBe('2 productos');
    });

    it('elegir una categoría y luego "Todas" → vuelve a mostrar todo', async () => {
      await clic('Bombillas');
      await clic('Todas');

      expect(nombres()).toHaveLength(4);
    });

    it.each([
      { texto: 'mate', esperado: ['Mate Imperial', 'Mate Camionero'] },
      { texto: '  IMPERIAL  ', esperado: ['Mate Imperial'] }, // ignora mayúsculas y espacios
      { texto: 'resorte', esperado: ['Bombilla Resorte'] },
      { texto: '', esperado: ['Mate Imperial', 'Mate Camionero', 'Bombilla Pico de Loro', 'Bombilla Resorte'] },
    ])('buscar "$texto" → $esperado', async ({ texto, esperado }) => {
      await buscar(texto);

      expect(nombres()).toEqual(esperado);
    });

    it('búsqueda + categoría → combina ambos filtros', async () => {
      await clic('Mates');
      await buscar('camionero');

      expect(nombres()).toEqual(['Mate Camionero']);
    });

    it('búsqueda sin resultados → "No encontramos productos"', async () => {
      await buscar('termo');

      expect(nombres()).toEqual([]);
      expect(textoVisible(dom())).toContain('No encontramos productos');
      expect(contador()).toBe('0 productos');
    });
  });

  it('clic en "Agregar" → suma el producto al carrito y avisa al usuario', async () => {
    await responderProductos([crearProducto({ id: 3, nombre: 'Yerbera' })]);

    await clic('Agregar');

    expect(TestBed.inject(CarritoService).carrito()).toEqual([
      expect.objectContaining({ productoId: 3, nombre: 'Yerbera', cantidad: 1 }),
    ]);
    expect(alerta).toHaveBeenCalledWith('Yerbera agregado al carrito');
  });

  it('backend 500 → muestra "Error al cargar los productos" y no lista nada', async () => {
    http.expectOne(URL.productosActivos).flush(null, errorHttp(500));
    await fixture.whenStable();

    expect(alertas(dom())).toEqual(['Error al cargar los productos']);
    expect(nombres()).toEqual([]);
    expect(textoVisible(dom())).not.toContain('Cargando productos');
  });
});
