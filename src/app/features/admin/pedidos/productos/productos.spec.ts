import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { MockInstance } from 'vitest';
import { AdminProductos } from './productos';
import { Producto } from '../../../../core/models/producto.model';
import { URL, errorHttp, providersDePrueba } from '../../../../../testing/http-de-prueba.helper';
import {
  alertas,
  botonPorTexto,
  botonesPorTexto,
  elegir,
  elegirArchivo,
  escribir,
  existeBoton,
  textoVisible,
} from '../../../../../testing/dom.helper';
import {
  CATEGORIA_BOMBILLAS,
  CATEGORIA_MATES,
  crearCatalogo,
  crearCategoria,
  crearProducto,
  crearProductoSinCategoria,
} from '../../../../../testing/datos-de-prueba.helper';

describe('AdminProductos', () => {
  let fixture: ComponentFixture<AdminProductos>;
  let http: HttpTestingController;
  let alerta: MockInstance<typeof window.alert>;
  let confirmar: MockInstance<typeof window.confirm>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [AdminProductos], providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    alerta = vi.spyOn(window, 'alert').mockImplementation(() => {});
    confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(AdminProductos);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;
  const dialogo = () => dom().querySelector<HTMLElement>('[role="dialog"]');
  const filas = () => Array.from(dom().querySelectorAll('tbody tr')).map(tr => tr.textContent ?? '');
  const estadistica = (titulo: string) => {
    const tarjeta = Array.from(dom().querySelectorAll('p')).find(p => p.textContent?.trim() === titulo);
    return tarjeta?.nextElementSibling?.textContent?.trim();
  };

  /** Responde las dos peticiones de ngOnInit: productos y categorías. */
  async function responderCarga(productos = crearCatalogo(), categorias = [CATEGORIA_MATES, CATEGORIA_BOMBILLAS]) {
    http.expectOne(URL.productos).flush(productos);
    http.expectOne(URL.categorias).flush(categorias);
    await fixture.whenStable();
  }

  async function clic(texto: string, raiz: HTMLElement = dom()): Promise<void> {
    botonPorTexto(raiz, texto).click();
    await fixture.whenStable();
  }

  /** Envía el formulario del modal (botón "Guardar producto"). */
  async function guardar(): Promise<void> {
    await clic('Guardar producto', dialogo()!);
  }

  describe('carga inicial', () => {
    it('mientras carga → "Cargando productos..."', async () => {
      expect(textoVisible(dom())).toContain('Cargando productos...');

      await responderCarga();
    });

    it('con productos → una fila por producto con categoría, precio y stock', async () => {
      await responderCarga();

      expect(filas()).toHaveLength(4);
      expect(filas()[0]).toContain('Mate Imperial');
      expect(filas()[0]).toContain('Mates');
      expect(filas()[0]).toContain('$ 25,000');
      expect(filas()[0]).toContain('15');
    });

    it('calcula estadísticas: cantidad, stock total, stock bajo (< 10) y valor del inventario', async () => {
      await responderCarga([
        crearProducto({ id: 1, precio: 1000, stock: 9 }), // límite: 9 → bajo
        crearProducto({ id: 2, precio: 2000, stock: 10 }), // límite: 10 → no es bajo
        crearProducto({ id: 3, precio: 500, stock: 0 }),
      ]);

      expect(estadistica('Productos')).toBe('3');
      expect(estadistica('Stock total')).toBe('19');
      expect(estadistica('Stock bajo')).toBe('2');
      expect(estadistica('Valor inventario')).toBe('$ 29,000');
    });

    it('sin productos → "No hay productos." y estadísticas en 0', async () => {
      await responderCarga([], []);

      expect(textoVisible(dom())).toContain('No hay productos.');
      expect(estadistica('Productos')).toBe('0');
      expect(estadistica('Valor inventario')).toBe('$ 0');
    });

    it('backend 500 en productos y categorías → deja de cargar sin romper', async () => {
      http.expectOne(URL.productos).flush(null, errorHttp(500));
      http.expectOne(URL.categorias).flush(null, errorHttp(500));
      await fixture.whenStable();

      expect(textoVisible(dom())).not.toContain('Cargando productos');
      expect(textoVisible(dom())).toContain('No hay productos.');
    });
  });

  describe('producto sin categoría (regresión)', () => {
    beforeEach(() => responderCarga([crearProductoSinCategoria({ id: 6, nombre: 'Yerbera' })]));

    it('la fila muestra "Sin categoría" y la búsqueda no rompe', async () => {
      expect(filas()[0]).toContain('Sin categoría');

      escribir(dom(), 'input[placeholder="Buscar productos"]', 'mates');
      await fixture.whenStable();

      expect(filas()).toHaveLength(0);
    });

    it('editarlo → abre el modal con "Seleccionar categoría" y al guardar elige la que marque el admin', async () => {
      await clic('Editar');
      const select = dialogo()!.querySelector<HTMLSelectElement>('select[name="categoriaId"]')!;
      expect(select.selectedOptions[0].textContent?.trim()).toBe('Seleccionar categoría');

      elegir(dialogo()!, 'select[name="categoriaId"]', 'Mates');
      await fixture.whenStable();
      await guardar();
      const req = http.expectOne(URL.producto(6));

      expect(req.request.body.categoria).toEqual(CATEGORIA_MATES);
      req.flush(req.request.body);
      http.expectOne(URL.productos).flush([]);
    });
  });

  describe('búsqueda', () => {
    beforeEach(() => responderCarga());

    it.each([
      { texto: 'imperial', esperado: 1 }, // por nombre
      { texto: 'BOMBILLAS', esperado: 2 }, // por categoría, sin importar mayúsculas
      { texto: 'mate', esperado: 2 },
      { texto: '  ', esperado: 4 }, // solo espacios → sin filtro
      { texto: 'termo', esperado: 0 },
    ])('buscar "$texto" → $esperado filas', async ({ texto, esperado }) => {
      escribir(dom(), 'input[placeholder="Buscar productos"]', texto);
      await fixture.whenStable();

      expect(filas()).toHaveLength(esperado);
    });
  });

  describe('nuevo producto', () => {
    beforeEach(async () => {
      await responderCarga();
      await clic('Nuevo producto');
    });

    it('clic en "Nuevo producto" → abre el modal vacío con título "Nuevo Producto"', () => {
      expect(dialogo()).not.toBeNull();
      expect(dialogo()!.querySelector('h2')?.textContent?.trim()).toBe('Nuevo Producto');
      expect(dialogo()!.querySelector<HTMLInputElement>('input[name="nombre"]')!.value).toBe('');
      expect(textoVisible(dialogo()!)).toContain('JPG, PNG o WEBP · máximo 5 MB');
    });

    it('completar y guardar → POST con el producto y la categoría elegida completa, recarga y cierra', async () => {
      escribir(dialogo()!, 'input[name="nombre"]', 'Termo Stanley');
      escribir(dialogo()!, 'textarea[name="descripcion"]', 'Termo de 1 litro');
      escribir(dialogo()!, 'input[name="precio"]', '90000');
      escribir(dialogo()!, 'input[name="stock"]', '4');
      elegir(dialogo()!, 'select[name="categoriaId"]', 'Bombillas');
      await fixture.whenStable();

      await guardar();
      const req = http.expectOne(r => r.method === 'POST' && r.url === URL.productos);

      expect(req.request.body).toEqual({
        id: 0,
        nombre: 'Termo Stanley',
        descripcion: 'Termo de 1 litro',
        precio: 90000,
        stock: 4,
        imagenUrl: '',
        categoria: CATEGORIA_BOMBILLAS,
      });
      req.flush({ ...req.request.body, id: 50 });
      await fixture.whenStable();

      http.expectOne(URL.productos).flush([...crearCatalogo(), crearProducto({ id: 50, nombre: 'Termo Stanley' })]);
      await fixture.whenStable();

      expect(dialogo()).toBeNull();
      expect(filas()).toHaveLength(5);
    });

    it('categoría que no está en la lista → se envía la del formulario tal cual', async () => {
      fixture.componentInstance.productoForm.categoria = { id: 99, nombre: 'Fantasma' };

      await guardar();
      const req = http.expectOne(r => r.method === 'POST' && r.url === URL.productos);

      expect(req.request.body.categoria).toEqual({ id: 99, nombre: 'Fantasma' });
      req.flush({});
      http.expectOne(URL.productos).flush([]);
    });

    it('backend 500 al crear → avisa "Error al crear el producto" y el modal sigue abierto', async () => {
      escribir(dialogo()!, 'input[name="nombre"]', 'Termo');
      await fixture.whenStable();

      await guardar();
      http.expectOne(r => r.method === 'POST' && r.url === URL.productos).flush(null, errorHttp(500));
      await fixture.whenStable();

      expect(alerta).toHaveBeenCalledWith('Error al crear el producto');
      expect(dialogo()).not.toBeNull();
    });

    it.each(['Cancelar', 'Cerrar formulario'])('clic en "%s" → cierra el modal sin enviar nada', async boton => {
      escribir(dialogo()!, 'input[name="nombre"]', 'Descartado');
      await fixture.whenStable();

      // "Cancelar" existe dos veces solo si está abierto el alta de categoría; acá hay uno.
      await clic(boton, dialogo()!);

      expect(dialogo()).toBeNull();
      http.expectNone(r => r.method === 'POST');
    });
  });

  describe('editar producto', () => {
    const producto = () => crearProducto({ id: 2, nombre: 'Mate Camionero', precio: 18000, stock: 5, imagenUrl: 'camionero.jpg' });

    beforeEach(async () => {
      await responderCarga([producto()]);
      await clic('Editar');
    });

    it('clic en "Editar" → abre el modal con los datos del producto', () => {
      expect(dialogo()!.querySelector('h2')?.textContent?.trim()).toBe('Editar Producto');
      expect(dialogo()!.querySelector<HTMLInputElement>('input[name="nombre"]')!.value).toBe('Mate Camionero');
      expect(textoVisible(dialogo()!)).toContain('El producto ya tiene una foto.');
    });

    it('editar el formulario → no modifica la fila hasta guardar (trabaja sobre una copia)', async () => {
      escribir(dialogo()!, 'input[name="nombre"]', 'Otro nombre');
      await fixture.whenStable();

      expect(filas()[0]).toContain('Mate Camionero');
    });

    it('guardar → PUT /productos/:id con los cambios, recarga y cierra', async () => {
      escribir(dialogo()!, 'input[name="precio"]', '20000');
      await fixture.whenStable();

      await guardar();
      const req = http.expectOne(URL.producto(2));

      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ ...producto(), precio: 20000 });
      req.flush(req.request.body);
      http.expectOne(URL.productos).flush([{ ...producto(), precio: 20000 }]);
      await fixture.whenStable();

      expect(dialogo()).toBeNull();
      expect(filas()[0]).toContain('$ 20,000');
    });

    it('backend 500 al actualizar → avisa "Error al actualizar el producto"', async () => {
      await guardar();
      http.expectOne(URL.producto(2)).flush(null, errorHttp(500));
      await fixture.whenStable();

      expect(alerta).toHaveBeenCalledWith('Error al actualizar el producto');
      expect(dialogo()).not.toBeNull();
    });
  });

  describe('crear categoría desde el modal', () => {
    beforeEach(async () => {
      await responderCarga();
      await clic('Nuevo producto');
      await clic('+ Nueva categoría', dialogo()!);
    });

    const escribirCategoria = async (nombre: string) => {
      escribir(dialogo()!, 'input[name="nuevaCategoriaNombre"]', nombre);
      await fixture.whenStable();
    };

    it('clic en "+ Nueva categoría" → muestra el campo y el botón "Cancelar" la oculta', async () => {
      expect(dialogo()!.querySelector('input[name="nuevaCategoriaNombre"]')).not.toBeNull();

      await clic('Cancelar', dialogo()!);

      expect(dialogo()!.querySelector('input[name="nuevaCategoriaNombre"]')).toBeNull();
      expect(existeBoton(dialogo()!, '+ Nueva categoría')).toBe(true);
    });

    it.each(['', '   '])('nombre "%s" → muestra error y no envía', async nombre => {
      await escribirCategoria(nombre);

      await clic('Crear categoría', dialogo()!);

      expect(alertas(dialogo()!)).toEqual(['Ingresá un nombre para la categoría.']);
      http.expectNone(r => r.method === 'POST' && r.url === URL.categorias);
    });

    it('nombre válido → POST sin espacios, la agrega al selector y la deja elegida', async () => {
      await escribirCategoria('  Termos  ');

      await clic('Crear categoría', dialogo()!);
      expect(botonPorTexto(dialogo()!, 'Creando...').disabled).toBe(true);
      const req = http.expectOne(r => r.method === 'POST' && r.url === URL.categorias);
      expect(req.request.body).toEqual({ nombre: 'Termos' });
      req.flush(crearCategoria({ id: 3, nombre: 'Termos' }));
      await fixture.whenStable();

      const select = dialogo()!.querySelector<HTMLSelectElement>('select[name="categoriaId"]')!;
      expect(Array.from(select.options).map(o => o.textContent?.trim())).toContain('Termos');
      expect(select.selectedOptions[0].textContent?.trim()).toBe('Termos');
      expect(dialogo()!.querySelector('input[name="nuevaCategoriaNombre"]')).toBeNull();
      expect(fixture.componentInstance.productoForm.categoria).toEqual({ id: 3, nombre: 'Termos' });
    });

    it('backend 409 (ya existe) → muestra el error y rehabilita el botón', async () => {
      await escribirCategoria('Mates');

      await clic('Crear categoría', dialogo()!);
      http.expectOne(r => r.method === 'POST' && r.url === URL.categorias).flush(null, errorHttp(409));
      await fixture.whenStable();

      expect(alertas(dialogo()!)).toEqual(['No se pudo crear la categoría. Puede que ya exista.']);
      expect(botonPorTexto(dialogo()!, 'Crear categoría').disabled).toBe(false);
    });
  });

  describe('foto del producto', () => {
    const MENSAJE = 'Elegí una imagen JPG, PNG o WEBP de hasta 5 MB.';
    const CINCO_MB = 5 * 1024 * 1024;

    function crearArchivo(nombre: string, tipo: string, tamanio = 1024): File {
      const archivo = new File(['x'], nombre, { type: tipo });
      Object.defineProperty(archivo, 'size', { value: tamanio });
      return archivo;
    }

    beforeEach(async () => {
      await responderCarga();
      await clic('Nuevo producto');
    });

    const elegirFoto = async (archivo: File | null) => {
      const input = elegirArchivo(dialogo()!, 'input[type="file"]', archivo);
      await fixture.whenStable();
      return input;
    };

    it.each([
      { nombre: 'mate.jpg', tipo: 'image/jpeg' },
      { nombre: 'mate.JPEG', tipo: 'image/jpeg' },
      { nombre: 'mate.png', tipo: 'image/png' },
      { nombre: 'mate.webp', tipo: 'image/webp' },
    ])('$nombre → la acepta y muestra "Foto elegida"', async ({ nombre, tipo }) => {
      await elegirFoto(crearArchivo(nombre, tipo));

      expect(textoVisible(dialogo()!)).toContain(`Foto elegida: ${nombre}`);
      expect(alertas(dialogo()!)).toEqual([]);
    });

    it('justo 5 MB (límite) → la acepta', async () => {
      await elegirFoto(crearArchivo('grande.png', 'image/png', CINCO_MB));

      expect(alertas(dialogo()!)).toEqual([]);
      expect(fixture.componentInstance.archivoImagen?.name).toBe('grande.png');
    });

    it.each([
      { caso: '5 MB + 1 byte', archivo: () => crearArchivo('enorme.png', 'image/png', CINCO_MB + 1) },
      { caso: 'GIF (extensión no permitida)', archivo: () => crearArchivo('mate.gif', 'image/gif') },
      { caso: 'PDF (no es imagen)', archivo: () => crearArchivo('mate.pdf', 'application/pdf') },
      { caso: 'extensión .png pero tipo texto', archivo: () => crearArchivo('trucho.png', 'text/plain') },
      { caso: 'sin extensión', archivo: () => crearArchivo('mate', 'image/png') },
    ])('$caso → la rechaza con mensaje y limpia el input', async ({ archivo }) => {
      const input = await elegirFoto(archivo());

      expect(alertas(dialogo()!)).toEqual([MENSAJE]);
      expect(fixture.componentInstance.archivoImagen).toBeNull();
      expect(input.value).toBe('');
    });

    it('elegir una válida después de un error → borra el mensaje', async () => {
      await elegirFoto(crearArchivo('mate.gif', 'image/gif'));
      await elegirFoto(crearArchivo('mate.png', 'image/png'));

      expect(alertas(dialogo()!)).toEqual([]);
    });

    it('cancelar el selector (sin archivo) → conserva la foto elegida antes', async () => {
      await elegirFoto(crearArchivo('mate.png', 'image/png'));
      await elegirFoto(null);

      expect(textoVisible(dialogo()!)).toContain('Foto elegida: mate.png');
    });

    it('cerrar y volver a abrir el modal → descarta la foto y los errores', async () => {
      await elegirFoto(crearArchivo('mate.gif', 'image/gif'));

      await clic('Cerrar formulario', dialogo()!);
      await clic('Nuevo producto');

      expect(alertas(dialogo()!)).toEqual([]);
      expect(fixture.componentInstance.archivoImagen).toBeNull();
    });
  });

  describe('eliminar', () => {
    beforeEach(() => responderCarga([crearProducto({ id: 7 }), crearProducto({ id: 8, nombre: 'Otro' })]));

    it('confirmar → DELETE /productos/:id y recarga la lista', async () => {
      botonesPorTexto(dom(), 'Eliminar')[0].click();
      const req = http.expectOne(URL.producto(7));

      expect(confirmar).toHaveBeenCalledWith('¿Estás seguro de eliminar este producto?');
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
      http.expectOne(URL.productos).flush([crearProducto({ id: 8, nombre: 'Otro' })] as Producto[]);
      await fixture.whenStable();

      expect(filas()).toHaveLength(1);
    });

    it('cancelar la confirmación → no envía nada', async () => {
      confirmar.mockReturnValue(false);

      botonesPorTexto(dom(), 'Eliminar')[0].click();

      http.expectNone(URL.producto(7));
      expect(filas()).toHaveLength(2);
    });

    it('backend 409 (producto con pedidos) → avisa "Error al eliminar el producto"', async () => {
      botonesPorTexto(dom(), 'Eliminar')[0].click();
      http.expectOne(URL.producto(7)).flush(null, errorHttp(409));
      await fixture.whenStable();

      expect(alerta).toHaveBeenCalledWith('Error al eliminar el producto');
      http.expectNone(URL.productos);
    });
  });
});
