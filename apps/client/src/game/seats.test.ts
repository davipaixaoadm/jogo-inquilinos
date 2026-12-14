import { describe, expect, it } from 'vitest';
import { sameTile, type Direction, type PlacedFurniture, type Tile } from '@inquilinos/shared';
import { depthOrder } from './depth';
import { furnitureBox } from './furniture';
import { tileToWorld } from './iso';
import {
  facesAway,
  isSeat,
  pathToSeat,
  seatExit,
  seatFacing,
  seatTileNear,
  seatedBox,
} from './seats';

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

const chair = { x: 2, y: 2 };

describe('sentar', () => {
  it('cadeira e sofá são assentos; a mesa não', () => {
    const at = (type: string): PlacedFurniture => ({ id: 'a', type, x: 0, y: 0, direction: 0 });
    expect(isSeat(at('cadeira-f1-1'))).toBe(true);
    expect(isSeat(at('sofa-f1-5'))).toBe(true);
    expect(isSeat(at('mesa-f1-1'))).toBe(false);
  });

  it('o assento olha para +y na direção 0 e gira com o móvel', () => {
    expect(([0, 1, 2, 3] as Direction[]).map(seatFacing)).toEqual([
      { x: 0, y: 1 },
      { x: 1, y: 0 },
      { x: 0, y: -1 },
      { x: -1, y: 0 },
    ]);
  });

  it('entra pela frente e termina no tile do assento', () => {
    const { isWalkable, canStep } = room([chair]);
    const path = pathToSeat({ x: 2, y: 5 }, chair, 0, isWalkable, canStep);
    expect(path?.slice(-2)).toEqual([{ x: 2, y: 3 }, chair]);
    const turned = pathToSeat({ x: 5, y: 2 }, chair, 1, isWalkable, canStep);
    expect(turned?.slice(-2)).toEqual([{ x: 3, y: 2 }, chair]);
  });

  it('com a frente ocupada (a mesa), entra pelo lado mais perto; depois, por trás', () => {
    const table = { x: 2, y: 3 };
    const { isWalkable, canStep } = room([chair, table]);
    expect(pathToSeat({ x: 0, y: 2 }, chair, 0, isWalkable, canStep)).toEqual([
      { x: 1, y: 2 },
      chair,
    ]);
    expect(pathToSeat({ x: 5, y: 2 }, chair, 0, isWalkable, canStep)?.slice(-2)).toEqual([
      { x: 3, y: 2 },
      chair,
    ]);
    const boxed = room([chair, table, { x: 1, y: 2 }, { x: 3, y: 2 }]);
    const path = pathToSeat({ x: 5, y: 5 }, chair, 0, boxed.isWalkable, boxed.canStep);
    expect(path?.slice(-2)).toEqual([{ x: 2, y: 1 }, chair]);
  });

  it('não entra através de parede; sem entrada, não senta; já sentado, não anda', () => {
    const front = { x: 2, y: 3 };
    const walled = room([chair], [[chair, front]]);
    const path = pathToSeat({ x: 2, y: 5 }, chair, 0, walled.isWalkable, walled.canStep);
    expect(sameTile(path!.at(-2)!, front)).toBe(false);
    const around = [chair, front, { x: 1, y: 2 }, { x: 3, y: 2 }, { x: 2, y: 1 }];
    const closed = room(around.filter((t) => t !== chair).concat(chair));
    expect(pathToSeat({ x: 5, y: 5 }, chair, 0, closed.isWalkable, closed.canStep)).toBeNull();
    expect(pathToSeat(chair, chair, 0, closed.isWalkable, closed.canStep)).toEqual([]);
  });

  it('levanta para a frente; com ela ocupada, para o lado', () => {
    const free = room([chair]);
    expect(seatExit(chair, 2, free.isWalkable, free.canStep)).toEqual({ x: 2, y: 1 });
    const table = room([chair, { x: 2, y: 1 }]);
    expect(seatExit(chair, 2, table.isWalkable, table.canStep)).toEqual({ x: 1, y: 2 });
  });

  it('no sofá, senta no lugar mais perto do toque', () => {
    const sofa: PlacedFurniture = { id: 's', type: 'sofa-f1-3', x: 1, y: 3, direction: 0 };
    const right = tileToWorld({ x: 2, y: 3 });
    expect(seatTileNear(sofa, { x: right.x + 4, y: right.y - 20 }, 18)).toEqual({ x: 2, y: 3 });
    const left = tileToWorld({ x: 1, y: 3 });
    expect(seatTileNear(sofa, { x: left.x, y: left.y - 18 }, 18)).toEqual({ x: 1, y: 3 });
  });

  it('fica na frente do assento nas 4 direções (de costas, o encosto vai por cima depois)', () => {
    const order = (direction: Direction, others: PlacedFurniture[] = []) => {
      const seat: PlacedFurniture = { id: 'c', type: 'cadeira-f1-3', ...chair, direction };
      const items = [seat, ...others];
      const ids = [...items.map((i) => i.id), 'avatar'];
      const boxes = [...items.map(furnitureBox), seatedBox(chair, direction)];
      return depthOrder(boxes).map((i) => ids[i]);
    };
    expect(order(0)).toEqual(['c', 'avatar']);
    expect(order(1)).toEqual(['c', 'avatar']);
    expect(order(2)).toEqual(['c', 'avatar']);
    expect(order(3)).toEqual(['c', 'avatar']);
    expect(([0, 1, 2, 3] as Direction[]).map(facesAway)).toEqual([false, false, true, true]);
    // A mesa do lado da câmera tampa o avatar; a do outro lado fica atrás dele.
    const table = (x: number, y: number): PlacedFurniture => ({
      id: 'm',
      type: 'mesa-f1-3',
      x,
      y,
      direction: 0,
    });
    expect(order(0, [table(2, 3)])).toEqual(['c', 'avatar', 'm']);
    expect(order(2, [table(2, 1)])).toEqual(['m', 'c', 'avatar']);
    expect(order(2, [table(2, 3)])).toEqual(['c', 'avatar', 'm']);
    expect(order(3, [table(3, 2)])).toEqual(['c', 'avatar', 'm']);
  });

  it('no sofá de 2 lugares, fica na frente do sofá inteiro, nos 2 lugares', () => {
    for (const [direction, tiles] of [
      [
        0,
        [
          { x: 2, y: 2 },
          { x: 3, y: 2 },
        ],
      ],
      [
        1,
        [
          { x: 2, y: 2 },
          { x: 2, y: 3 },
        ],
      ],
      [
        2,
        [
          { x: 2, y: 2 },
          { x: 3, y: 2 },
        ],
      ],
      [
        3,
        [
          { x: 2, y: 2 },
          { x: 2, y: 3 },
        ],
      ],
    ] as const) {
      const sofa: PlacedFurniture = { id: 's', type: 'sofa-f1-3', x: 2, y: 2, direction };
      for (const tile of tiles) {
        expect(depthOrder([seatedBox(tile, direction), furnitureBox(sofa)])).toEqual([1, 0]);
      }
    }
  });
});
