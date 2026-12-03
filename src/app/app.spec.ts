import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { App } from './app';
import { providersDePrueba } from '../testing/http-de-prueba.helper';
import { linkPorTexto } from '../testing/dom.helper';

describe('App', () => {
  let dom: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [App], providers: providersDePrueba() });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    dom = fixture.nativeElement;
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('arma el layout: navbar, contenido (router-outlet) y footer', () => {
    expect(dom.querySelector('app-navbar')).not.toBeNull();
    expect(dom.querySelector('main router-outlet')).not.toBeNull();
    expect(dom.querySelector('app-footer')).not.toBeNull();
  });

  it('muestra el botón flotante de WhatsApp en otra pestaña', () => {
    const whatsapp = linkPorTexto(dom, 'Contactar a BuenMate por WhatsApp')!;

    expect(whatsapp.href).toContain('https://wa.me/');
    expect(whatsapp.target).toBe('_blank');
  });
});
