import { PALETTE } from '../art/palette';
import { createSprite, type Sprite } from '../art/sprite';

/**
 * Importar uma imagem de base (gerada por IA) como desenho do móvel:
 * apaga o fundo, troca cada cor pela mais próxima da paleta e reduz para
 * o tamanho do móvel. Funções puras, sem DOM, para dar para testar.
 */

/** Imagem em RGBA, como o ImageData do navegador. */
export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Onde a imagem cai no móvel: px do móvel = px da imagem × scale + (x, y). */
export interface Placement {
  scale: number;
  x: number;
  y: number;
}

export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

type Lab = [number, number, number];

/** Oklab: espaço de cor em que a distância acompanha o que o olho vê. */
function toOklab(r: number, g: number, b: number): Lab {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [lr, lg, lb] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function labDistance(a: Lab, b: Lab): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

const PALETTE_LAB: Lab[] = PALETTE.map((hex) =>
  toOklab(
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ),
);

/** Cor da paleta mais parecida (1 em diante). */
export function nearestPaletteColor(r: number, g: number, b: number): number {
  const lab = toOklab(r, g, b);
  let best = 0;
  let bestDistance = Infinity;
  PALETTE_LAB.forEach((p, i) => {
    const d = labDistance(lab, p);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  });
  return best + 1;
}

/** Cor do fundo: a mediana das bordas da imagem (o móvel fica no meio). */
export function detectBackground(image: RgbaImage): [number, number, number] {
  const channels: [number[], number[], number[]] = [[], [], []];
  const add = (x: number, y: number) => {
    const i = (y * image.width + x) * 4;
    for (let c = 0; c < 3; c++) channels[c as 0 | 1 | 2].push(image.data[i + c]!);
  };
  for (let x = 0; x < image.width; x++) {
    add(x, 0);
    add(x, image.height - 1);
  }
  for (let y = 1; y < image.height - 1; y++) {
    add(0, y);
    add(image.width - 1, y);
  }
  const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1] ?? 0;
  return [median(channels[0]), median(channels[1]), median(channels[2])];
}

/** Níveis de tolerância do fundo (0 a 10) em distância de cor. */
export const MAX_TOLERANCE = 10;
const TOLERANCE_STEP = 0.03;

/**
 * Cor da paleta de cada pixel da imagem; 0 onde é fundo ou transparente.
 * `tolerance` (0 a 10): quanto uma cor pode diferir do fundo e ainda contar como fundo.
 */
export function quantizeImage(
  image: RgbaImage,
  background: [number, number, number],
  tolerance: number,
): Uint8Array {
  const backgroundLab = toOklab(...background);
  const limit = tolerance * TOLERANCE_STEP;
  const result = new Uint8Array(image.width * image.height);
  const cache = new Map<number, number>();
  for (let i = 0; i < result.length; i++) {
    const r = image.data[i * 4]!;
    const g = image.data[i * 4 + 1]!;
    const b = image.data[i * 4 + 2]!;
    if (image.data[i * 4 + 3]! < 128) continue;
    const rgb = (r << 16) | (g << 8) | b;
    let color = cache.get(rgb);
    if (color === undefined) {
      color =
        labDistance(toOklab(r, g, b), backgroundLab) <= limit ? 0 : nearestPaletteColor(r, g, b);
      cache.set(rgb, color);
    }
    result[i] = color;
  }
  return result;
}

/** Retângulo do que não é fundo, ou null se a imagem for só fundo. */
export function foregroundBounds(indices: Uint8Array, width: number): Bounds | null {
  const height = indices.length / width;
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (indices[y * width + x] === 0) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? null : { left, top, right: right + 1, bottom: bottom + 1 };
}

/**
 * Encaixe automático: o móvel ocupa toda a largura do piso (de um canto
 * lateral ao outro) e a base encosta no pé da imagem.
 */
export function fitPlacement(bounds: Bounds, sprite: Sprite): Placement {
  const scale = sprite.width / (bounds.right - bounds.left);
  return { scale, x: -bounds.left * scale, y: sprite.rows - bounds.bottom * scale };
}

/** Muda o tamanho mantendo parado o pé do móvel (centro da base). */
export function scalePlacement(placement: Placement, factor: number, sprite: Sprite): Placement {
  const anchorX = sprite.width / 2;
  const anchorY = sprite.rows;
  return {
    scale: placement.scale * factor,
    x: anchorX - (anchorX - placement.x) * factor,
    y: anchorY - (anchorY - placement.y) * factor,
  };
}

/**
 * Reduz para o tamanho do móvel: cada pixel do móvel pega a cor que mais
 * aparece no pedaço da imagem que cai nele (isso mantém as cores limpas).
 * Fica transparente se menos da metade do pedaço for móvel.
 * Com `mirror`, o resultado sai espelhado na horizontal (o móvel virado).
 */
export function resample(
  indices: Uint8Array,
  width: number,
  placement: Placement,
  target: Sprite,
  mirror = false,
): Sprite {
  const height = indices.length / width;
  const result = createSprite(target.name, target.footprint, target.height);
  const counts = new Uint32Array(PALETTE.length + 1);
  for (let ty = 0; ty < result.rows; ty++) {
    const sy0 = Math.floor((ty - placement.y) / placement.scale);
    const sy1 = Math.max(Math.ceil((ty + 1 - placement.y) / placement.scale), sy0 + 1);
    for (let tx = 0; tx < result.width; tx++) {
      const px = mirror ? result.width - 1 - tx : tx;
      const sx0 = Math.floor((px - placement.x) / placement.scale);
      const sx1 = Math.max(Math.ceil((px + 1 - placement.x) / placement.scale), sx0 + 1);
      counts.fill(0);
      let total = 0;
      let filled = 0;
      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          total++;
          if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
          const color = indices[sy * width + sx]!;
          if (color === 0) continue;
          counts[color]!++;
          filled++;
        }
      }
      if (filled * 2 < total) continue;
      let best = 1;
      for (let c = 2; c < counts.length; c++) if (counts[c]! > counts[best]!) best = c;
      result.pixels[ty * result.width + tx] = best;
    }
  }
  return result;
}
