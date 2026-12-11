import { describe, expect, it } from 'vitest';
import { furnitureType, occupiedTiles, rotatedFootprint, type PlacedFurniture } from './furniture';

describe('móveis', () => {
  it('acha o tipo no catálogo e recusa id desconhecido', () => {
    expect(furnitureType('cama').footprint).toEqual({ width: 1, depth: 2 });
    expect(() => furnitureType('nave-espacial')).toThrow();
  });

  it('girar troca os eixos', () => {
    expect(rotatedFootprint({ width: 1, depth: 2 }, 0)).toEqual({ width: 1, depth: 2 });
    expect(rotatedFootprint({ width: 1, depth: 2 }, 1)).toEqual({ width: 2, depth: 1 });
  });

  it('lista os tiles ocupados a partir do tile de trás', () => {
    const bed: PlacedFurniture = { id: 'a', type: 'cama', x: 4, y: 0, direction: 0 };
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
