import { createRoom, FINISH_TYPES } from '@inquilinos/shared';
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
import {
  floorSurface,
  roomSurfaces,
  tileHash,
  variantIndex,
  wallSegmentAt,
  wallSurface,
} from './surfaces';

const room = createRoom(6, 8);

/** Textura de uma cor só, para saber de onde veio cada pixel. */
function plain(kind: 'floor' | 'wall', color: number, width = 32): SurfaceArt {
  const height = kind === 'floor' ? 16 : WALL_ART_HEIGHT;
  return {
    period: 1,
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

  it('com período, cada tile usa a parte do desenho da posição dele no bloco', () => {
    // Bloco de 2 × 2 tiles: variações 1 a 4, da esquerda para a direita, de cima para baixo.
    const block: SurfaceArt = {
      ...plain('floor', 0),
      period: 2,
      variants: [1, 2, 3, 4].map((c) => new Uint8Array(32 * 16).fill(c)),
    };
    expect(variantIndex(block, 0, 0)).toBe(0);
    expect(variantIndex(block, 3, 0)).toBe(1);
    expect(variantIndex(block, 2, 5)).toBe(2);
    expect(variantIndex(block, -1, -1)).toBe(3);
    const { bitmap, origin } = floorSurface(room, () => block);
    // Centro do tile (3, 3): mundo ((3 - 3) × 32, (3 + 3) × 16).
    const i = (0 - origin.x) / 2;
    const j = (96 - origin.y) / 2;
    expect(bitmap.pixels[j * bitmap.width + i]).toBe(4);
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

describe('toque na parede', () => {
  it('acha o trecho de cada lado pelo ponto, e nada fora da parede', () => {
    // Pé da parede da direita no meio do trecho i, em px de mundo: o trecho vai
    // de x = 32i a 32(i + 1), e o pé desce 16 px por trecho a partir do canto.
    const foot = (i: number) => ({ x: (i + 0.5) * 32, y: (i + 0.5 - 1) * 16 });
    expect(wallSegmentAt(room, { x: foot(2).x, y: foot(2).y - 10 })).toEqual({ side: 0, index: 2 });
    expect(wallSegmentAt(room, { x: foot(2).x, y: foot(2).y - 70 })).toEqual({ side: 0, index: 2 });
    // A da esquerda é o espelho.
    expect(wallSegmentAt(room, { x: -foot(7).x, y: foot(7).y - 30 })).toEqual({
      side: 1,
      index: 7,
    });
    // Acima do topo (72 px de mundo), embaixo do pé (no piso) e depois do fim da parede.
    expect(wallSegmentAt(room, { x: foot(2).x, y: foot(2).y - 80 })).toBeNull();
    expect(wallSegmentAt(room, { x: foot(2).x, y: foot(2).y + 20 })).toBeNull();
    expect(wallSegmentAt(room, { x: foot(6).x, y: foot(6).y - 10 })).toBeNull();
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

  it('cada piso e cada parede da reforma tem a textura dele', () => {
    const types = Object.values(FINISH_TYPES);
    expect(types).toHaveLength(20);
    for (const { id, kind } of types) {
      expect(surfaceArt(id).kind).toBe(kind === 'piso' ? 'floor' : 'wall');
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
    expect(() => surfaceFromFile({ ...file, period: 2 })).toThrow('4 variações');
  });
});
