import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Producto } from '../models/producto.model';
import { environment } from '../../../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  // URL del backend para productos.
  private readonly API_URL = `${environment.apiUrl}/productos`;


  constructor(private http: HttpClient) {}

  // Trae todos los productos. El interceptor agrega el token automáticamente.
  obtenerProductos(): Observable<Producto[]> {
    return this.http.get<Producto[]>(this.API_URL);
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



}