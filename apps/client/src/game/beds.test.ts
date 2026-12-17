import { describe, expect, it } from 'vitest';
import { sameTile, type Direction, type PlacedFurniture, type Tile } from '@inquilinos/shared';
import { bedExit, bedTiles, isBed, pathFromBed, pathToBed } from './beds';

/** Sala 6×6 vazia, com tiles ocupados (os móveis) e, se quiser, paredes entre tiles. */
function room(blocked: Tile[], walls: [Tile, Tile][] = []) {
  const isWalkable = (t: Tile) =>
    t.x >= 0 && t.y >= 0 && t.x < 6 && t.y < 6 && !blocked.some((b) => sameTile(b, t));
  const canStep = (a: Tile, b: Tile) =>
    !walls.some(
      ([p, q]) => (sameTile(p, a) && sameTile(q, b)) || (sameTile(p, b) && sameTile(q, a)),
    );
  return { isWalkable, canStep };
}

const bed = (x: number, y: number, direction: Direction): PlacedFurniture => ({
  id: 'b',
  type: 'cama-f1-3',
  x,
  y,
  direction,
});

describe('deitar', () => {
  it('a cama é para deitar; o sofá e a cama em cima de algo, não', () => {
    expect(isBed(bed(0, 0, 0))).toBe(true);
    expect(isBed({ ...bed(0, 0, 0), type: 'sofa-f1-1' })).toBe(false);
    expect(isBed({ ...bed(0, 0, 0), on: 'm' })).toBe(false);
  });

  it('a cabeceira fica no tile de trás da cama, nas 4 direções', () => {
    expect(bedTiles(bed(2, 2, 0))).toEqual({ head: { x: 2, y: 2 }, foot: { x: 2, y: 3 } });
    expect(bedTiles(bed(2, 2, 1))).toEqual({ head: { x: 2, y: 2 }, foot: { x: 3, y: 2 } });
    expect(bedTiles(bed(2, 2, 2))).toEqual({ head: { x: 2, y: 3 }, foot: { x: 2, y: 2 } });
    expect(bedTiles(bed(2, 2, 3))).toEqual({ head: { x: 3, y: 2 }, foot: { x: 2, y: 2 } });
  });

  // Cama na direção 0 em (2, 2) e (2, 3): cabeceira em (2, 2), pés em (2, 3).
  const head = { x: 2, y: 2 };
  const foot = { x: 2, y: 3 };

  it('entra pelo lado da cabeceira mais perto e termina com a cabeça no travesseiro', () => {
    const { isWalkable, canStep } = room([head, foot]);
    expect(pathToBed({ x: 0, y: 2 }, head, 0, isWalkable, canStep)).toEqual([{ x: 1, y: 2 }, head]);
    expect(pathToBed({ x: 5, y: 2 }, head, 0, isWalkable, canStep)?.slice(-2)).toEqual([
      { x: 3, y: 2 },
      head,
    ]);
    expect(pathToBed(head, head, 0, isWalkable, canStep)).toEqual([]);
  });

  it('com a cabeceira entre móveis, entra pelo lado dos pés; depois, pela ponta', () => {
    const nightstands = [
      { x: 1, y: 2 },
      { x: 3, y: 2 },
    ];
    const sides = room([head, foot, ...nightstands]);
    expect(pathToBed({ x: 0, y: 3 }, head, 0, sides.isWalkable, sides.canStep)).toEqual([
      { x: 1, y: 3 },
      foot,
      head,
    ]);
    const boxed = room([head, foot, ...nightstands, { x: 1, y: 3 }, { x: 3, y: 3 }]);
    const path = pathToBed({ x: 0, y: 5 }, head, 0, boxed.isWalkable, boxed.canStep);
    expect(path?.slice(-3)).toEqual([{ x: 2, y: 4 }, foot, head]);
  });

  it('nunca entra por cima da cabeceira nem através de parede', () => {
    const behind = { x: 2, y: 1 };
    const closed = room([
      head,
      foot,
      { x: 1, y: 2 },
      { x: 3, y: 2 },
      { x: 1, y: 3 },
      { x: 3, y: 3 },
    ]);
    const walled = room(
      [head, foot, { x: 1, y: 2 }, { x: 3, y: 2 }, { x: 1, y: 3 }, { x: 3, y: 3 }],
      [[foot, { x: 2, y: 4 }]],
    );
    expect(closed.isWalkable(behind)).toBe(true);
    expect(pathToBed({ x: 2, y: 0 }, head, 0, closed.isWalkable, closed.canStep)?.at(-3)).toEqual({
      x: 2,
      y: 4,
    });
    expect(pathToBed({ x: 2, y: 0 }, head, 0, walled.isWalkable, walled.canStep)).toBeNull();
  });

  it('levanta para o lado da cabeceira; com ele ocupado, desce pelos pés', () => {
    const free = room([head, foot]);
    expect(bedExit(head, 0, free.isWalkable, free.canStep)).toEqual([{ x: 3, y: 2 }]);
    const sides = room([head, foot, { x: 1, y: 2 }, { x: 3, y: 2 }]);
    expect(bedExit(head, 0, sides.isWalkable, sides.canStep)).toEqual([foot, { x: 3, y: 3 }]);
    const stuck = room([
      head,
      foot,
      { x: 1, y: 2 },
      { x: 3, y: 2 },
      { x: 1, y: 3 },
      { x: 3, y: 3 },
      { x: 2, y: 4 },
    ]);
    expect(bedExit(head, 0, stuck.isWalkable, stuck.canStep)).toBeNull();
  });

  it('deitado, sai pelo lado que dá o caminho mais curto até o toque', () => {
    const { isWalkable, canStep } = room([head, foot]);
    expect(pathFromBed(head, 0, { x: 0, y: 2 }, isWalkable, canStep)).toEqual([
      { x: 1, y: 2 },
      { x: 0, y: 2 },
    ]);
    expect(pathFromBed(head, 0, { x: 2, y: 5 }, isWalkable, canStep)).toEqual([
      foot,
      { x: 2, y: 4 },
      { x: 2, y: 5 },
    ]);
    const stuck = room([
      head,
      foot,
      { x: 1, y: 2 },
      { x: 3, y: 2 },
      { x: 1, y: 3 },
      { x: 3, y: 3 },
      { x: 2, y: 4 },
    ]);
    expect(pathFromBed(head, 0, { x: 0, y: 0 }, stuck.isWalkable, stuck.canStep)).toBeNull();
  });
});
