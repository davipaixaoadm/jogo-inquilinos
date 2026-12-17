import { FURNITURE_TYPES, isDoor, type Direction } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import {
  furnitureArt,
  furnitureArtIds,
  furnitureFrame,
  furnitureFrameCount,
  furnitureLying,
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

  it('o que tampa o avatar sentado é um pedaço do desenho, acima do assento', () => {
    const seats = Object.values(FURNITURE_TYPES).filter((t) => t.seat);
    const withArms: string[] = [];
    for (const { id } of seats) {
      for (const direction of [0, 2] as Direction[]) {
        const art = furnitureArt(id, direction);
        const cover = furnitureSeatCover(id, direction);
        // De costas sempre tem (o encosto); de frente, só o assento com braço.
        if (!cover) {
          expect(direction).toBe(0);
          continue;
        }
        if (direction === 0) withArms.push(id);
        expect([cover.width, cover.rows]).toEqual([art.width, art.rows]);
        // Cada pixel é o mesmo do desenho.
        const painted = [...cover.pixels.keys()].filter((i) => cover.pixels[i]! > 0);
        expect(painted.length).toBeGreaterThan(10);
        for (const i of painted) expect(cover.pixels[i]).toBe(art.pixels[i]);
        // Só o que fica acima do assento: nada desce até a altura dele na ponta da frente.
        const lowest = Math.max(...painted.map((i) => Math.floor(i / cover.width)));
        expect(lowest).toBeLessThan(art.rows - furnitureSeat(id));
      }
    }
    expect(withArms).toEqual([
      'cadeira-f1-1',
      'sofa-f1-1',
      'sofa-f1-2',
      'sofa-f1-3',
      'sofa-f1-4',
      'sofa-f1-5',
    ]);
    expect(() => furnitureSeatCover('mesa-f1-1', 0)).toThrow();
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

  it('a cama tem o desenho deitado: a cabeça no travesseiro e a coberta por cima', () => {
    const beds = Object.values(FURNITURE_TYPES).filter((t) => t.bed);
    expect(beds.map((t) => t.id)).toEqual([1, 2, 3, 4, 5].map((n) => `cama-f1-${n}`));
    for (const { id } of beds) {
      for (const direction of [0, 2] as Direction[]) {
        const art = furnitureArt(id, direction);
        const lying = furnitureLying(id, direction);
        expect([lying.art.width, lying.art.rows]).toEqual([art.width, art.rows]);
        expect([lying.cover.width, lying.cover.rows]).toEqual([art.width, art.rows]);
        // A coberta é um pedaço do desenho deitado. De costas é só a cabeceira
        // que passa da altura do travesseiro (nas camas simples, nada).
        const painted = [...lying.cover.pixels.keys()].filter((i) => lying.cover.pixels[i]! > 0);
        if (direction === 0) expect(painted.length).toBeGreaterThan(50);
        for (const i of painted) expect(lying.cover.pixels[i]).toBe(lying.art.pixels[i]);
        // A cabeça fica em cima da cama: o travesseiro está logo abaixo do centro dela.
        const { x, y } = lying.head;
        const below = [0, 1, 2, 3].map(
          (dy) => lying.art.pixels[(Math.floor(y) + dy) * art.width + Math.floor(x)]!,
        );
        expect(Math.max(...below)).toBeGreaterThan(0);
        // De frente a cabeça fica à direita (cabeceira atrás), de costas à esquerda.
        if (direction === 0) expect(x).toBeGreaterThan(art.width / 2);
        else expect(x).toBeLessThan(art.width / 2);
      }
    }
    expect(() => furnitureLying('sofa-f1-1', 0)).toThrow();
  });

  it('toda arte é de um móvel do catálogo', () => {
    for (const id of furnitureArtIds()) expect(FURNITURE_TYPES[id]).toBeDefined();
  });
});
