import { describe, expect, it } from 'vitest';
import { PALETTE } from '../art/palette';
import { createSprite, getPixel } from '../art/sprite';
import {
  detectBackground,
  fitPlacement,
  foregroundBounds,
  nearestPaletteColor,
  quantizeImage,
  resample,
  scalePlacement,
  type RgbaImage,
} from './importImage';

const MAGENTA: [number, number, number] = [255, 0, 255];

function hex(color: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
}

/** Imagem magenta com um retângulo de `color` em [x0, x1) × [y0, y1). */
function image(
  width: number,
  height: number,
  rect: [number, number, number, number],
  color: [number, number, number],
): RgbaImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inside = x >= rect[0] && x < rect[1] && y >= rect[2] && y < rect[3];
      data.set([...(inside ? color : MAGENTA), 255], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

describe('importar imagem', () => {
  it('cada cor da paleta é a mais próxima de si mesma', () => {
    PALETTE.forEach((color, i) => expect(nearestPaletteColor(...hex(color))).toBe(i + 1));
  });

  it('acha o fundo pelas bordas', () => {
    expect(detectBackground(image(20, 20, [5, 15, 5, 15], [10, 10, 10]))).toEqual(MAGENTA);
  });

  it('apaga o fundo, mesmo com um pouco de variação', () => {
    const img = image(4, 1, [0, 0, 0, 0], MAGENTA);
    img.data.set([245, 12, 240, 255], 4); // magenta "sujo", como sai de IA
    const indices = quantizeImage(img, MAGENTA, 5);
    expect([...indices]).toEqual([0, 0, 0, 0]);
  });

  it('acha o móvel e encaixa na largura do piso, com a base no pé', () => {
    const wood = hex(PALETTE[8]!);
    const img = image(200, 200, [40, 160, 50, 150], wood);
    const indices = quantizeImage(img, MAGENTA, 5);
    const bounds = foregroundBounds(indices, img.width)!;
    expect(bounds).toEqual({ left: 40, top: 50, right: 160, bottom: 150 });

    const sprite = createSprite('x', { width: 1, depth: 1 }, 16); // 32×32 px
    const placement = fitPlacement(bounds, sprite);
    const result = resample(indices, img.width, placement, sprite);
    // 120 px de largura viram 32: escala 32/120; 100 px de altura viram ~27, encostados no pé.
    expect(getPixel(result, 0, 31)).toBe(9);
    expect(getPixel(result, 31, 31)).toBe(9);
    expect(getPixel(result, 16, 6)).toBe(9);
    expect(getPixel(result, 16, 3)).toBe(0);
  });

  it('espelhar vira o móvel para o outro lado', () => {
    const wood = hex(PALETTE[8]!);
    // Bloco só na metade esquerda da área do móvel.
    const img = image(64, 32, [0, 16, 0, 32], wood);
    const indices = quantizeImage(img, MAGENTA, 5);
    const sprite = createSprite('x', { width: 1, depth: 1 }, 16); // 32×32 px
    const placement = { scale: 0.5, x: 0, y: 16 };
    const normal = resample(indices, img.width, placement, sprite);
    const mirrored = resample(indices, img.width, placement, sprite, true);
    expect(getPixel(normal, 2, 20)).toBe(9);
    expect(getPixel(normal, 29, 20)).toBe(0);
    expect(getPixel(mirrored, 2, 20)).toBe(0);
    expect(getPixel(mirrored, 29, 20)).toBe(9);
  });

  it('imagem só de fundo não tem móvel', () => {
    const img = image(10, 10, [0, 0, 0, 0], MAGENTA);
    expect(foregroundBounds(quantizeImage(img, MAGENTA, 5), 10)).toBeNull();
  });

  it('mudar o tamanho mantém o pé do móvel parado', () => {
    const sprite = createSprite('x', { width: 1, depth: 1 }, 16);
    const placement = { scale: 0.5, x: 0, y: 0 };
    const bigger = scalePlacement(placement, 2, sprite);
    // O ponto da imagem que caía no pé (16, 32) continua lá.
    const sourceX = (16 - placement.x) / placement.scale;
    const sourceY = (32 - placement.y) / placement.scale;
    expect(sourceX * bigger.scale + bigger.x).toBeCloseTo(16);
    expect(sourceY * bigger.scale + bigger.y).toBeCloseTo(32);
  });
});
