import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { DatosTransferenciaService } from './datosTransferencia.service';
import { URL, errorHttp, providersDePrueba } from '../../../testing/http-de-prueba.helper';
import { crearDatosTransferencia } from '../../../testing/datos-de-prueba.helper';

describe('DatosTransferenciaService', () => {
  let servicio: DatosTransferenciaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: providersDePrueba() });
    servicio = TestBed.inject(DatosTransferenciaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtenerDatos → GET /datos-transferencia y devuelve CBU, alias y titular', () => {
    const datos = crearDatosTransferencia();
    let respuesta: unknown;

    servicio.obtenerDatos().subscribe(r => (respuesta = r));
    const req = http.expectOne(URL.datosTransferencia);
    req.flush(datos);

    expect(req.request.method).toBe('GET');
    expect(respuesta).toEqual(datos);
  });

  it('backend 404 → el observable falla', () => {
    const error = vi.fn();

    servicio.obtenerDatos().subscribe({ error });
    http.expectOne(URL.datosTransferencia).flush(null, errorHttp(404));

    expect(error.mock.calls[0][0].status).toBe(404);
  });
});
