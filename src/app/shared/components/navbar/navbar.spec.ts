import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MockInstance } from 'vitest';
import { Navbar } from './navbar';
import { AuthService } from '../../../core/services/auth.service';
import { CarritoService } from '../../../core/services/carrito.service';
import { providersDePrueba } from '../../../../testing/http-de-prueba.helper';
import { botonPorTexto, botonesPorTexto, existeBoton, linkPorTexto } from '../../../../testing/dom.helper';
import { crearItemCarrito, crearProducto, guardarCarritoDePrueba } from '../../../../testing/datos-de-prueba.helper';
import {
  CLAVE_TOKEN,
  cerrarSesionDePrueba,
  iniciarSesionAdmin,
  iniciarSesionDePrueba,
} from '../../../../testing/sesion-de-prueba.helper';

describe('Navbar', () => {
  let fixture: ComponentFixture<Navbar>;
  let navigate: MockInstance<Router['navigate']>;

  /** Se crea después de preparar la sesión y el carrito en el storage. */
  async function crearNavbar(): Promise<void> {
    TestBed.configureTestingModule({ imports: [Navbar], providers: providersDePrueba() });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(Navbar);
    await fixture.whenStable();
  }

  afterEach(() => {
    cerrarSesionDePrueba();
    vi.restoreAllMocks();
  });

  const dom = () => fixture.nativeElement as HTMLElement;
  const links = () => Array.from(dom().querySelectorAll('a')).map(a => a.getAttribute('href'));
  const contador = () => linkPorTexto(dom(), 'Carrito')?.textContent?.trim();

  describe('sin sesión', () => {
    beforeEach(() => crearNavbar());

    it('muestra el acceso a iniciar sesión y no el de cerrar sesión', () => {
      expect(linkPorTexto(dom(), 'Iniciar sesión')?.getAttribute('href')).toBe('/login');
      expect(existeBoton(dom(), 'Cerrar sesión')).toBe(false);
    });

    it('no muestra el carrito ni los links de administración', () => {
      expect(links()).not.toContain('/checkout');
      expect(links()).not.toContain('/admin/pedidos');
      expect(links()).not.toContain('/admin/productos');
    });

    it('muestra los links públicos Inicio y Tienda', () => {
      expect(links()).toContain('/');
      expect(links()).toContain('/tienda');
    });
  });

  describe('cliente logueado', () => {
    it('muestra cerrar sesión y el carrito, pero no los links de admin', async () => {
      iniciarSesionDePrueba();
      await crearNavbar();

      expect(existeBoton(dom(), 'Cerrar sesión')).toBe(true);
      expect(linkPorTexto(dom(), 'Iniciar sesión')).toBeUndefined();
      expect(links()).toContain('/checkout');
      expect(links()).not.toContain('/admin/pedidos');
    });

    it('carrito vacío → no muestra el contador', async () => {
      iniciarSesionDePrueba();
      await crearNavbar();

      expect(contador()).toBe('');
    });

    it('carrito con unidades → muestra la cantidad total de unidades', async () => {
      iniciarSesionDePrueba();
      guardarCarritoDePrueba([
        crearItemCarrito({ productoId: 1, cantidad: 2 }),
        crearItemCarrito({ productoId: 2, cantidad: 3 }),
      ]);
      await crearNavbar();

      expect(contador()).toBe('5');
    });

    it('agregar un producto → el contador se actualiza solo', async () => {
      iniciarSesionDePrueba();
      await crearNavbar();

      TestBed.inject(CarritoService).agregarProducto(crearProducto());
      await fixture.whenStable();

      expect(contador()).toBe('1');
    });
  });

  describe('admin logueado', () => {
    beforeEach(async () => {
      iniciarSesionAdmin();
      await crearNavbar();
    });

    it('muestra los links de Pedidos y Productos', () => {
      expect(links()).toContain('/admin/pedidos');
      expect(links()).toContain('/admin/productos');
    });

    it('no muestra el carrito', () => {
      expect(links()).not.toContain('/checkout');
    });
  });

  describe('cerrar sesión', () => {
    it.each([0, 1])('clic en "Cerrar sesión" (botón %i: desktop/mobile) → borra el token y navega a /login', async indice => {
      iniciarSesionDePrueba();
      await crearNavbar();

      botonesPorTexto(dom(), 'Cerrar sesión')[indice].click();
      await fixture.whenStable();

      expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
      expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
      expect(navigate).toHaveBeenCalledWith(['/login']);
      expect(existeBoton(dom(), 'Cerrar sesión')).toBe(false);
      expect(linkPorTexto(dom(), 'Iniciar sesión')).toBeDefined();
    });

    it('hay dos botones de cerrar sesión (desktop y menú mobile)', async () => {
      iniciarSesionDePrueba();
      await crearNavbar();

      expect(botonesPorTexto(dom(), 'Cerrar sesión')).toHaveLength(2);
      expect(botonPorTexto(dom(), 'Cerrar sesión')).toBeTruthy();
    });
  });
});
