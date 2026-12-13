import { describe, expect, it } from 'vitest';
import { START_MONEY } from './economy';
import { NO_FINISHES, setWall } from './finishes';
import {
  closedTiles,
  homeEstimate,
  isValidPlan,
  planData,
  renovateHome,
  sanitizePlan,
  setInnerWall,
  workEstimate,
  WORK_PRICES,
} from './plan';
import { createPlan, edgeKind, KITNET, type Edge, type Room } from './room';

const wallet = { money: START_MONEY, paid: {} };
const edge = (x: number, y: number, direction: 0 | 1): Edge => ({ x, y, direction });
/** Sala 3×3 com a entrada na parede da esquerda, em (0,1). */
const open3 = createPlan({ rows: ['SSS', 'SSS', 'SSS'], openings: [edge(0, 1, 1)] });

describe('levantar e derrubar parede de dentro', () => {
  it('levanta numa borda de dentro e derruba de volta', () => {
    const built = setInnerWall(open3, edge(1, 1, 0), true)!;
    expect(edgeKind(built, edge(1, 1, 0))).toBe('wall');
    expect(setInnerWall(built, edge(1, 1, 0), true)).toBe(built); // já tem
    const down = setInnerWall(built, edge(1, 1, 0), false)!;
    expect(edgeKind(down, edge(1, 1, 0))).toBe('none');
  });

  it('não mexe nas paredes de fora nem fora da casa', () => {
    expect(setInnerWall(open3, edge(1, 0, 0), true)).toBeNull();
    expect(setInnerWall(open3, edge(0, 1, 1), false)).toBeNull(); // a entrada
    expect(setInnerWall(open3, edge(3, 1, 1), true)).toBeNull();
  });

  it('derrubar leva o vão junto', () => {
    // A porta do banheiro da kitnet.
    const down = setInnerWall(KITNET, edge(5, 3, 0), false)!;
    expect(edgeKind(down, edge(5, 3, 0))).toBe('none');
    expect(down.openings).toHaveLength(KITNET.openings.length - 1);
  });

  it('o orçamento conta os metros levantados e derrubados', () => {
    let room: Room = setInnerWall(KITNET, edge(0, 4, 0), false)!;
    room = setInnerWall(room, edge(1, 4, 0), false)!;
    room = setInnerWall(room, edge(2, 6, 0), true)!;
    expect(workEstimate(KITNET, room)).toEqual({
      built: 1,
      demolished: 2,
      cost: WORK_PRICES.build + 2 * WORK_PRICES.demolish,
    });
    // Desfazer no mesmo rascunho não custa.
    expect(workEstimate(KITNET, KITNET).cost).toBe(0);
  });
});

describe('a planta vale', () => {
  it('todo cômodo tem caminho até a entrada', () => {
    expect(isValidPlan(KITNET)).toBe(true);
    expect(closedTiles(KITNET)).toEqual([]);
    // Fechando o canto (2,2) com duas paredes.
    let room = setInnerWall(open3, edge(2, 2, 0), true)!;
    room = setInnerWall(room, edge(2, 2, 1), true)!;
    expect(closedTiles(room)).toEqual([{ x: 2, y: 2 }]);
    expect(isValidPlan(room)).toBe(false);
  });

  it('sem entrada, ou com duas, não vale', () => {
    expect(isValidPlan(createPlan({ rows: ['SS'] }))).toBe(false);
    const two = createPlan({ rows: ['SS'], openings: [edge(0, 0, 0), edge(1, 0, 0)] });
    expect(isValidPlan(two)).toBe(false);
  });
});

describe('planta salva', () => {
  it('volta igual', () => {
    const room = setInnerWall(KITNET, edge(2, 6, 0), true)!;
    const saved = JSON.parse(JSON.stringify(planData(room)));
    const read = sanitizePlan(KITNET, saved);
    expect(read.walls).toHaveLength(room.walls.length);
    expect(edgeKind(read, edge(2, 6, 0))).toBe('wall');
    expect(edgeKind(read, edge(5, 3, 0))).toBe('opening');
  });

  it('joga fora o que não serve e volta à planta do começo se não vale', () => {
    const read = sanitizePlan(open3, {
      walls: ['1,1,0', '1,0,0', 'lixo', 7, '9,9,1'],
      openings: ['0,1,1', '2,2,0', '1,1,0', '1,1,0'],
    });
    expect(read.walls).toEqual([edge(1, 1, 0)]);
    expect(read.openings).toEqual([edge(0, 1, 1), edge(1, 1, 0)]);
    // Sem a entrada: volta à base.
    expect(sanitizePlan(open3, { walls: [], openings: [] })).toBe(open3);
    expect(sanitizePlan(open3, 'lixo')).toBe(open3);
  });
});

describe('reforma com obra', () => {
  it('soma a obra aos acabamentos, e a pintura da parede derrubada sai sem contar', () => {
    const painted = setWall(KITNET, NO_FINISHES, edge(0, 4, 0), 'parede-f1-3')!;
    const before = { room: KITNET, finishes: painted };
    const room = setInnerWall(KITNET, edge(0, 4, 0), false)!;
    const after = { room, finishes: painted };
    expect(homeEstimate(before, after)).toMatchObject({
      demolished: 1,
      built: 0,
      removed: 0,
      cost: WORK_PRICES.demolish,
    });
    const done = renovateHome(wallet, before, after)!;
    expect(done.cost).toBe(WORK_PRICES.demolish);
    expect(done.wallet.money).toBe(START_MONEY - WORK_PRICES.demolish);
    expect(done.home.finishes.walls).toEqual({});
  });

  it('recusa planta que não vale e dinheiro que não dá', () => {
    let closed = setInnerWall(open3, edge(2, 2, 0), true)!;
    closed = setInnerWall(closed, edge(2, 2, 1), true)!;
    const before = { room: open3, finishes: NO_FINISHES };
    expect(renovateHome(wallet, before, { room: closed, finishes: NO_FINISHES })).toBeNull();
    const wall = setInnerWall(open3, edge(1, 1, 0), true)!;
    const broke = { money: 10, paid: {} };
    expect(renovateHome(broke, before, { room: wall, finishes: NO_FINISHES })).toBeNull();
  });
});
