import { describe, expect, it } from 'vitest';
import {
  START_MONEY,
  buyFurniture,
  formatMoney,
  newFurnitureId,
  sanitizeWallet,
  sellFurniture,
  sellPrice,
  type Wallet,
} from './economy';
import { FURNITURE_TYPES, furnitureType } from './furniture';
import type { RoomLayout } from './layout';

const layout: RoomLayout = {
  placed: [{ id: 'movel-1', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }],
  stored: [{ id: 'movel-7', type: 'fogao-f1-2' }],
};
const wallet: Wallet = { money: 1000, paid: { 'movel-1': 600, 'movel-7': 401 } };

describe('economia', () => {
  it('todo item tem preço, e mais estrelas custam mais', () => {
    const types = Object.values(FURNITURE_TYPES);
    for (const type of types) {
      expect(Number.isSafeInteger(type.price) && type.price > 0).toBe(true);
      const better = types.find(
        (t) =>
          t.name === type.name &&
          t.manufacturer === type.manufacturer &&
          t.stars === type.stars + 1,
      );
      if (better) expect(better.price).toBeGreaterThan(type.price);
    }
  });

  it('compra: desconta o preço, guarda o móvel e anota quanto pagou', () => {
    const result = buyFurniture(layout, wallet, 'fogao-f1-3')!;
    expect(result.id).toBe('movel-8');
    expect(result.layout.stored).toEqual([...layout.stored, { id: 'movel-8', type: 'fogao-f1-3' }]);
    expect(result.layout.placed).toBe(layout.placed);
    expect(result.wallet).toEqual({
      money: 1000 - furnitureType('fogao-f1-3').price,
      paid: { ...wallet.paid, 'movel-8': furnitureType('fogao-f1-3').price },
    });
  });

  it('não compra sem dinheiro nem item que não existe', () => {
    expect(buyFurniture(layout, wallet, 'geladeira-f1-5')).toBeNull();
    expect(buyFurniture(layout, wallet, 'nave-espacial')).toBeNull();
    const exact = { ...wallet, money: furnitureType('cama-f1-4').price };
    expect(buyFurniture(layout, exact, 'cama-f1-4')!.wallet.money).toBe(0);
  });

  it('vende pela metade do que pagou (arredonda para baixo), da sala ou dos guardados', () => {
    expect(sellPrice(401)).toBe(200);
    const fromStore = sellFurniture(layout, wallet, 'movel-7')!;
    expect(fromStore.value).toBe(200);
    expect(fromStore.wallet).toEqual({ money: 1200, paid: { 'movel-1': 600 } });
    expect(fromStore.layout).toEqual({ placed: layout.placed, stored: [] });
    const fromRoom = sellFurniture(layout, wallet, 'movel-1')!;
    expect(fromRoom.value).toBe(300);
    expect(fromRoom.layout.placed).toEqual([]);
    expect(sellFurniture(layout, wallet, 'movel-99')).toBeNull();
  });

  it('vender o móvel guarda o que estava em cima dele', () => {
    const withLamp: RoomLayout = {
      placed: [
        { id: 'movel-1', type: 'mesa-cabeceira-f1-3', x: 0, y: 0, direction: 0 },
        { id: 'movel-2', type: 'abajur-f1-2', x: 0, y: 0, direction: 0, on: 'movel-1' },
      ],
      stored: [],
    };
    const sale = sellFurniture(withLamp, { money: 0, paid: { 'movel-1': 300 } }, 'movel-1')!;
    expect(sale.layout).toEqual({ placed: [], stored: [{ id: 'movel-2', type: 'abajur-f1-2' }] });
  });

  it('mostra o dinheiro com ponto de milhar', () => {
    expect(formatMoney(100_000)).toBe('$ 100.000');
    expect(formatMoney(70)).toBe('$ 70');
  });

  it('id novo vem depois do maior', () => {
    expect(newFurnitureId({ placed: [], stored: [] })).toBe('movel-1');
    expect(newFurnitureId(layout)).toBe('movel-8');
  });

  it('carteira salva: dinheiro inválido volta ao começo, preço que falta é o da loja', () => {
    expect(sanitizeWallet(layout, null)).toEqual({
      money: START_MONEY,
      paid: { 'movel-1': 600, 'movel-7': 400 },
    });
    expect(
      sanitizeWallet(layout, { money: 50, paid: { 'movel-1': 10, 'movel-7': -1, vendido: 9 } }),
    ).toEqual({ money: 50, paid: { 'movel-1': 10, 'movel-7': 400 } });
    expect(sanitizeWallet(layout, { money: 1.5 }).money).toBe(START_MONEY);
    expect(sanitizeWallet(layout, { money: -3 }).money).toBe(START_MONEY);
  });
});
