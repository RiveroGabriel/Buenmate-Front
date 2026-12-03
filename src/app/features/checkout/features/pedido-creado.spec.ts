import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { MockInstance } from 'vitest';
import { PedidoCreado } from './pedido-creado';
import { PedidoResponseDTO } from '../../../core/models/pedido.model';
import { URL, errorHttp, providersDePrueba } from '../../../../testing/http-de-prueba.helper';
import { botonPorTexto, existeBoton, linkPorTexto, textoVisible } from '../../../../testing/dom.helper';
import { crearDatosTransferencia, crearPedidoDto } from '../../../../testing/datos-de-prueba.helper';

describe('PedidoCreado', () => {
  let fixture: ComponentFixture<PedidoCreado>;
  let http: HttpTestingController;
  let navigate: MockInstance<Router['navigate']>;
  let alerta: MockInstance<typeof window.alert>;
  let copiar: ReturnType<typeof vi.fn>;

  /** Abre la pantalla con el pedido en history.state, como lo deja el checkout. */
  async function abrir(pedido?: PedidoResponseDTO): Promise<void> {
    history.replaceState(pedido ? { pedido } : null, '');
    TestBed.configureTestingModule({ imports: [PedidoCreado], providers: providersDePrueba() });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    alerta = vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    copiar = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: copiar }, configurable: true });
    fixture = TestBed.createComponent(PedidoCreado);
    await fixture.whenStable();
  }

  async function responderDatos(datos = crearDatosTransferencia()): Promise<void> {
    http.expectOne(URL.datosTransferencia).flush(datos);
    await fixture.whenStable();
  }

  afterEach(() => {
    http.verify();
    history.replaceState(null, '');
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;

  it('sin pedido en la navegación (entrada directa por URL) → redirige al inicio sin pedir datos', async () => {
    await abrir();

    expect(navigate).toHaveBeenCalledWith(['/']);
    http.expectNone(URL.datosTransferencia);
    expect(textoVisible(dom())).not.toContain('Número de orden');
  });

  it('con pedido → muestra número de orden y total', async () => {
    await abrir(crearPedidoDto({ id: 42, total: 33000 }));
    await responderDatos();

    const texto = textoVisible(dom());
    expect(texto).toContain('¡Gracias por tu compra!');
    expect(texto).toContain('#42');
    expect(texto).toContain('$33000');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('mientras llegan los datos de transferencia → "Cargando datos de transferencia..."', async () => {
    await abrir(crearPedidoDto());

    expect(textoVisible(dom())).toContain('Cargando datos de transferencia...');
    expect(existeBoton(dom(), 'Copiar CBU')).toBe(false);
    await responderDatos();
  });

  it('datos de transferencia → muestra titular, alias y CBU', async () => {
    await abrir(crearPedidoDto());
    await responderDatos(crearDatosTransferencia({ titular: 'Rivero SRL', alias: 'MATE.RICO', cbu: '123' }));

    const texto = textoVisible(dom());
    expect(texto).toContain('Rivero SRL');
    expect(texto).toContain('MATE.RICO');
    expect(texto).toContain('CBU123');
    expect(texto).not.toContain('Cargando datos');
  });

  it('sin titular configurado → no muestra un campo vacío', async () => {
    await abrir(crearPedidoDto());
    await responderDatos(crearDatosTransferencia({ titular: undefined }));

    expect(textoVisible(dom())).not.toContain('Titular');
    expect(textoVisible(dom())).toContain('BUEN.MATE.TIENDA');
  });

  it('clic en "Copiar CBU" → copia el CBU al portapapeles y avisa', async () => {
    await abrir(crearPedidoDto());
    await responderDatos(crearDatosTransferencia({ cbu: '0000003100099999999999' }));

    botonPorTexto(dom(), 'Copiar CBU').click();

    expect(copiar).toHaveBeenCalledWith('0000003100099999999999');
    expect(alerta).toHaveBeenCalledWith('CBU copiado');
  });

  it('CBU vacío → "Copiar CBU" no copia ni avisa', async () => {
    await abrir(crearPedidoDto());
    await responderDatos(crearDatosTransferencia({ cbu: '' }));

    botonPorTexto(dom(), 'Copiar CBU').click();

    expect(copiar).not.toHaveBeenCalled();
    expect(alerta).not.toHaveBeenCalled();
  });

  it('backend 500 en datos de transferencia → sigue mostrando el pedido y el aviso de carga', async () => {
    await abrir(crearPedidoDto({ id: 5 }));

    http.expectOne(URL.datosTransferencia).flush(null, errorHttp(500));
    await fixture.whenStable();

    expect(textoVisible(dom())).toContain('#5');
    expect(textoVisible(dom())).toContain('Cargando datos de transferencia...');
  });

  it('tiene un link para volver al inicio', async () => {
    await abrir(crearPedidoDto());
    await responderDatos();

    expect(linkPorTexto(dom(), 'Volver al inicio')?.getAttribute('href')).toBe('/');
  });
});
