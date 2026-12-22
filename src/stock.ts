// Acción con su último precio disponible.
export class Stock {
  readonly simbolo: string;
  #precio = 0;

  constructor(simbolo: string, precio: number) {
    this.simbolo = simbolo;
    this.actualizarPrecio(precio);
  }

  currentPrice(): number {
    return this.#precio;
  }

  actualizarPrecio(precio: number): void {
    if (!(precio > 0)) throw new Error(`Precio inválido: ${precio}`);
    this.#precio = precio;
  }
}
