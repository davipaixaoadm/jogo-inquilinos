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
  setWall,
  wallAt,
} from './finishes';
import { createRoom, KITNET } from './room';

const room = createRoom(6, 8);
const paint = (tiles: [number, number][], id: string | null, from = NO_FINISHES) =>
  tiles.reduce((f, [x, y]) => setFloor(room, f, { x, y }, id)!, from);

describe('catálogo de pisos e paredes', () => {
  it('tem piso e parede, comum e de banheiro, cada um de 1 a 5 estrelas, mais caro a cada nível', () => {
    for (const slug of ['piso', 'piso-banheiro', 'parede', 'parede-banheiro']) {
      const levels = [1, 2, 3, 4, 5].map((s) => finishType(`${slug}-f1-${s}`));
      expect(levels.map((t) => t.stars)).toEqual([1, 2, 3, 4, 5]);
      expect(levels.every((t) => t.kind === (slug.startsWith('piso') ? 'piso' : 'parede'))).toBe(
        true,
      );
      const prices = levels.map((t) => t.price);
      expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    }
    expect(finishType('piso-banheiro-f1-3').use).toBe('banheiro');
    expect(Object.keys(FINISH_TYPES)).toHaveLength(20);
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
    expect(renovationEstimate(before, after)).toEqual({
      area: 3,
      walls: 0,
      cost: 3 * 60,
      removed: 0,
    });
    // Voltar ao cimento não custa; pôr de novo o que já estava também não.
    expect(renovationEstimate(before, paint([[0, 0]], null, before))).toEqual({
      area: 0,
      walls: 0,
      cost: 0,
      removed: 1,
    });
    const back = paint([[0, 0]], 'piso-f1-2', paint([[0, 0]], 'piso-f1-5', before));
    expect(renovationEstimate(before, back)).toEqual({ area: 0, walls: 0, cost: 0, removed: 0 });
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
    expect(saved).toEqual({ floors: { '1,1': 'piso-f1-4' }, walls: {} });
    expect(sanitizeFinishes(room, null)).toEqual(NO_FINISHES);
  });
});

describe('reforma da parede', () => {
  const kitnet = (edges: [number, number, 0 | 1][], id: string | null, from = NO_FINISHES) =>
    edges.reduce((f, [x, y, direction]) => setWall(KITNET, f, { x, y, direction }, id)!, from);

  it('põe e tira a parede de um trecho, de fora ou de dentro', () => {
    const one = kitnet([[5, 0, 0]], 'parede-f1-4');
    expect(wallAt(one, { x: 5, y: 0, direction: 0 })).toBe('parede-f1-4');
    expect(wallAt(one, { x: 0, y: 5, direction: 1 })).toBeNull();
    // A parede do quarto, vista da sala (2,4), e o trecho com o vão da porta do banheiro.
    const inside = kitnet(
      [
        [2, 4, 0],
        [5, 3, 0],
      ],
      'parede-banheiro-f1-2',
      one,
    );
    expect(inside.walls).toEqual({
      '5,0,0': 'parede-f1-4',
      '2,4,0': 'parede-banheiro-f1-2',
      '5,3,0': 'parede-banheiro-f1-2',
    });
    expect(setWall(KITNET, inside, { x: 5, y: 0, direction: 0 }, 'parede-f1-4')).toBe(inside);
    expect(wallAt(kitnet([[5, 0, 0]], null, inside), { x: 5, y: 0, direction: 0 })).toBeNull();
  });

  it('não põe onde não tem parede, nem piso na parede (nem parede no chão)', () => {
    const wall = (x: number, y: number, direction: 0 | 1, id = 'parede-f1-1') =>
      setWall(KITNET, NO_FINISHES, { x, y, direction }, id);
    expect(wall(10, 0, 0)).toBeNull(); // fora da sala
    expect(wall(1, 1, 0)).toBeNull(); // dentro do quarto
    expect(wall(7, 5, 0)).toBeNull(); // cozinha aberta para a sala
    expect(wall(0, 6, 1)).not.toBeNull();
    expect(wall(0, 0, 0, 'piso-f1-1')).toBeNull();
    expect(setFloor(KITNET, NO_FINISHES, { x: 0, y: 0 }, 'parede-f1-1')).toBeNull();
  });

  it('o orçamento soma o piso e a parede, cada um pelo preço dele', () => {
    const before = kitnet([[0, 0, 1]], 'parede-f1-2');
    let after = setFloor(KITNET, before, { x: 0, y: 0 }, 'piso-f1-1')!;
    after = kitnet([[0, 0, 0]], 'parede-banheiro-f1-5', after);
    after = kitnet([[0, 0, 1]], null, after);
    expect(renovationEstimate(before, after)).toEqual({
      area: 1,
      walls: 1,
      cost: 10 + 400,
      removed: 1,
    });
  });

  it('o salvo só guarda parede de verdade num trecho que existe, e lê o jeito antigo', () => {
    const saved = sanitizeFinishes(KITNET, {
      walls: {
        '2,4,0': 'parede-f1-3',
        '1,1,0': 'parede-f1-3',
        '0,2,1': 'piso-f1-1',
        '0:2': 'parede-f1-1',
        '1:6': 'parede-f1-2',
        '2:0': 'parede-f1-1',
      },
    });
    expect(saved).toEqual({
      floors: {},
      walls: { '2,4,0': 'parede-f1-3', '2,0,0': 'parede-f1-1', '0,6,1': 'parede-f1-2' },
    });
  });
});
