import { describe, expect, it } from 'vitest';
import {
  blockedTiles,
  canPlace,
  findFreeSpot,
  putFurniture,
  sanitizeLayout,
  storeFurniture,
  type RoomLayout,
} from './layout';
import type { Direction } from './furniture';
import { createRoom } from './room';

const room = createRoom(6, 8);
const bed = (id: string, x: number, y: number, direction: Direction = 0) => ({
  id,
  type: 'cama-f1-3',
  x,
  y,
  direction,
});

/** Tapete 2×3: de x a x+1 e de y a y+2 (girado, 3×2). */
const rug = (id: string, x: number, y: number, direction: Direction = 0) => ({
  id,
  type: 'tapete-f1-3',
  x,
  y,
  direction,
});

describe('layout dos móveis', () => {
  it('não deixa sair da sala nem encostar em outro móvel', () => {
    const placed = [bed('a', 4, 0)]; // (4,0) e (4,1)
    expect(canPlace(room, placed, bed('b', 3, 0))).toBe(true);
    expect(canPlace(room, placed, bed('b', 4, 1))).toBe(false);
    expect(canPlace(room, placed, bed('b', 3, 1, 1))).toBe(false); // (3,1) e (4,1)
    expect(canPlace(room, placed, bed('b', 5, 7))).toBe(false); // (5,8) fora
    expect(canPlace(room, placed, bed('b', 5, 6))).toBe(true);
    // Ele mesmo não atrapalha: dá para girar no lugar.
    expect(canPlace(room, placed, bed('a', 4, 0, 1))).toBe(true); // (4,0) e (5,0)
    expect(canPlace(room, placed, bed('a', 5, 0, 1))).toBe(false); // (6,0) fora
  });

  it('tapete fica no piso: embaixo dos objetos, nunca em cima de outro tapete', () => {
    const withRug = [rug('t', 0, 0)];
    expect(canPlace(room, withRug, bed('a', 0, 0))).toBe(true); // cama em cima do tapete
    expect(canPlace(room, [bed('a', 1, 1)], rug('t', 0, 0))).toBe(true); // tapete embaixo da cama
    expect(canPlace(room, withRug, rug('u', 1, 2))).toBe(false); // encosta no outro tapete
    expect(canPlace(room, withRug, rug('u', 2, 0, 1))).toBe(true); // (2..4, 0..1)
    expect(canPlace(room, withRug, rug('u', 4, 0, 1))).toBe(false); // (6,0) fora
    // O avatar passa por cima do tapete, não da cama.
    expect(blockedTiles([rug('t', 0, 0), bed('a', 1, 1)])).toEqual([
      { x: 1, y: 1 },
      { x: 1, y: 2 },
    ]);
    // Layout salvo com cama em cima de tapete continua valendo.
    const data = { placed: [bed('a', 1, 1), rug('t', 0, 0), rug('u', 0, 2)], stored: [] };
    expect(sanitizeLayout(room, data)).toEqual({
      placed: [bed('a', 1, 1), rug('t', 0, 0)],
      stored: [{ id: 'u', type: 'tapete-f1-3' }],
    });
  });

  it('coloca, move, gira e guarda', () => {
    let layout: RoomLayout | null = { placed: [], stored: [{ id: 'a', type: 'cama-f1-3' }] };
    layout = putFurniture(room, layout, { id: 'a', x: 0, y: 0, direction: 0 });
    expect(layout).toEqual({ placed: [bed('a', 0, 0)], stored: [] });
    layout = putFurniture(room, layout!, { id: 'a', x: 2, y: 3, direction: 1 });
    expect(layout!.placed).toEqual([bed('a', 2, 3, 1)]);
    layout = storeFurniture(layout!, 'a');
    expect(layout).toEqual({ placed: [], stored: [{ id: 'a', type: 'cama-f1-3' }] });
  });

  it('recusa mudança inválida', () => {
    const layout: RoomLayout = { placed: [bed('a', 0, 0), bed('b', 2, 0)], stored: [] };
    expect(putFurniture(room, layout, { id: 'b', x: 0, y: 1, direction: 0 })).toBeNull();
    expect(putFurniture(room, layout, { id: 'x', x: 4, y: 4, direction: 0 })).toBeNull();
    // de costas ocupa os mesmos tiles; direção que não existe é recusada
    expect(putFurniture(room, layout, { id: 'a', x: 2, y: 3, direction: 2 })).not.toBeNull();
    const bad = { id: 'a', x: 2, y: 3, direction: 4 as Direction };
    expect(putFurniture(room, layout, bad)).toBeNull();
    expect(storeFurniture(layout, 'x')).toBeNull();
  });

  it('acha o lugar livre mais perto', () => {
    const placed = [bed('a', 2, 3)]; // (2,3) e (2,4)
    const item = { id: 'b', type: 'cama-f1-3', direction: 0 as const };
    expect(findFreeSpot(room, placed, item, { x: 2, y: 3 })).toEqual({ x: 1, y: 3 });
    // Com o avatar em (1,4), o lado esquerdo não serve.
    const free = (t: { x: number; y: number }) => !(t.x === 1 && t.y === 4);
    expect(findFreeSpot(room, placed, item, { x: 2, y: 3 }, free)).toEqual({ x: 3, y: 3 });
    const tiny = createRoom(1, 1);
    expect(findFreeSpot(tiny, [], item, { x: 0, y: 0 })).toBeNull();
  });

  it('arruma layout salvo inválido', () => {
    const data = {
      placed: [
        bed('a', 4, 0),
        bed('b', 4, 1), // encosta na 'a': vai para guardados
        bed('a', 0, 0), // id repetido
        { id: 'c', type: 'nave', x: 0, y: 0, direction: 0 }, // tipo desconhecido
        { id: 'd', type: 'cama-f1-3', x: 1.5, y: 0, direction: 0 }, // posição inválida
        bed('f', 0, 0, 3), // de costas girada: vale
        { id: 'g', type: 'cama-f1-3', x: 0, y: 3, direction: 4 }, // direção inválida
      ],
      stored: [{ id: 'e', type: 'cama-f1-3' }, { id: 'e', type: 'cama-f1-3' }, 'lixo'],
    };
    expect(sanitizeLayout(room, data)).toEqual({
      placed: [bed('a', 4, 0), bed('f', 0, 0, 3)],
      stored: [
        { id: 'b', type: 'cama-f1-3' },
        { id: 'd', type: 'cama-f1-3' },
        { id: 'g', type: 'cama-f1-3' },
        { id: 'e', type: 'cama-f1-3' },
      ],
    });
    expect(sanitizeLayout(room, 'lixo')).toEqual({ placed: [], stored: [] });
  });
});
