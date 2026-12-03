import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Footer } from './footer';
import { linkPorTexto, textoVisible } from '../../../../testing/dom.helper';

describe('Footer', () => {
  let dom: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Footer], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Footer);
    await fixture.whenStable();
    dom = fixture.nativeElement;
  });

  it('muestra la marca y el año', () => {
    expect(textoVisible(dom)).toContain('BuenMate © 2026');
  });

  it.each(['Mates', 'Bombillas', 'Accesorios'])('categoría "%s" → lleva a la tienda', categoria => {
    expect(linkPorTexto(dom, categoria)?.getAttribute('href')).toBe('/tienda');
  });

  it.each([
    { red: 'Instagram', url: 'https://instagram.com/' },
    { red: 'WhatsApp', url: 'https://wa.me/' },
  ])('link de $red → abre en otra pestaña de forma segura', ({ red, url }) => {
    const link = linkPorTexto(dom, red)!;

    expect(link.href).toContain(url);
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
  });
});
