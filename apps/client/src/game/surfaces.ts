import { isWallSegment, type Room, type Tile, type WallSegment } from '@inquilinos/shared';
import type { Bitmap } from '../art/sprite';
import { ART_TILE_HEIGHT, ART_TILE_WIDTH } from '../art/sprite';
import { WALL_ART_HEIGHT, WALL_SEGMENT, type SurfaceArt } from '../surfaces/art';
import { ART_SCALE } from './furniture';
import type { Point } from './iso';

/**
 * Piso e paredes da sala montados das texturas (`surfaces/art.ts`), na
 * resolução da arte: cada pixel vai para o tile (ou trecho de parede) que
 * contém o centro dele, então os losangos se encaixam sem buraco nem
 * sobreposição. O motor só mostra a imagem pronta, ampliada como os móveis.
 *
 * Coordenadas da arte: o centro do tile (0, 0) é a origem, e o tile (x, y)
 * tem o centro em ((x - y) × 16, (x + y) × 8), como no mundo dividido por 2.
 */
export interface RoomSurface {
  /** `piso`, `parede-0` (a da direita, y = 0) ou `parede-1` (a da esquerda, x = 0). */
  id: 'piso' | 'parede-0' | 'parede-1';
  bitmap: Bitmap;
  /** Canto de cima à esquerda da imagem, em px de mundo. */
  origin: Point;
  /** Parede da esquerda: mais escura, para as duas paredes não se misturarem. */
  shade: boolean;
}

/** Qual textura vai em cada tile do piso e em cada trecho de parede (`index` a partir do canto). */
export interface SurfaceChoice {
  floor: (tile: Tile) => SurfaceArt;
  wall: (side: 0 | 1, index: number) => SurfaceArt;
}

const HALF_W = ART_TILE_WIDTH / 2;
const HALF_H = ART_TILE_HEIGHT / 2;

/** Sorteio fixo pela posição: a mesma variação no mesmo tile, sem padrão à vista. */
export function tileHash(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Qual variação da textura vai no tile: a do bloco, se tem período; senão, a sorteada. */
export function variantIndex(art: SurfaceArt, x: number, y: number): number {
  const p = art.period;
  if (p > 1) return (((x % p) + p) % p) + p * (((y % p) + p) % p);
  return tileHash(x, y) % art.variants.length;
}

function bitmap(width: number, rows: number): Bitmap {
  return { width, rows, pixels: new Uint8Array(width * rows) };
}

const toWorld = (art: Point): Point => ({ x: art.x * ART_SCALE, y: art.y * ART_SCALE });

/** O piso inteiro: um losango por tile, com a variação sorteada pela posição. */
export function floorSurface(room: Room, floor: SurfaceChoice['floor']): RoomSurface {
  const span = room.width + room.depth;
  const origin = { x: -room.depth * HALF_W, y: -HALF_H };
  const image = bitmap(span * HALF_W, span * HALF_H);
  for (let j = 0; j < image.rows; j++) {
    for (let i = 0; i < image.width; i++) {
      const ax = origin.x + i + 0.5;
      const ay = origin.y + j + 0.5;
      const x = Math.floor((ax / HALF_W + ay / HALF_H) / 2 + 0.5);
      const y = Math.floor((ay / HALF_H - ax / HALF_W) / 2 + 0.5);
      if (x < 0 || y < 0 || x >= room.width || y >= room.depth) continue;
      const art = floor({ x, y });
      const variant = art.variants[variantIndex(art, x, y)]!;
      // Pixel dentro do retângulo do tile (o topo do losango fica no meio de cima).
      const lx = Math.floor(ax - ((x - y) * HALF_W - HALF_W));
      const ly = Math.floor(ay - ((x + y) * HALF_H - HALF_H));
      image.pixels[j * image.width + i] = variant[ly * art.width + lx]!;
    }
  }
  return { id: 'piso', bitmap: image, origin: toWorld(origin), shade: false };
}

/**
 * Uma parede inteira: um trecho por tile, cada um com as colunas da faixa da
 * textura na posição dele (o desenho atravessa os trechos). A parede da
 * esquerda começa no meio da faixa, para o canto não ficar igual dos dois lados.
 */
export function wallSurface(room: Room, side: 0 | 1, wall: SurfaceChoice['wall']): RoomSurface {
  const length = side === 0 ? room.width : room.depth;
  const width = length * WALL_SEGMENT;
  const origin = { x: side === 0 ? 0 : -width, y: -HALF_H - WALL_ART_HEIGHT };
  const image = bitmap(width, length * HALF_H + WALL_ART_HEIGHT);
  for (let j = 0; j < image.rows; j++) {
    for (let i = 0; i < image.width; i++) {
      const ax = origin.x + i + 0.5;
      const ay = origin.y + j + 0.5;
      // Distância ao longo da parede, em px da faixa, a partir do canto.
      const along = side === 0 ? ax : -ax;
      const h = (along / WALL_SEGMENT - 1) * HALF_H - ay;
      if (h < 0 || h >= WALL_ART_HEIGHT || along >= width) continue;
      const index = Math.floor(along / WALL_SEGMENT);
      const art = wall(side, index);
      const start = side === 0 ? 0 : art.width / 2;
      const column = (Math.floor(along) + start) % art.width;
      const row = WALL_ART_HEIGHT - 1 - Math.floor(h);
      image.pixels[j * image.width + i] = art.variants[0]![row * art.width + column]!;
    }
  }
  return { id: `parede-${side}`, bitmap: image, origin: toWorld(origin), shade: side === 1 };
}

/** Folga embaixo da parede (px da arte) para o toque no pé dela ainda contar. */
const WALL_HIT_MARGIN = 2;

/** Trecho de parede no ponto (px de mundo), ou null se o ponto não está numa parede. */
export function wallSegmentAt(room: Room, world: Point): WallSegment | null {
  const ax = world.x / ART_SCALE;
  const ay = world.y / ART_SCALE;
  // À direita do canto do fundo é a parede da direita; à esquerda, a outra.
  const side = ax >= 0 ? 0 : 1;
  const along = side === 0 ? ax : -ax;
  const h = (along / WALL_SEGMENT - 1) * HALF_H - ay;
  if (h < -WALL_HIT_MARGIN || h >= WALL_ART_HEIGHT) return null;
  const segment: WallSegment = { side, index: Math.floor(along / WALL_SEGMENT) };
  return isWallSegment(room, segment) ? segment : null;
}

/** As duas paredes e o piso, na ordem de desenho. */
export function roomSurfaces(room: Room, choice: SurfaceChoice): RoomSurface[] {
  return [
    wallSurface(room, 0, choice.wall),
    wallSurface(room, 1, choice.wall),
    floorSurface(room, choice.floor),
  ];
}
