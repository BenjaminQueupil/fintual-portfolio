import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Stock } from '../src/stock.ts';
import { Portfolio, type Orden } from '../src/portfolio.ts';

const casiIgual = (obtenido: number, esperado: number, margen = 1e-6) =>
  assert.ok(Math.abs(obtenido - esperado) < margen, `esperaba ${esperado}, obtuve ${obtenido}`);

const sumar = (ordenes: Orden[], tipo: 'COMPRA' | 'VENTA') =>
  ordenes.filter((o) => o.tipo === tipo).reduce((total, o) => total + o.monto, 0);

test('ejemplo del enunciado: 40% META / 60% AAPL', () => {
  const meta = new Stock('META', 100);
  const aapl = new Stock('AAPL', 100);
  const portafolio = new Portfolio([
    { accion: meta, peso: 0.4 },
    { accion: aapl, peso: 0.6 },
  ]);
  portafolio.agregarAcciones(meta, 10); // 1000
  portafolio.agregarAcciones(aapl, 10); // 1000, o sea está 50/50

  assert.deepEqual(portafolio.rebalance(), [
    { simbolo: 'META', tipo: 'VENTA', acciones: 2, precio: 100, monto: 200 },
    { simbolo: 'AAPL', tipo: 'COMPRA', acciones: 2, precio: 100, monto: 200 },
  ]);
});

test('si cambia el precio se desbalancea', () => {
  const meta = new Stock('META', 100);
  const aapl = new Stock('AAPL', 100);
  const portafolio = new Portfolio([
    { accion: meta, peso: 0.5 },
    { accion: aapl, peso: 0.5 },
  ]);
  portafolio.agregarAcciones(meta, 10);
  portafolio.agregarAcciones(aapl, 10);
  assert.deepEqual(portafolio.rebalance(), []);

  meta.actualizarPrecio(200); // META vale 2000 y AAPL 1000
  const ordenes = portafolio.rebalance();

  // Total 3000, o sea 1500 cada una: vendo 2.5 META y compro 5 AAPL.
  assert.equal(ordenes[0].simbolo, 'META');
  assert.equal(ordenes[0].tipo, 'VENTA');
  casiIgual(ordenes[0].acciones, 2.5);
  assert.equal(ordenes[1].simbolo, 'AAPL');
  assert.equal(ordenes[1].tipo, 'COMPRA');
  casiIgual(ordenes[1].acciones, 5);
});

test('vende todo lo que no está en la asignación', () => {
  const meta = new Stock('META', 50);
  const tsla = new Stock('TSLA', 25);
  const portafolio = new Portfolio([{ accion: meta, peso: 1 }]);
  portafolio.agregarAcciones(tsla, 4); // 100 en TSLA y nada en META

  assert.deepEqual(portafolio.rebalance(), [
    { simbolo: 'TSLA', tipo: 'VENTA', acciones: 4, precio: 25, monto: 100 },
    { simbolo: 'META', tipo: 'COMPRA', acciones: 2, precio: 50, monto: 100 },
  ]);
});

test('lo que vendo paga lo que compro y queda balanceado', () => {
  const a = new Stock('AAA', 13.37);
  const b = new Stock('BBB', 271.9);
  const c = new Stock('CCC', 0.83);
  const d = new Stock('DDD', 42);
  const portafolio = new Portfolio([
    { accion: a, peso: 0.25 },
    { accion: b, peso: 0.35 },
    { accion: c, peso: 0.4 },
  ]);
  portafolio.agregarAcciones(a, 120);
  portafolio.agregarAcciones(b, 3);
  portafolio.agregarAcciones(d, 7);
  const totalAntes = portafolio.valorTotal();

  const ordenes = portafolio.rebalance();
  casiIgual(sumar(ordenes, 'COMPRA'), sumar(ordenes, 'VENTA'), 0.05);

  portafolio.ejecutarOrdenes(ordenes);
  casiIgual(portafolio.valorTotal(), totalAntes, 0.01);
  const pesos = portafolio.pesosActuales();
  casiIgual(pesos.get('AAA')!, 0.25, 1e-4);
  casiIgual(pesos.get('BBB')!, 0.35, 1e-4);
  casiIgual(pesos.get('CCC')!, 0.4, 1e-4);
  assert.equal(pesos.has('DDD'), false);
});

test('montoMinimo ignora diferencias chicas', () => {
  const meta = new Stock('META', 100);
  const aapl = new Stock('AAPL', 100);
  const portafolio = new Portfolio([
    { accion: meta, peso: 0.5 },
    { accion: aapl, peso: 0.5 },
  ]);
  portafolio.agregarAcciones(meta, 10.01);
  portafolio.agregarAcciones(aapl, 9.99);

  assert.equal(portafolio.rebalance().length, 2);
  assert.deepEqual(portafolio.rebalance(5), []);
});

test('portafolio vacío no genera órdenes', () => {
  const portafolio = new Portfolio([{ accion: new Stock('META', 10), peso: 1 }]);
  assert.deepEqual(portafolio.rebalance(), []);
});

test('validaciones', () => {
  const meta = new Stock('META', 10);
  const aapl = new Stock('AAPL', 10);

  assert.throws(() => new Stock('META', 0));
  assert.throws(() => new Portfolio([{ accion: meta, peso: 0.5 }]), /sumar 1/);
  assert.throws(() => new Portfolio([{ accion: meta, peso: -0.5 }, { accion: aapl, peso: 1.5 }]));
  assert.throws(() => new Portfolio([{ accion: meta, peso: 1 }]).agregarAcciones(meta, -1));
});
