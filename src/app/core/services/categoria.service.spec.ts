import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { CategoriaService } from './categoria.service';
import { URL, errorHttp, providersDePrueba } from '../../../testing/http-de-prueba.helper';
import { CATEGORIA_BOMBILLAS, CATEGORIA_MATES, crearCategoria } from '../../../testing/datos-de-prueba.helper';

describe('CategoriaService', () => {
  let servicio: CategoriaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: providersDePrueba() });
    servicio = TestBed.inject(CategoriaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtenerCategorias → GET /categorias y devuelve la lista', () => {
    let respuesta: unknown;

    servicio.obtenerCategorias().subscribe(r => (respuesta = r));
    const req = http.expectOne(URL.categorias);
    req.flush([CATEGORIA_MATES, CATEGORIA_BOMBILLAS]);

    expect(req.request.method).toBe('GET');
    expect(respuesta).toEqual([CATEGORIA_MATES, CATEGORIA_BOMBILLAS]);
  });

  it('crearCategoria → POST /categorias con { nombre }', () => {
    const creada = crearCategoria({ id: 9, nombre: 'Termos' });
    let respuesta: unknown;

    servicio.crearCategoria('Termos').subscribe(r => (respuesta = r));
    const req = http.expectOne(URL.categorias);
    req.flush(creada);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Termos' });
    expect(respuesta).toEqual(creada);
  });

  it('backend 409 al crear (ya existe) → el observable falla', () => {
    const error = vi.fn();

    servicio.crearCategoria('Mates').subscribe({ error });
    http.expectOne(URL.categorias).flush(null, errorHttp(409));

    expect(error.mock.calls[0][0].status).toBe(409);
  });
});
