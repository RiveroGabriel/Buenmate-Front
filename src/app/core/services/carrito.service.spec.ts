import { TestBed } from '@angular/core/testing';
import { CarritoService } from './carrito.service';
import { CLAVE_CARRITO, cerrarSesionDePrueba } from '../../../testing/sesion-de-prueba.helper';
import {
  crearItemCarrito,
  crearProducto,
  guardarCarritoDePrueba,
} from '../../../testing/datos-de-prueba.helper';

describe('CarritoService', () => {
  /** Se crea después de preparar el storage: lo lee al construirse. */
  function crearCarritoService(): CarritoService {
    TestBed.configureTestingModule({});
    return TestBed.inject(CarritoService);
  }

  const guardado = () => JSON.parse(localStorage.getItem(CLAVE_CARRITO) ?? 'null');

  afterEach(() => cerrarSesionDePrueba());

  describe('estado inicial', () => {
    it('sin carrito guardado → vacío, 0 unidades y total 0', () => {
      const carrito = crearCarritoService();

      expect(carrito.carrito()).toEqual([]);
      expect(carrito.cantidadItems()).toBe(0);
      expect(carrito.total()).toBe(0);
    });

    it('con carrito guardado → lo restaura y calcula cantidad y total', () => {
      guardarCarritoDePrueba([
        crearItemCarrito({ productoId: 1, precio: 1000, cantidad: 2 }),
        crearItemCarrito({ productoId: 2, precio: 500, cantidad: 3 }),
      ]);

      const carrito = crearCarritoService();

      expect(carrito.carrito()).toHaveLength(2);
      expect(carrito.cantidadItems()).toBe(5);
      expect(carrito.total()).toBe(3500);
    });
  });

  describe('agregarProducto', () => {
    it('producto nuevo → lo agrega con cantidad 1 y lo guarda en el storage', () => {
      const carrito = crearCarritoService();
      const producto = crearProducto({ id: 7, nombre: 'Yerbera', precio: 9000, imagenUrl: 'yerbera.jpg' });

      carrito.agregarProducto(producto);

      const esperado = [{ productoId: 7, nombre: 'Yerbera', precio: 9000, imagenUrl: 'yerbera.jpg', cantidad: 1 }];
      expect(carrito.carrito()).toEqual(esperado);
      expect(guardado()).toEqual(esperado);
      expect(carrito.cantidadItems()).toBe(1);
      expect(carrito.total()).toBe(9000);
    });

    it('producto que ya está → suma 1 a la cantidad sin duplicar el item', () => {
      const carrito = crearCarritoService();
      const producto = crearProducto({ id: 1, precio: 2000 });

      carrito.agregarProducto(producto);
      carrito.agregarProducto(producto);

      expect(carrito.carrito()).toHaveLength(1);
      expect(carrito.carrito()[0].cantidad).toBe(2);
      expect(carrito.total()).toBe(4000);
    });

    it('productos distintos → un item por producto', () => {
      const carrito = crearCarritoService();

      carrito.agregarProducto(crearProducto({ id: 1, precio: 100 }));
      carrito.agregarProducto(crearProducto({ id: 2, precio: 200 }));

      expect(carrito.carrito().map(i => i.productoId)).toEqual([1, 2]);
      expect(carrito.total()).toBe(300);
    });

    it('producto sin imagen → el item queda sin imagen', () => {
      const carrito = crearCarritoService();

      carrito.agregarProducto(crearProducto({ imagenUrl: undefined }));

      expect(carrito.carrito()[0].imagenUrl).toBeUndefined();
    });
  });

  describe('vaciarCarrito', () => {
    it('con items → queda vacío y se borra del storage', () => {
      guardarCarritoDePrueba([crearItemCarrito({ cantidad: 4 })]);
      const carrito = crearCarritoService();

      carrito.vaciarCarrito();

      expect(carrito.carrito()).toEqual([]);
      expect(carrito.cantidadItems()).toBe(0);
      expect(carrito.total()).toBe(0);
      expect(localStorage.getItem(CLAVE_CARRITO)).toBeNull();
    });
  });

  describe('editar items', () => {
    it('quitarUnidad → decrementa, recalcula el total y persiste', () => {
      guardarCarritoDePrueba([crearItemCarrito({ productoId: 7, precio: 1000, cantidad: 2 })]);
      const carrito = crearCarritoService();

      carrito.quitarUnidad(7);

      expect(carrito.carrito()[0].cantidad).toBe(1);
      expect(carrito.total()).toBe(1000);
      expect(guardado()[0].cantidad).toBe(1);
    });

    it('quitarUnidad de la última unidad → elimina el item', () => {
      guardarCarritoDePrueba([crearItemCarrito({ productoId: 7, cantidad: 1 })]);
      const carrito = crearCarritoService();

      carrito.quitarUnidad(7);

      expect(carrito.carrito()).toEqual([]);
      expect(guardado()).toEqual([]);
    });

    it('eliminarProducto → elimina solo el producto indicado', () => {
      guardarCarritoDePrueba([
        crearItemCarrito({ productoId: 1 }),
        crearItemCarrito({ productoId: 2 }),
      ]);
      const carrito = crearCarritoService();

      carrito.eliminarProducto(1);

      expect(carrito.carrito().map(item => item.productoId)).toEqual([2]);
    });
  });
});
