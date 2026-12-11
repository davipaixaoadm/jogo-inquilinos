import { describe, expect, it } from 'vitest';
import { START_MONEY } from './economy';
import {
  FINISH_TYPES,
  finishType,
  floorAt,
  NO_FINISHES,
  renovate,
  renovationEstimate,
  sanitizeFinishes,
  setFloor,
} from './finishes';
import { createRoom } from './room';

const room = createRoom(6, 8);
const paint = (tiles: [number, number][], id: string | null, from = NO_FINISHES) =>
  tiles.reduce((f, [x, y]) => setFloor(room, f, { x, y }, id)!, from);

describe('catálogo de pisos', () => {
  it('tem piso comum e de banheiro, cada um de 1 a 5 estrelas, mais caro a cada nível', () => {
    for (const slug of ['piso', 'piso-banheiro']) {
      const levels = [1, 2, 3, 4, 5].map((s) => finishType(`${slug}-f1-${s}`));
      expect(levels.map((t) => t.stars)).toEqual([1, 2, 3, 4, 5]);
      expect(levels.every((t) => t.kind === 'piso')).toBe(true);
      const prices = levels.map((t) => t.price);
      expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    }
    expect(finishType('piso-banheiro-f1-3').use).toBe('banheiro');
    expect(Object.keys(FINISH_TYPES)).toHaveLength(10);
    expect(() => finishType('piso-f1-9')).toThrow();
  });
});

describe('reforma do piso', () => {
  it('põe e tira o piso de um tile; o resto continua no cimento', () => {
    const one = paint([[2, 3]], 'piso-f1-3');
    expect(floorAt(one, { x: 2, y: 3 })).toBe('piso-f1-3');
    expect(floorAt(one, { x: 3, y: 3 })).toBeNull();
    expect(floorAt(paint([[2, 3]], null, one), { x: 2, y: 3 })).toBeNull();
    // Nada muda: devolve o mesmo objeto.
    expect(setFloor(room, one, { x: 2, y: 3 }, 'piso-f1-3')).toBe(one);
  });

  it('não põe fora da sala nem item que não é piso', () => {
    expect(setFloor(room, NO_FINISHES, { x: 6, y: 0 }, 'piso-f1-1')).toBeNull();
    expect(setFloor(room, NO_FINISHES, { x: 0, y: 0 }, 'cama-f1-1')).toBeNull();
  });

  it('o orçamento conta os m² que ganham um piso novo', () => {
    const before = paint([[0, 0]], 'piso-f1-2');
    const after = paint(
      [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      'piso-f1-3',
      before,
    );
    expect(renovationEstimate(before, after)).toEqual({ area: 3, cost: 3 * 60, removed: 0 });
    // Voltar ao cimento não custa; pôr de novo o que já estava também não.
    expect(renovationEstimate(before, paint([[0, 0]], null, before))).toEqual({
      area: 0,
      cost: 0,
      removed: 1,
    });
    const back = paint([[0, 0]], 'piso-f1-2', paint([[0, 0]], 'piso-f1-5', before));
    expect(renovationEstimate(before, back)).toEqual({ area: 0, cost: 0, removed: 0 });
  });

  it('concluir paga tudo de uma vez; sem dinheiro, não conclui', () => {
    const after = paint(
      [
        [0, 0],
        [0, 1],
      ],
      'piso-banheiro-f1-5',
    );
    const done = renovate({ money: START_MONEY, paid: {} }, NO_FINISHES, after)!;
    expect(done.cost).toBe(600);
    expect(done.wallet.money).toBe(START_MONEY - 600);
    expect(done.finishes).toBe(after);
    expect(renovate({ money: 599, paid: {} }, NO_FINISHES, after)).toBeNull();
  });

  it('o salvo só guarda piso de verdade em tile da sala', () => {
    const saved = sanitizeFinishes(room, {
      floors: {
        '1,1': 'piso-f1-4',
        '9,9': 'piso-f1-4',
        '2,2': 'sofa-f1-1',
        x: 'piso-f1-1',
        '3,3': 7,
      },
    });
    expect(saved).toEqual({ floors: { '1,1': 'piso-f1-4' } });
    expect(sanitizeFinishes(room, null)).toEqual(NO_FINISHES);
  });
});
