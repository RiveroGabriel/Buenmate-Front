/** DOM helpers for interacting with components the way a user would. */

export function botonPorTexto(raiz: HTMLElement, texto: string): HTMLButtonElement {
  const boton = buscarBoton(raiz, texto);
  if (!boton) throw new Error(`No existe el botón "${texto}"`);
  return boton;
}

export function existeBoton(raiz: HTMLElement, texto: string): boolean {
  return buscarBoton(raiz, texto) !== undefined;
}

export function botonesPorTexto(raiz: HTMLElement, texto: string): HTMLButtonElement[] {
  return Array.from(raiz.querySelectorAll('button')).filter(b => coincide(b, texto));
}

export function escribir(raiz: HTMLElement, selector: string, valor: string): void {
  const campo = raiz.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
  if (!campo) throw new Error(`No existe el campo "${selector}"`);
  campo.value = valor;
  campo.dispatchEvent(new Event('input'));
  campo.dispatchEvent(new Event('blur'));
}

export function elegir(raiz: HTMLElement, selector: string, textoOpcion: string): void {
  const select = raiz.querySelector<HTMLSelectElement>(selector);
  if (!select) throw new Error(`No existe el select "${selector}"`);
  const indice = Array.from(select.options).findIndex(o => o.textContent?.trim() === textoOpcion);
  if (indice < 0) throw new Error(`No existe la opción "${textoOpcion}" en "${selector}"`);
  select.selectedIndex = indice;
  select.dispatchEvent(new Event('change'));
}

export function elegirArchivo(raiz: HTMLElement, selector: string, archivo: File | null): HTMLInputElement {
  const input = raiz.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`No existe el input de archivo "${selector}"`);
  Object.defineProperty(input, 'files', { value: archivo ? [archivo] : [], configurable: true });
  input.dispatchEvent(new Event('change'));
  return input;
}

export function alertas(raiz: HTMLElement): string[] {
  return Array.from(raiz.querySelectorAll('[role="alert"]')).map(a => normalizar(a.textContent));
}

export function textoVisible(raiz: HTMLElement): string {
  return normalizar(raiz.textContent);
}

export function linkPorTexto(raiz: HTMLElement, texto: string): HTMLAnchorElement | undefined {
  return Array.from(raiz.querySelectorAll('a')).find(a => coincide(a, texto));
}

function buscarBoton(raiz: HTMLElement, texto: string): HTMLButtonElement | undefined {
  return Array.from(raiz.querySelectorAll('button')).find(b => coincide(b, texto));
}

function coincide(elemento: HTMLElement, texto: string): boolean {
  return normalizar(elemento.textContent).includes(texto) || elemento.getAttribute('aria-label') === texto;
}

function normalizar(texto: string | null | undefined): string {
  return (texto ?? '').replace(/\s+/g, ' ').trim();
}
