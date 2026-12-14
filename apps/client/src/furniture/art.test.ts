import { FURNITURE_TYPES, isDoor, type Direction } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import {
  furnitureArt,
  furnitureArtIds,
  furnitureFrame,
  furnitureFrameCount,
  furnitureSeat,
  furnitureSeatCover,
  furnitureSurface,
} from './art';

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

  it('o assento (cadeira e sofá) diz a altura dele, abaixo do topo do desenho', () => {
    const seats = Object.values(FURNITURE_TYPES).filter((t) => t.seat);
    expect(seats.length).toBe(10);
    for (const { id } of seats) {
      expect(furnitureSeat(id)).toBeGreaterThan(5);
      expect(furnitureSeat(id)).toBeLessThan(furnitureArt(id).height);
    }
    expect(() => furnitureSeat('mesa-f1-1')).toThrow();
  });

  it('o encosto do assento é um pedaço do desenho de costas, acima do assento', () => {
    const seats = Object.values(FURNITURE_TYPES).filter((t) => t.seat);
    for (const { id } of seats) {
      const back = furnitureArt(id, 2);
      const cover = furnitureSeatCover(id);
      expect([cover.width, cover.rows]).toEqual([back.width, back.rows]);
      // Cada pixel do encosto é o mesmo do desenho de costas.
      const painted = [...cover.pixels.keys()].filter((i) => cover.pixels[i]! > 0);
      expect(painted.length).toBeGreaterThan(20);
      for (const i of painted) expect(cover.pixels[i]).toBe(back.pixels[i]);
      // Só o que fica acima do assento: nada desce até a altura dele na ponta da frente.
      const lowest = Math.max(...painted.map((i) => Math.floor(i / cover.width)));
      expect(lowest).toBeLessThan(back.rows - furnitureSeat(id));
    }
    expect(() => furnitureSeatCover('mesa-f1-1')).toThrow();
  });

  it('a porta tem os desenhos dela abrindo, do mesmo tamanho; o resto, um só', () => {
    const doors = Object.values(FURNITURE_TYPES).filter((t) =>
      isDoor({ id: 'p', type: t.id, x: 0, y: 0, direction: 0 }),
    );
    expect(doors).toHaveLength(5);
    for (const { id } of doors) {
      const count = furnitureFrameCount(id);
      expect(count).toBe(5);
      const closed = furnitureArt(id);
      expect(furnitureFrame(id, 0)).toBe(closed);
      for (let frame = 1; frame < count; frame++) {
        const sprite = furnitureFrame(id, frame);
        expect(sprite).not.toBe(closed);
        expect([sprite.width, sprite.rows]).toEqual([closed.width, closed.rows]);
      }
    }
    expect(furnitureFrameCount('cama-f1-1')).toBe(1);
  });

  it('toda arte é de um móvel do catálogo', () => {
    for (const id of furnitureArtIds()) expect(FURNITURE_TYPES[id]).toBeDefined();
  });
});
