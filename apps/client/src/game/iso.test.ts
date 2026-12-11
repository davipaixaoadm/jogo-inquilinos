import { describe, expect, it } from 'vitest';
import { TILE_HEIGHT, TILE_WIDTH, tileCorners, tileToWorld, worldToTile } from './iso';

describe('tileToWorld / worldToTile', () => {
  it('o tile (0, 0) fica na origem', () => {
    expect(tileToWorld({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  });

  it('x anda para a direita e para baixo; y para a esquerda e para baixo', () => {
    expect(tileToWorld({ x: 1, y: 0 })).toEqual({ x: TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
    expect(tileToWorld({ x: 0, y: 1 })).toEqual({ x: -TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
  });

  it('ida e volta devolve o mesmo tile', () => {
    for (let x = -2; x < 6; x++) {
      for (let y = -2; y < 6; y++) {
        expect(worldToTile(tileToWorld({ x, y }))).toEqual({ x, y });
      }
    }
  });

  it('um ponto perto da borda, mas dentro do losango, pega o tile certo', () => {
    const [top, right, bottom, left] = tileCorners({ x: 2, y: 1 });
    const inside = (p: { x: number; y: number }, toward: { x: number; y: number }) => ({
      x: p.x + (toward.x - p.x) * 0.1,
      y: p.y + (toward.y - p.y) * 0.1,
    });
    const center = tileToWorld({ x: 2, y: 1 });
    for (const corner of [top, right, bottom, left]) {
      expect(worldToTile(inside(corner, center))).toEqual({ x: 2, y: 1 });
    }
  });
});
