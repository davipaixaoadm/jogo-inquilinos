import { describe, expect, it } from 'vitest';
import { findPath, type IsWalkable } from './path';
import { createRoom, isInsideRoom, type Tile } from './room';

/** Sala desenhada em texto: `#` bloqueado, `.` livre. Linha = y, coluna = x. */
function grid(rows: string[]): IsWalkable {
  const room = createRoom(rows[0]!.length, rows.length);
  return (t: Tile) => isInsideRoom(room, t) && rows[t.y]![t.x] !== '#';
}

const isNeighbor = (a: Tile, b: Tile) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;

describe('findPath', () => {
  const open = grid(['....', '....', '....', '....']);

  it('fica vazio quando já está no destino', () => {
    expect(findPath({ x: 2, y: 2 }, { x: 2, y: 2 }, open)).toEqual([]);
  });

  it('na sala vazia, anda na diagonal e depois reto', () => {
    expect(findPath({ x: 0, y: 0 }, { x: 3, y: 3 }, open)).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 3 },
    ]);
    expect(findPath({ x: 0, y: 0 }, { x: 3, y: 0 }, open)).toHaveLength(3);
  });

  it('contorna uma barreira', () => {
    const walkable = grid(['......', '......', '.####.', '......']);
    const path = findPath({ x: 2, y: 0 }, { x: 2, y: 3 }, walkable)!;
    expect(path).not.toBeNull();
    expect(path.at(-1)).toEqual({ x: 2, y: 3 });
    let previous: Tile = { x: 2, y: 0 };
    for (const step of path) {
      expect(walkable(step)).toBe(true);
      expect(isNeighbor(previous, step)).toBe(true);
      previous = step;
    }
    // Pela ponta da barreira, sem cortar a quina: (1,1), (0,1), (0,2), (0,3), (1,3), (2,3).
    expect(path).toHaveLength(6);
  });

  it('não corta quina: diagonal entre dois bloqueios não passa', () => {
    const walkable = grid(['.#', '#.']);
    expect(findPath({ x: 0, y: 0 }, { x: 1, y: 1 }, walkable)).toBeNull();
  });

  it('não corta quina nem com um bloqueio só', () => {
    const walkable = grid(['.#', '..']);
    expect(findPath({ x: 0, y: 0 }, { x: 1, y: 1 }, walkable)).toEqual([
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]);
  });

  it('destino bloqueado ou fora da sala não tem caminho', () => {
    const walkable = grid(['..', '.#']);
    expect(findPath({ x: 0, y: 0 }, { x: 1, y: 1 }, walkable)).toBeNull();
    expect(findPath({ x: 0, y: 0 }, { x: 5, y: 0 }, walkable)).toBeNull();
  });

  it('destino isolado não tem caminho', () => {
    const walkable = grid(['..#.', '..#.', '..#.']);
    expect(findPath({ x: 0, y: 0 }, { x: 3, y: 2 }, walkable)).toBeNull();
  });

  it('é o menor caminho na kitnet 6×8 com barreira no meio', () => {
    const walkable = grid([
      '......',
      '......',
      '......',
      '......',
      '.####.',
      '......',
      '......',
      '......',
    ]);
    const path = findPath({ x: 1, y: 1 }, { x: 2, y: 6 }, walkable)!;
    // Pela ponta esquerda: (0,2), (0,3), (0,4), (0,5), (1,6), (2,6).
    // De (0,4) não dá para ir direto a (1,5): cortaria a quina de (1,4).
    expect(path.at(-1)).toEqual({ x: 2, y: 6 });
    expect(path.every(walkable)).toBe(true);
    expect(path).toHaveLength(6);
  });
});
