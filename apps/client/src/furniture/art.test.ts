import { FURNITURE_TYPES, type Direction } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import { furnitureArt, furnitureArtIds, furnitureSurface } from './art';

describe('arte dos móveis', () => {
  it('todo móvel do catálogo tem arte com os mesmos tiles, em todas as direções', () => {
    for (const { id, directions } of Object.values(FURNITURE_TYPES)) {
      for (let d = 0; d < directions; d++) {
        expect(() => furnitureArt(id, d as Direction)).not.toThrow();
      }
    }
  });

  it('quem gira nas 4 direções tem desenho de costas do mesmo tamanho', () => {
    for (const { id, directions } of Object.values(FURNITURE_TYPES)) {
      if (directions !== 4) continue;
      const front = furnitureArt(id, 0);
      const back = furnitureArt(id, 2);
      expect(back).not.toBe(front);
      expect([back.width, back.rows]).toEqual([front.width, front.rows]);
    }
  });

  it('quem tem tampo diz a altura dele, dentro do desenho', () => {
    const withTop = Object.values(FURNITURE_TYPES).filter((t) => t.hasTop);
    expect(withTop.length).toBeGreaterThan(0);
    for (const { id } of withTop) {
      expect(furnitureSurface(id)).toBeLessThanOrEqual(furnitureArt(id).height);
    }
    expect(() => furnitureSurface('abajur-f1-1')).toThrow();
  });

  it('toda arte é de um móvel do catálogo', () => {
    for (const id of furnitureArtIds()) expect(FURNITURE_TYPES[id]).toBeDefined();
  });
});
