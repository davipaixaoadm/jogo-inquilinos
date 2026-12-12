import { edgeKind, type Edge, type Room, type Tile } from '@inquilinos/shared';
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

/** Qual textura vai em cada tile do piso e em cada trecho de parede (a borda de trás de um tile). */
export interface SurfaceChoice {
  floor: (tile: Tile) => SurfaceArt;
  wall: (edge: Edge) => SurfaceArt;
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

/** Vão da porta num trecho de parede, em px da arte: colunas (do começo do trecho) e altura. */
export const DOOR_GAP = { from: 3, to: 13, height: 27 } as const;
/** Cor do vão da entrada (o corredor escuro lá fora), da paleta. */
export const DOORWAY_COLOR = 1;
/** Altura da parede de dentro abaixada, em px da arte: um rodapé, para ver o que tem atrás. */
export const LOW_WALL = 6;

/** Canto de trás do tile da borda, em px da arte: onde o trecho de parede começa. */
function edgeStart(edge: Edge): Point {
  return { x: (edge.x - edge.y) * HALF_W, y: (edge.x + edge.y) * HALF_H - HALF_H };
}

/**
 * Ponto (px da arte) no trecho de parede da borda: `t` ao longo dele (0 a 16,
 * a partir do canto de trás do tile) e `h` a altura acima do pé.
 */
function wallLocal(edge: Edge, ax: number, ay: number): { t: number; h: number } {
  const start = edgeStart(edge);
  const t = edge.direction === 0 ? ax - start.x : start.x - ax;
  return { t, h: start.y + t / 2 - ay };
}

const inDoorGap = (t: number, h: number) =>
  t >= DOOR_GAP.from && t < DOOR_GAP.to && h < DOOR_GAP.height;

/**
 * Cor do pixel da parede: a coluna da faixa da textura na posição ao longo da
 * linha da parede (o desenho atravessa os trechos vizinhos), e a linha pela
 * altura. As paredes da direção 1 começam no meio da faixa, para o canto não
 * ficar igual dos dois lados.
 */
function wallPixel(edge: Edge, art: SurfaceArt, t: number, h: number): number {
  const along = (edge.direction === 0 ? edge.x : edge.y) * WALL_SEGMENT + t;
  const column = (Math.floor(along) + (edge.direction === 0 ? 0 : art.width / 2)) % art.width;
  const row = WALL_ART_HEIGHT - 1 - Math.floor(h);
  return art.variants[0]![row * art.width + column]!;
}

/**
 * Uma parede de fora inteira: um trecho por tile. A da direita (lado 0) são
 * as bordas (x, 0, 0); a da esquerda (lado 1), as (0, y, 1). No vão da
 * entrada aparece o corredor escuro de fora.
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
      const index = Math.floor((side === 0 ? ax : -ax) / WALL_SEGMENT);
      if (index >= length) continue;
      const edge: Edge =
        side === 0 ? { x: index, y: 0, direction: 0 } : { x: 0, y: index, direction: 1 };
      const { t, h } = wallLocal(edge, ax, ay);
      if (h < 0 || h >= WALL_ART_HEIGHT) continue;
      const doorway = inDoorGap(t, h) && edgeKind(room, edge) === 'opening';
      image.pixels[j * image.width + i] = doorway
        ? DOORWAY_COLOR
        : wallPixel(edge, wall(edge), t, h);
    }
  }
  return { id: `parede-${side}`, bitmap: image, origin: toWorld(origin), shade: side === 1 };
}

/** Um trecho de parede de dentro pronto para desenhar. */
export interface WallPiece {
  bitmap: Bitmap;
  /** Canto de cima à esquerda da imagem, em px de mundo. */
  origin: Point;
  /** Parede da direção 1: mais escura, como a parede de fora da esquerda. */
  shade: boolean;
  /** Contorno: o pé no começo, o topo no começo, o topo no fim e o pé no fim (px de mundo). */
  outline: [Point, Point, Point, Point];
}

/**
 * Trecho de parede de dentro, na borda `edge`, com `height` px da arte de
 * altura (a parede inteira ou abaixada) e o vão da porta, se tiver. Os pixels
 * caem na mesma grade do piso e das paredes de fora.
 */
export function wallPiece(
  edge: Edge,
  art: SurfaceArt,
  height: number,
  opening: boolean,
): WallPiece {
  const start = edgeStart(edge);
  const origin = {
    x: edge.direction === 0 ? start.x : start.x - WALL_SEGMENT,
    y: start.y - height,
  };
  const image = bitmap(WALL_SEGMENT, height + HALF_H);
  for (let j = 0; j < image.rows; j++) {
    for (let i = 0; i < image.width; i++) {
      const { t, h } = wallLocal(edge, origin.x + i + 0.5, origin.y + j + 0.5);
      if (h < 0 || h >= height || (opening && inDoorGap(t, h))) continue;
      image.pixels[j * image.width + i] = wallPixel(edge, art, t, h);
    }
  }
  const end = {
    x: start.x + (edge.direction === 0 ? WALL_SEGMENT : -WALL_SEGMENT),
    y: start.y + HALF_H,
  };
  const up = (p: Point) => toWorld({ x: p.x, y: p.y - height });
  return {
    bitmap: image,
    origin: toWorld(origin),
    shade: edge.direction === 1,
    outline: [toWorld(start), up(start), up(end), toWorld(end)],
  };
}

/** Folga embaixo da parede (px da arte) para o toque no pé dela ainda contar. */
const WALL_HIT_MARGIN = 2;

/**
 * O ponto (px de mundo) cai no trecho de parede da borda, com `height` px da
 * arte de altura? O vão da porta não conta: ali se vê o que está atrás.
 */
export function hitsWall(edge: Edge, height: number, world: Point, opening = false): boolean {
  const { t, h } = wallLocal(edge, world.x / ART_SCALE, world.y / ART_SCALE);
  return (
    t >= 0 &&
    t < WALL_SEGMENT &&
    h >= -WALL_HIT_MARGIN &&
    h < height &&
    !(opening && inDoorGap(t, h))
  );
}

/** As duas paredes e o piso, na ordem de desenho. */
export function roomSurfaces(room: Room, choice: SurfaceChoice): RoomSurface[] {
  return [
    wallSurface(room, 0, choice.wall),
    wallSurface(room, 1, choice.wall),
    floorSurface(room, choice.floor),
  ];
}
