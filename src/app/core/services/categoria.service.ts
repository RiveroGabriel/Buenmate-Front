import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Categoria } from '../models/producto.model';
import { environment } from '../../../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class CategoriaService {
  private readonly API_URL = `${environment.apiUrl}/categorias`;

  constructor(private http: HttpClient) {}

  // Trae todas las categorías.
  obtenerCategorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(this.API_URL);
  }

  crearCategoria(nombre: string): Observable<Categoria>{
    return this.http.post<Categoria>(this.API_URL, {nombre});
  }
}