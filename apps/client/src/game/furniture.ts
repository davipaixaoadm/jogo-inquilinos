import { placedFootprint, type PlacedFurniture } from '@inquilinos/shared';
import { ART_TILE_HEIGHT, ART_TILE_WIDTH, backCorner, type Sprite } from '../art/sprite';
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
  /** Desenhar espelhada na horizontal (móvel girado). */
  mirrored: boolean;
}

/**
 * Onde a arte do móvel cai no mundo: o canto de trás do piso da arte
 * encaixa no canto de trás do tile do móvel. Girado, a imagem espelha
 * em volta desse canto (a arte desenhada com x e y trocados).
 */
export function furnitureRect(placed: PlacedFurniture, art: Sprite): ImageRect {
  const [top] = tileCorners({ x: placed.x, y: placed.y });
  const corner = backCorner(art.footprint, art.height);
  const mirrored = placed.direction === 1;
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
