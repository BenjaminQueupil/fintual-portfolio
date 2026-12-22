// Ejemplo para ver el rebalanceo en consola: npm run example
import { Stock } from './src/stock.ts';
import { Portfolio } from './src/portfolio.ts';

const meta = new Stock('META', 600);
const aapl = new Stock('AAPL', 230);

const portafolio = new Portfolio([
  { accion: meta, peso: 0.4 },
  { accion: aapl, peso: 0.6 },
]);
portafolio.agregarAcciones(meta, 10);
portafolio.agregarAcciones(aapl, 10);

const porcentaje = (peso: number) => `${(peso * 100).toFixed(2)}%`;
const mostrarPesos = () => {
  for (const [simbolo, peso] of portafolio.pesosActuales()) {
    console.log(`  ${simbolo}: ${porcentaje(peso)}`);
  }
};

console.log(`Valor total: $${portafolio.valorTotal().toFixed(2)}`);
mostrarPesos();

const ordenes = portafolio.rebalance(1);
console.log('\nÓrdenes para rebalancear a 40% META / 60% AAPL:');
console.table(ordenes);

portafolio.ejecutarOrdenes(ordenes);
console.log('Después de ejecutar:');
mostrarPesos();
