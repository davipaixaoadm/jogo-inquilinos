import { furnitureType, type Direction } from '@inquilinos/shared';
import {
  backSpriteFromFile,
  coverSpriteFromFile,
  frameSpritesFromFile,
  lyingSpritesFromFile,
  spriteFromFile,
  type LyingSprite,
  type Sprite,
} from '../art/sprite';

/**
 * Arte dos móveis: um arquivo (`inquilinos-movel`) por item do catálogo, com o
 * mesmo id (`cama-f1-3.json` é a arte de `cama-f1-3`). Entra no build do jogo.
 * O arquivo tem o desenho de frente e, se o móvel gira nas 4 direções, o de
 * costas, o móvel com tampo diz a altura dele (`surface`), o assento também
 * (`seat`) e traz o que fica na frente do avatar sentado (`frontCover` e
 * `backCover`), a porta traz os desenhos dela abrindo (`frames`) e a cama, o
 * desenho com o avatar deitado (`lying`). A arte é gerada por código em
 * `tools/arte`.
 */
const files = import.meta.glob<unknown>('./*.json', { eager: true, import: 'default' });

interface FurnitureArt {
  front: Sprite;
  back: Sprite | null;
  /** A porta abrindo, depois do desenho de frente (fechada). */
  frames: Sprite[];
  /** Altura do tampo em px da arte (só nos móveis com tampo). */
  surface: number | null;
  /** Altura do assento em px da arte (só na cadeira e no sofá). */
  seat: number | null;
  /** O que tampa o avatar sentado, em cada desenho (só no assento; de frente, só com braço). */
  frontCover: Sprite | null;
  backCover: Sprite | null;
  /** A cama com o avatar deitado, de frente e de costas (só na cama). */
  lying: { front: LyingSprite; back: LyingSprite } | null;
}

/** Altura (`surface` ou `seat`) do arquivo: um inteiro positivo, ou null. */
function heightOf(data: unknown, key: 'surface' | 'seat'): number | null {
  const value = (data as Record<string, unknown>)[key];
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
}

const ART = new Map<string, FurnitureArt>(
  Object.entries(files).map(([path, data]) => [
    path.slice(2, -'.json'.length),
    {
      front: spriteFromFile(data),
      back: backSpriteFromFile(data),
      frames: frameSpritesFromFile(data),
      surface: heightOf(data, 'surface'),
      seat: heightOf(data, 'seat'),
      frontCover: coverSpriteFromFile(data, 'front'),
      backCover: coverSpriteFromFile(data, 'back'),
      lying: lyingSpritesFromFile(data),
    },
  ]),
);

/** Ids que têm arte. */
export function furnitureArtIds(): string[] {
  return [...ART.keys()];
}

/**
 * Desenho do tipo de móvel para a direção: frente nas direções 0 e 1, costas
 * nas 2 e 3 (as ímpares aparecem espelhadas). Confere se os tiles batem com o
 * catálogo e se o móvel que gira nas 4 direções tem o desenho de costas.
 */
export function furnitureArt(typeId: string, direction: Direction = 0): Sprite {
  const art = ART.get(typeId);
  if (!art) throw new Error(`Móvel sem arte: ${typeId}`);
  const { footprint, directions } = furnitureType(typeId);
  if (
    art.front.footprint.width !== footprint.width ||
    art.front.footprint.depth !== footprint.depth
  ) {
    throw new Error(`A arte de ${typeId} não ocupa os mesmos tiles do catálogo.`);
  }
  if (directions === 4 && !art.back) throw new Error(`Falta o desenho de costas de ${typeId}.`);
  return direction >= 2 && art.back ? art.back : art.front;
}

/**
 * Quantos desenhos a porta tem, da fechada (0) à aberta (o último), ou 1 para
 * o móvel que não se mexe.
 */
export function furnitureFrameCount(typeId: string): number {
  return 1 + (ART.get(typeId)?.frames.length ?? 0);
}

/** O desenho da porta no passo `frame` (0: fechada; ver `furnitureFrameCount`). */
export function furnitureFrame(typeId: string, frame: number): Sprite {
  const art = furnitureArt(typeId, 0);
  if (frame <= 0) return art;
  const frames = ART.get(typeId)!.frames;
  return frames[Math.min(frame, frames.length) - 1] ?? art;
}

/**
 * Altura do tampo do móvel em px da arte: o quanto sobe o desenho do item que
 * fica em cima dele. Lança erro se o móvel tem tampo no catálogo e não na arte.
 */
export function furnitureSurface(typeId: string): number {
  const surface = ART.get(typeId)?.surface;
  if (!furnitureType(typeId).hasTop || !surface) {
    throw new Error(`Móvel sem tampo: ${typeId}`);
  }
  return surface;
}

/**
 * Altura do assento em px da arte: onde fica o quadril do avatar sentado.
 * Lança erro se o móvel é assento no catálogo e não na arte.
 */
export function furnitureSeat(typeId: string): number {
  const seat = ART.get(typeId)?.seat;
  if (!furnitureType(typeId).seat || !seat) throw new Error(`Móvel sem assento: ${typeId}`);
  return seat;
}

/**
 * O que fica na frente do avatar sentado, no desenho da direção, desenhado por
 * cima dele: de frente (0 e 1), o braço de perto, ou null se o assento não tem
 * braço; de costas (2 e 3), o encosto e o braço de perto. Lança erro se o
 * móvel não é assento ou se falta o encosto na arte.
 */
export function furnitureSeatCover(typeId: string, direction: Direction): Sprite | null {
  const art = ART.get(typeId);
  if (!furnitureType(typeId).seat || !art?.backCover) {
    throw new Error(`Assento sem encosto: ${typeId}`);
  }
  return direction >= 2 ? art.backCover : art.frontCover;
}

/**
 * A cama com o avatar deitado no desenho da direção (frente nas 0 e 1, costas
 * nas 2 e 3): a cama com o corpo marcado na coberta, a parte que vai por cima
 * da cabeça e o centro da cabeça no travesseiro, em px da imagem sem espelhar.
 * Lança erro se o móvel não é cama ou se falta o desenho na arte.
 */
export function furnitureLying(typeId: string, direction: Direction): LyingSprite {
  const lying = ART.get(typeId)?.lying;
  if (!furnitureType(typeId).bed || !lying) throw new Error(`Cama sem deitado: ${typeId}`);
  return direction >= 2 ? lying.back : lying.front;
}
