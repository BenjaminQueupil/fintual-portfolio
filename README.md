# Portafolio con rebalanceo

Clase `Portfolio` que indica qué acciones vender y cuáles comprar para volver a la asignación objetivo (por ejemplo 40% META, 60% AAPL).

Está hecho en TypeScript, sin dependencias. Necesita Node 22.18 o superior.

```bash
npm test          # tests
npm run example   # ejemplo en consola
```

## Uso

```ts
const meta = new Stock('META', 600);
const aapl = new Stock('AAPL', 230);

const portafolio = new Portfolio([
  { accion: meta, peso: 0.4 },
  { accion: aapl, peso: 0.6 },
]);
portafolio.agregarAcciones(meta, 10);
portafolio.agregarAcciones(aapl, 10);

portafolio.rebalance();
// [
//   { simbolo: 'META', tipo: 'VENTA',  acciones: 4.466667,  precio: 600, monto: 2680 },
//   { simbolo: 'AAPL', tipo: 'COMPRA', acciones: 11.652174, precio: 230, monto: 2680 },
// ]
```

## Cómo funciona

Para cada acción, la orden es **lo que debería tener (total × peso) menos lo que tengo**. Si el resultado es positivo se compra y si es negativo se vende. Como el valor total no cambia, las ventas pagan exactamente las compras.

- Las acciones que no están en la asignación se venden enteras.
- Se permiten acciones fraccionarias.
- Las ventas salen primero en la lista de órdenes.
- `rebalance(montoMinimo)` ignora las diferencias menores a ese monto. Si no se pasa, ignora las de menos de 1 centavo.
- `rebalance()` no modifica el portafolio, solo devuelve las órdenes.

Hecho con apoyo de Claude (Claude Code). Conversación: [CONVERSACION_LLM.md](CONVERSACION_LLM.md)
