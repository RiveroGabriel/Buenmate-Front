import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Producto } from '../models/producto.model';
import { environment } from '../../../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  // URL del backend para productos.
  private readonly API_URL = `${environment.apiUrl}/productos`;

  private readonly IMAGE_UPLOAD_URL = `${environment.apiUrl}/imagenes/subir`;


  constructor(private http: HttpClient) { }

  // Trae todos los productos. El interceptor agrega el token automáticamente.
  // Devuelve todos los productos para la pantalla de administración.
  obtenerProductos(): Observable<Producto[]> {
    return this.http.get<Producto[]>(this.API_URL);
  }

  // Devuelve solo los productos activos para el catálogo público.
  obtenerProductosActivos(): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.API_URL}/activos`);
  }



  // Trae un producto por su ID. Usado para editar.
  obtenerProductoPorId(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.API_URL}/${id}`);
  }

  // Crea un producto nuevo. Solo admin.
  crearProducto(producto: Producto): Observable<Producto> {
    return this.http.post<Producto>(this.API_URL, producto);
  }

  // Edita un producto existente. Solo admin.
  actualizarProducto(id: number, producto: Producto): Observable<Producto> {
    return this.http.put<Producto>(`${this.API_URL}/${id}`, producto);
  }

  // Elimina un producto. Solo admin.
  eliminarProducto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }



  // Envía la imagen como multipart/form-data.
  // No fijamos Content-Type: el navegador agrega el boundary necesario.
  subirImagen(archivo: File): Observable<string> {
    const formulario = new FormData();

    // El nombre "imagen" debe coincidir con @RequestParam("imagen") del backend.
    formulario.append('imagen', archivo);

    return this.http
      .post<{ url: string }>(this.IMAGE_UPLOAD_URL, formulario)
      .pipe(
        // El backend devuelve /uploads/..., así que lo convertimos en una URL
        // completa del servidor para que funcione en el <img [src]> del frontend.
        map(respuesta => new URL(respuesta.url, environment.apiUrl).toString())
      );
  }



}