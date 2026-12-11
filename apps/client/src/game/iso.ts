import type { Tile } from '@inquilinos/shared';

/** Tamanho do losango do piso em px de mundo (proporção 2:1, como no Habbo). */
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export interface Point {
  x: number;
  y: number;
}

/**
 * Centro do tile em coordenadas de mundo (px).
 * Aceita frações, para posicionar o avatar no meio de um passo.
 */
export function tileToWorld(tile: Point): Point {
  return {
    x: ((tile.x - tile.y) * TILE_WIDTH) / 2,
    y: ((tile.x + tile.y) * TILE_HEIGHT) / 2,
  };
}

/** Tile cujo losango contém o ponto. Pode cair fora da sala. */
export function worldToTile(point: Point): Tile {
  const fx = point.y / TILE_HEIGHT + point.x / TILE_WIDTH;
  const fy = point.y / TILE_HEIGHT - point.x / TILE_WIDTH;
  return { x: Math.floor(fx + 0.5), y: Math.floor(fy + 0.5) };
}

/** Cantos do losango do tile, em ordem: topo, direita, baixo, esquerda. */
export function tileCorners(tile: Tile): [Point, Point, Point, Point] {
  const c = tileToWorld(tile);
  const hw = TILE_WIDTH / 2;
  const hh = TILE_HEIGHT / 2;
  return [
    { x: c.x, y: c.y - hh },
    { x: c.x + hw, y: c.y },
    { x: c.x, y: c.y + hh },
    { x: c.x - hw, y: c.y },
  ];
}
