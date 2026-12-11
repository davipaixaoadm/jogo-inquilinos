import { createRoom } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FLOOR,
  DEFAULT_WALL,
  surfaceArt,
  surfaceFromFile,
  surfaceNames,
  WALL_ART_HEIGHT,
  type SurfaceArt,
} from '../surfaces/art';
import { floorSurface, roomSurfaces, tileHash, wallSurface } from './surfaces';

const room = createRoom(6, 8);

/** Textura de uma cor só, para saber de onde veio cada pixel. */
function plain(kind: 'floor' | 'wall', color: number, width = 32): SurfaceArt {
  const height = kind === 'floor' ? 16 : WALL_ART_HEIGHT;
  return {
    name: `cor-${color}`,
    kind,
    width,
    height,
    variants: [new Uint8Array(width * height).fill(color)],
  };
}

const painted = (pixels: Uint8Array) => pixels.filter((c) => c !== 0).length;

describe('piso montado', () => {
  it('cada tile ganha um losango de 256 px, sem buraco nem sobreposição', () => {
    const { bitmap, origin } = floorSurface(room, () => plain('floor', 3));
    expect(bitmap.width).toBe((6 + 8) * 16);
    expect(bitmap.rows).toBe((6 + 8) * 8);
    expect(painted(bitmap.pixels)).toBe(6 * 8 * 256);
    // A imagem começa na ponta esquerda do piso e no topo do tile (0, 0), em px de mundo.
    expect(origin).toEqual({ x: -8 * 32, y: -16 });
  });

  it('cada tile usa a textura dele', () => {
    const { bitmap, origin } = floorSurface(room, (t) =>
      plain('floor', t.x === 2 && t.y === 3 ? 7 : 3),
    );
    // Centro do tile (2, 3) na imagem: mundo ((2 - 3) × 32, (2 + 3) × 16), ÷ 2 na arte.
    const i = (-32 - origin.x) / 2;
    const j = (80 - origin.y) / 2;
    expect(bitmap.pixels[j * bitmap.width + i]).toBe(7);
    expect(painted(bitmap.pixels.map((c) => (c === 7 ? 1 : 0)))).toBe(256);
  });

  it('a variação sai da posição: sempre a mesma no mesmo tile', () => {
    expect(tileHash(3, 4)).toBe(tileHash(3, 4));
    const spread = new Set(
      [...Array(48).keys()].map((n) => tileHash(n % 6, Math.floor(n / 6)) % 8),
    );
    expect(spread.size).toBeGreaterThan(5);
  });
});

describe('paredes montadas', () => {
  it('cada trecho tem 16 colunas de 36 px, ao longo da parede toda', () => {
    const right = wallSurface(room, 0, () => plain('wall', 4));
    const left = wallSurface(room, 1, () => plain('wall', 4));
    expect(painted(right.bitmap.pixels)).toBe(6 * 16 * WALL_ART_HEIGHT);
    expect(painted(left.bitmap.pixels)).toBe(8 * 16 * WALL_ART_HEIGHT);
    expect(left.shade).toBe(true);
    expect(right.shade).toBe(false);
  });

  it('cada trecho usa a textura dele, contado do canto', () => {
    const wall = (side: 0 | 1, index: number) => plain('wall', side === 1 && index === 2 ? 9 : 4);
    const left = wallSurface(room, 1, wall);
    expect(painted(left.bitmap.pixels.map((c) => (c === 9 ? 1 : 0)))).toBe(16 * WALL_ART_HEIGHT);
    const right = wallSurface(room, 0, wall);
    expect(right.bitmap.pixels.includes(9)).toBe(false);
  });

  it('a sala tem as duas paredes e o piso, nessa ordem', () => {
    const all = roomSurfaces(room, {
      floor: () => plain('floor', 3),
      wall: () => plain('wall', 4),
    });
    expect(all.map((s) => s.id)).toEqual(['parede-0', 'parede-1', 'piso']);
  });
});

describe('texturas', () => {
  it('o piso de cimento e a parede de reboco existem e são cheios', () => {
    expect(surfaceNames()).toEqual(expect.arrayContaining([DEFAULT_FLOOR, DEFAULT_WALL]));
    expect(surfaceArt(DEFAULT_FLOOR).kind).toBe('floor');
    expect(surfaceArt(DEFAULT_WALL).kind).toBe('wall');
    for (const name of surfaceNames()) {
      expect(surfaceArt(name).variants.every((v) => !v.includes(0))).toBe(true);
    }
  });

  it('recusa arquivo com tamanho errado ou pixel vazio', () => {
    const file = {
      format: 'inquilinos-superficie',
      version: 1,
      name: 'teste',
      kind: 'floor',
      palette: 'provisoria',
      width: 32,
      height: 16,
      variants: [Array(16).fill('0'.repeat(32))],
    };
    expect(surfaceFromFile(file).variants).toHaveLength(1);
    expect(() => surfaceFromFile({ ...file, width: 30 })).toThrow('32×16');
    expect(() => surfaceFromFile({ ...file, variants: [Array(16).fill('.'.repeat(32))] })).toThrow(
      'vazio',
    );
    expect(() => surfaceFromFile({ ...file, kind: 'wall', height: 16 })).toThrow('36 px');
  });
});
