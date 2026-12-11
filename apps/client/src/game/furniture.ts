import { placedFootprint, type PlacedFurniture } from '@inquilinos/shared';
import { ART_TILE_HEIGHT, ART_TILE_WIDTH, backCorner, getPixel, type Sprite } from '../art/sprite';
import type { DepthBox } from './depth';
import { TILE_HEIGHT, TILE_WIDTH, tileCorners, type Point } from './iso';

/** A arte (32×16 por tile) aparece ampliada no mundo do jogo (64×32 por tile). */
export const ART_SCALE = TILE_WIDTH / ART_TILE_WIDTH;
if (TILE_HEIGHT / ART_TILE_HEIGHT !== ART_SCALE) {
  throw new Error('A arte e o piso do jogo precisam da mesma proporção.');
}

/** Retângulo da imagem do móvel no mundo, em px de mundo. */
export interface ImageRect {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Desenhar espelhada na horizontal (direções 1 e 3). */
  mirrored: boolean;
}

/**
 * Onde a arte do móvel cai no mundo: o canto de trás do piso da arte
 * encaixa no canto de trás do tile do móvel. Nas direções 1 e 3 a imagem
 * espelha em volta desse canto (a arte desenhada com x e y trocados).
 * `art` é o desenho da direção (frente ou costas, ver `furnitureArt`).
 */
export function furnitureRect(placed: PlacedFurniture, art: Sprite): ImageRect {
  const [top] = tileCorners({ x: placed.x, y: placed.y });
  const corner = backCorner(art.footprint, art.height);
  const mirrored = placed.direction % 2 === 1;
  const cornerX = mirrored ? art.width - corner.x : corner.x;
  return {
    x: top.x - cornerX * ART_SCALE,
    y: top.y - corner.y * ART_SCALE,
    width: art.width * ART_SCALE,
    height: art.rows * ART_SCALE,
    mirrored,
  };
}

/** Caixa do móvel no piso, para a ordem de desenho. */
export function furnitureBox(placed: PlacedFurniture): DepthBox {
  const { width, depth } = placedFootprint(placed);
  return {
    minX: placed.x - 0.5,
    maxX: placed.x + width - 0.5,
    minY: placed.y - 0.5,
    maxY: placed.y + depth - 0.5,
  };
}

/** Caixa do avatar: um tile em volta da posição (com frações no meio do passo). */
export function avatarBox(position: Point): DepthBox {
  return {
    minX: position.x - 0.5,
    maxX: position.x + 0.5,
    minY: position.y - 0.5,
    maxY: position.y + 0.5,
  };
}

/** Folga do toque em volta do desenho, em px da arte: dedo não é mouse. */
const HIT_SLOP = 2;

/** O ponto (em px de mundo) cai num pixel pintado da arte, com uma folga? */
export function hitsArt(world: Point, art: Sprite, rect: ImageRect): boolean {
  const scale = rect.width / art.width;
  const localX = (world.x - rect.x) / scale;
  const localY = (world.y - rect.y) / scale;
  const offsets = [
    [0, 0],
    [HIT_SLOP, 0],
    [-HIT_SLOP, 0],
    [0, HIT_SLOP],
    [0, -HIT_SLOP],
  ];
  return offsets.some(([dx, dy]) => {
    const x = Math.floor(localX + dx!);
    const y = Math.floor(localY + dy!);
    return getPixel(art, rect.mirrored ? art.width - 1 - x : x, y) !== 0;
  });
}

/** Móvel desenhado no ponto: `items` vem da frente para trás, o primeiro que acertar ganha. */
export function hitFurniture(
  world: Point,
  items: readonly { id: string; art: Sprite; rect: ImageRect }[],
): string | null {
  return items.find((item) => hitsArt(world, item.art, item.rect))?.id ?? null;
}
