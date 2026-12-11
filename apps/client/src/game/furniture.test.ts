import { describe, expect, it } from 'vitest';
import { furnitureArt } from '../furniture/art';
import { furnitureRect } from './furniture';
import { tileCorners } from './iso';

describe('posição do móvel no mundo', () => {
  const art = furnitureArt('cama'); // 1×2 tiles: imagem de 48 px de largura

  it('encaixa o canto de trás da arte no canto de trás do tile', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama', x: 4, y: 0, direction: 0 }, art);
    const [top] = tileCorners({ x: 4, y: 0 });
    expect(rect).toEqual({
      x: top.x - 32 * 2,
      y: top.y - art.height * 2,
      width: art.width * 2,
      height: art.rows * 2,
      mirrored: false,
    });
  });

  it('girada, a imagem espelha e cobre os tiles com x e y trocados', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama', x: 4, y: 0, direction: 1 }, art);
    // Ocupa (4,0) e (5,0): vai do canto esquerdo de (4,0) ao canto direito de (5,0).
    const [, , , left] = tileCorners({ x: 4, y: 0 });
    const [, right] = tileCorners({ x: 5, y: 0 });
    expect(rect.mirrored).toBe(true);
    expect(rect.x).toBe(left.x);
    expect(rect.x + rect.width).toBe(right.x);
  });
});
