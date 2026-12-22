import { Stock } from './stock.ts';

export interface Orden {
  simbolo: string;
  tipo: 'COMPRA' | 'VENTA';
  acciones: number;
  precio: number;
  monto: number;
}

export interface Asignacion {
  accion: Stock;
  peso: number; // 0.4 = 40%
}

const redondear = (valor: number, decimales: number) =>
  Math.round(valor * 10 ** decimales) / 10 ** decimales;

export class Portfolio {
  // Por símbolo: la acción, cuántas tengo y su peso objetivo.
  #acciones = new Map<string, Stock>();
  #cantidades = new Map<string, number>();
  #pesos = new Map<string, number>();

  constructor(asignacion: Asignacion[]) {
    const suma = asignacion.reduce((total, a) => total + a.peso, 0);
    if (asignacion.some((a) => !Number.isFinite(a.peso) || a.peso < 0) || Math.abs(suma - 1) > 1e-9) {
      throw new Error(`Los pesos deben ser positivos y sumar 1, suman ${suma}`);
    }
    const simbolos = new Set(asignacion.map((a) => a.accion.simbolo));
    if (simbolos.size !== asignacion.length) throw new Error('Hay símbolos repetidos en la asignación');
    for (const { accion, peso } of asignacion) {
      this.#acciones.set(accion.simbolo, accion);
      this.#pesos.set(accion.simbolo, peso);
    }
  }

  agregarAcciones(accion: Stock, cantidad: number): void {
    if (!(cantidad > 0)) throw new Error(`Cantidad inválida: ${cantidad}`);
    this.#acciones.set(accion.simbolo, accion);
    this.#cantidades.set(accion.simbolo, (this.#cantidades.get(accion.simbolo) ?? 0) + cantidad);
  }

  valorTotal(): number {
    return [...this.#cantidades.keys()].reduce((total, s) => total + this.#valor(s), 0);
  }

  pesosActuales(): Map<string, number> {
    const total = this.valorTotal();
    return new Map([...this.#cantidades.keys()].map((s) => [s, this.#valor(s) / total]));
  }

  // Orden = lo que debería tener (total * peso) menos lo que tengo.
  // Sin peso asignado, se vende todo. Las ventas pagan las compras.
  rebalance(montoMinimo = 0): Orden[] {
    const total = this.valorTotal();
    const ordenes: Orden[] = [];

    for (const simbolo of new Set([...this.#cantidades.keys(), ...this.#pesos.keys()])) {
      const precio = this.#acciones.get(simbolo)!.currentPrice();
      const diferencia = total * (this.#pesos.get(simbolo) ?? 0) - this.#valor(simbolo);

      // Ignoro diferencias bajo el mínimo (o bajo 1 centavo).
      if (Math.abs(diferencia) < Math.max(montoMinimo, 0.01)) continue;

      // Si el peso objetivo es 0 vendo exacto lo que tengo, y nunca vendo más de lo que hay.
      const tengo = this.#cantidades.get(simbolo) ?? 0;
      let acciones = redondear(Math.abs(diferencia) / precio, 6);
      if (diferencia < 0) acciones = (this.#pesos.get(simbolo) ?? 0) === 0 ? tengo : Math.min(acciones, tengo);

      ordenes.push({
        simbolo,
        tipo: diferencia > 0 ? 'COMPRA' : 'VENTA',
        acciones,
        precio,
        monto: redondear(Math.abs(diferencia), 2),
      });
    }

    // Ventas primero: financian las compras.
    return [...ordenes.filter((o) => o.tipo === 'VENTA'), ...ordenes.filter((o) => o.tipo === 'COMPRA')];
  }

  // Simula la ejecución (para los tests).
  ejecutarOrdenes(ordenes: Orden[]): void {
    for (const { simbolo, tipo, acciones } of ordenes) {
      const nueva = (this.#cantidades.get(simbolo) ?? 0) + (tipo === 'COMPRA' ? acciones : -acciones);
      if (nueva > 1e-9) this.#cantidades.set(simbolo, nueva);
      else this.#cantidades.delete(simbolo);
    }
  }

  #valor(simbolo: string): number {
    return (this.#cantidades.get(simbolo) ?? 0) * this.#acciones.get(simbolo)!.currentPrice();
  }
}
