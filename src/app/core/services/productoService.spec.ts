import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ProductoService } from './productoService';
import { URL, errorHttp, providersDePrueba, sinConexion } from '../../../testing/http-de-prueba.helper';
import { crearCatalogo, crearProducto } from '../../../testing/datos-de-prueba.helper';

describe('ProductoService', () => {
  let servicio: ProductoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: providersDePrueba() });
    servicio = TestBed.inject(ProductoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtenerProductos → GET /productos y devuelve la lista', () => {
    const catalogo = crearCatalogo();
    let respuesta: unknown;

    servicio.obtenerProductos().subscribe(r => (respuesta = r));
    const req = http.expectOne(URL.productos);
    req.flush(catalogo);

    expect(req.request.method).toBe('GET');
    expect(respuesta).toEqual(catalogo);
  });

  it('obtenerProductosActivos → GET /productos/activos', () => {
    let respuesta: unknown;

    servicio.obtenerProductosActivos().subscribe(r => (respuesta = r));
    const req = http.expectOne(URL.productosActivos);
    req.flush([]);

    expect(req.request.method).toBe('GET');
    expect(respuesta).toEqual([]);
  });

  it('obtenerProductoPorId → GET /productos/:id', () => {
    const producto = crearProducto({ id: 5 });
    let respuesta: unknown;

    servicio.obtenerProductoPorId(5).subscribe(r => (respuesta = r));
    const req = http.expectOne(URL.producto(5));
    req.flush(producto);

    expect(req.request.method).toBe('GET');
    expect(respuesta).toEqual(producto);
  });

  it('crearProducto → POST /productos con el producto en el body', () => {
    const producto = crearProducto({ id: 0 });

    servicio.crearProducto(producto).subscribe();
    const req = http.expectOne(URL.productos);
    req.flush({ ...producto, id: 9 });

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(producto);
  });

  it('actualizarProducto → PUT /productos/:id con el producto en el body', () => {
    const producto = crearProducto({ id: 3, precio: 999 });

    servicio.actualizarProducto(3, producto).subscribe();
    const req = http.expectOne(URL.producto(3));
    req.flush(producto);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(producto);
  });

  it('eliminarProducto → DELETE /productos/:id', () => {
    servicio.eliminarProducto(4).subscribe();
    const req = http.expectOne(URL.producto(4));
    req.flush(null);

    expect(req.request.method).toBe('DELETE');
  });

  describe('subirImagen', () => {
    it('archivo → POST multipart con el campo "imagen"', () => {
      const archivo = new File(['contenido'], 'mate.png', { type: 'image/png' });

      servicio.subirImagen(archivo).subscribe();
      const req = http.expectOne(URL.subirImagen);
      req.flush({ url: '/uploads/mate.png' });

      const body = req.request.body as FormData;
      expect(req.request.method).toBe('POST');
      expect(body).toBeInstanceOf(FormData);
      expect(body.get('imagen')).toBe(archivo);
      // No se fija Content-Type: el navegador agrega el boundary.
      expect(req.request.headers.has('Content-Type')).toBe(false);
    });

    it.each([
      { url: '/uploads/mate.png', esperado: 'http://localhost:8080/uploads/mate.png' },
      { url: 'uploads/mate.png', esperado: 'http://localhost:8080/uploads/mate.png' },
      { url: 'https://cdn.buenmate.com/mate.png', esperado: 'https://cdn.buenmate.com/mate.png' },
    ])('backend devuelve "$url" → URL completa "$esperado"', ({ url, esperado }) => {
      let resultado: string | undefined;

      servicio.subirImagen(new File(['x'], 'mate.png', { type: 'image/png' })).subscribe(r => (resultado = r));
      http.expectOne(URL.subirImagen).flush({ url });

      expect(resultado).toBe(esperado);
    });
  });

  describe('errores', () => {
    it.each([404, 500])('backend %i → el observable falla con ese status', status => {
      const error = vi.fn();

      servicio.obtenerProductos().subscribe({ error });
      http.expectOne(URL.productos).flush(null, errorHttp(status));

      expect(error.mock.calls[0][0].status).toBe(status);
    });

    it('sin conexión → el observable falla con status 0', () => {
      const error = vi.fn();

      servicio.obtenerProductosActivos().subscribe({ error });
      http.expectOne(URL.productosActivos).error(sinConexion());

      expect(error.mock.calls[0][0].status).toBe(0);
    });
  });
});
