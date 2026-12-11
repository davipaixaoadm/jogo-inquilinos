import { describe, expect, it } from 'vitest';
import { furnitureArt } from '../furniture/art';
import { furnitureRect, hitFurniture } from './furniture';
import { tileCorners } from './iso';

describe('posição do móvel no mundo', () => {
  const art = furnitureArt('cama-f1-3'); // 1×2 tiles: imagem de 48 px de largura

  it('encaixa o canto de trás da arte no canto de trás do tile', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }, art);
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
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 1 }, art);
    // Ocupa (4,0) e (5,0): vai do canto esquerdo de (4,0) ao canto direito de (5,0).
    const [, , , left] = tileCorners({ x: 4, y: 0 });
    const [, right] = tileCorners({ x: 5, y: 0 });
    expect(rect.mirrored).toBe(true);
    expect(rect.x).toBe(left.x);
    expect(rect.x + rect.width).toBe(right.x);
  });

  it('de costas fica no mesmo lugar; de costas girada espelha', () => {
    const back = furnitureArt('cama-f1-3', 2);
    expect(back).not.toBe(art);
    expect(furnitureArt('cama-f1-3', 3)).toBe(back);
    const front = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }, art);
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 2 }, back);
    expect(rect).toEqual(front);
    const turned = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 3 }, back);
    const flipped = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 1 }, art);
    expect(turned).toEqual(flipped);
  });

  it('o toque acerta o desenho, não o espaço vazio da imagem', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }, art);
    const items = [{ id: 'a', art, rect }];
    // Meio da coberta (o centro dos tiles do móvel, um pouco acima do piso).
    const [, , bottom] = tileCorners({ x: 4, y: 1 });
    expect(hitFurniture({ x: bottom.x, y: bottom.y - 30 }, items)).toBe('a');
    // Canto de cima à esquerda da imagem é transparente.
    expect(hitFurniture({ x: rect.x + 2, y: rect.y + 2 }, items)).toBeNull();
    // Espelhada, o canto de cima à direita fica vazio e o meio continua acertando.
    const flipped = furnitureRect({ id: 'b', type: 'cama-f1-3', x: 4, y: 0, direction: 1 }, art);
    const flippedItems = [{ id: 'b', art, rect: flipped }];
    expect(
      hitFurniture({ x: flipped.x + flipped.width - 2, y: flipped.y + 2 }, flippedItems),
    ).toBeNull();
  });

  it('o da frente ganha', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }, art);
    const point = { x: rect.x + rect.width / 2, y: rect.y + rect.height - 20 };
    const items = [
      { id: 'frente', art, rect },
      { id: 'tras', art, rect },
    ];
    expect(hitFurniture(point, items)).toBe('frente');
  });
});
