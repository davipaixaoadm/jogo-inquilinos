import { describe, expect, it } from 'vitest';
import {
  FURNITURE_TYPES,
  furnitureType,
  occupiedTiles,
  isDirection,
  nextDirections,
  rotatedFootprint,
  type FurnitureType,
  type PlacedFurniture,
} from './furniture';

describe('móveis', () => {
  it('acha o tipo no catálogo e recusa id desconhecido', () => {
    expect(furnitureType('cama-3').footprint).toEqual({ width: 1, depth: 2 });
    expect(() => furnitureType('nave-espacial')).toThrow();
  });

  it('cada categoria tem os níveis de 1 a 5 estrelas, um item por nível', () => {
    const types = Object.values(FURNITURE_TYPES);
    for (const category of new Set(types.map((t) => t.category))) {
      const levels = types.filter((t) => t.category === category);
      expect(levels.map((t) => t.stars).sort()).toEqual([1, 2, 3, 4, 5]);
    }
    expect(furnitureType('geladeira-1').category).toBe('geladeira');
    for (const [id, type] of Object.entries(FURNITURE_TYPES)) expect(type.id).toBe(id);
  });

  it('girar troca os eixos', () => {
    expect(rotatedFootprint({ width: 1, depth: 2 }, 0)).toEqual({ width: 1, depth: 2 });
    expect(rotatedFootprint({ width: 1, depth: 2 }, 1)).toEqual({ width: 2, depth: 1 });
    expect(rotatedFootprint({ width: 1, depth: 2 }, 2)).toEqual({ width: 1, depth: 2 });
    expect(rotatedFootprint({ width: 1, depth: 2 }, 3)).toEqual({ width: 2, depth: 1 });
  });

  it('girar passa pelas 4 direções, ou só 2 se o móvel não tem costas', () => {
    const bed = furnitureType('cama-3');
    expect(bed.directions).toBe(4);
    expect(nextDirections(bed, 0)).toEqual([1, 2, 3]);
    expect(nextDirections(bed, 3)).toEqual([0, 1, 2]);
    expect(isDirection(bed, 3)).toBe(true);
    expect(isDirection(bed, 4)).toBe(false);
    expect(isDirection(bed, 1.5)).toBe(false);
    const flat: FurnitureType = { ...bed, directions: 2 };
    expect(nextDirections(flat, 1)).toEqual([0]);
    expect(isDirection(flat, 2)).toBe(false);
  });

  it('lista os tiles ocupados a partir do tile de trás', () => {
    const bed: PlacedFurniture = { id: 'a', type: 'cama-3', x: 4, y: 0, direction: 0 };
    expect(occupiedTiles(bed)).toEqual([
      { x: 4, y: 0 },
      { x: 4, y: 1 },
    ]);
    expect(occupiedTiles({ ...bed, direction: 1 })).toEqual([
      { x: 4, y: 0 },
      { x: 5, y: 0 },
    ]);
  });
});
