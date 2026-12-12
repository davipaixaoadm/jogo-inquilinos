import { edgeKind, type Edge, type Room, type Tile } from '@inquilinos/shared';
import type { Bitmap } from '../art/sprite';
import { ART_TILE_HEIGHT, ART_TILE_WIDTH } from '../art/sprite';
import { WALL_ART_HEIGHT, WALL_SEGMENT, type SurfaceArt } from '../surfaces/art';
import { ART_SCALE } from './furniture';
import type { Point } from './iso';
import { WALL_THICKNESS } from './shapes';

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
  /**
   * `piso`, `parede-0` (a da direita, y = 0), `parede-1` (a da esquerda, x =
   * 0), e a espessura das duas: `paredes-topo` (o que não leva sombra: o topo,
   * a ponta da esquerda, o batente e a soleira da entrada da esquerda) e
   * `paredes-lado` (o que leva: a ponta da direita e o batente da entrada da
   * direita).
   */
  id: 'piso' | 'parede-0' | 'parede-1' | 'paredes-topo' | 'paredes-lado';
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
/** Cor do topo das paredes, da paleta (o reboco claro). */
export const WALL_TOP_COLOR = 28;
/** Cor da soleira da entrada, da paleta (cimento claro). */
export const SILL_COLOR = 27;
/** Espessura em px da arte ao longo do chão (16 = 1 tile). */
const OUTER_DEPTH = WALL_THICKNESS.outer * WALL_SEGMENT;
const INNER_DEPTH = WALL_THICKNESS.inner * WALL_SEGMENT;

/** Canto de trás do tile da borda, em px da arte: onde o trecho de parede começa. */
function edgeStart(edge: Edge): Point {
  return { x: (edge.x - edge.y) * HALF_W, y: (edge.x + edge.y) * HALF_H - HALF_H };
}

/** 1 se a parede anda para a direita na tela (direção 0), -1 se para a esquerda. */
const along = (edge: Edge) => (edge.direction === 0 ? 1 : -1);

/**
 * Ponto (px da arte) no trecho de parede da borda: `t` ao longo dele (0 a 16,
 * a partir do canto de trás do tile) e `h` a altura acima do pé.
 */
function wallLocal(edge: Edge, ax: number, ay: number): { t: number; h: number } {
  const start = edgeStart(edge);
  const t = along(edge) * (ax - start.x);
  return { t, h: start.y + t / 2 - ay };
}

/**
 * Ponto do trecho em px da arte: `t` ao longo, `d` para trás (a espessura) e
 * `h` de altura. Para trás é o lado do tile de trás (y − 1 na direção 0, x − 1
 * na 1): na tela, sobe 1 px a cada 2 para o lado em que a parede anda.
 */
function wallPoint(edge: Edge, t: number, d: number, h: number): Point {
  const start = edgeStart(edge);
  return { x: start.x + along(edge) * (t + d), y: start.y + (t - d) / 2 - h };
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
 * Um trecho de parede com espessura (só no desenho: a borda continua sendo a
 * frente dele, e a espessura vai para trás).
 */
interface ThickWall {
  edge: Edge;
  art: SurfaceArt;
  height: number;
  /** Espessura em px da arte ao longo do chão. */
  depth: number;
  opening: boolean;
  /** Altura de onde a ponta (o fim do trecho, t = 16) aparece: abaixo dela, outra parede tampa. */
  endFrom: number;
  /** Onde o topo começa ao longo do trecho: negativo no canto das paredes de fora, para fechar o canto. */
  topFrom: number;
  /** No vão, o chão da passagem (a soleira): só na entrada, que dá para fora. */
  sill: boolean;
}

/** Face da parede: a frente, o topo, a ponta, o batente do vão ou a soleira. */
type WallFace = 'front' | 'top' | 'end' | 'jamb' | 'sill';

/**
 * Em que face do trecho cai o pixel de centro (ax, ay), e a cor; null se fora.
 * A frente vem antes (tampa o fundo do batente embaixo da verga); as outras
 * faces não se cobrem.
 */
function wallFace(wall: ThickWall, ax: number, ay: number): [WallFace, number] | null {
  const { edge, art, height, depth } = wall;
  const start = edgeStart(edge);
  const u = along(edge) * (ax - start.x); // t + d
  const w = ay - start.y; // (t - d) / 2 - h
  // Frente (d = 0).
  const h = u / 2 - w;
  if (u >= 0 && u < WALL_SEGMENT && h >= 0 && h < height && !(wall.opening && inDoorGap(u, h)))
    return ['front', wallPixel(edge, art, u, h)];
  // Topo (h = altura).
  const top = { t: u / 2 + w + height, d: u / 2 - w - height };
  if (
    top.t >= wall.topFrom &&
    top.t < WALL_SEGMENT &&
    top.d >= 0 &&
    top.d < depth &&
    !(wall.opening && inDoorGap(top.t, height))
  )
    return ['top', WALL_TOP_COLOR];
  // Face em pé de frente para o lado em que a parede anda, em t = t0.
  const side = (t0: number) => ({ d: u - t0, h: (t0 - (u - t0)) / 2 - w });
  const end = side(WALL_SEGMENT);
  if (end.d >= 0 && end.d < depth && end.h >= wall.endFrom && end.h < height)
    return ['end', wallPixel(edge, art, WALL_SEGMENT + end.d, end.h)];
  if (!wall.opening) return null;
  const jamb = side(DOOR_GAP.from);
  if (jamb.d >= 0 && jamb.d < depth && jamb.h >= 0 && jamb.h < Math.min(height, DOOR_GAP.height))
    return ['jamb', wallPixel(edge, art, DOOR_GAP.from + jamb.d, jamb.h)];
  // Soleira (h = 0).
  const sill = { t: u / 2 + w, d: u / 2 - w };
  if (wall.sill && sill.d >= 0 && sill.d < depth && inDoorGap(sill.t, 0))
    return ['sill', SILL_COLOR];
  return null;
}

/** A face fica na sombra? A que olha para +x (frente da direção 1, ponta e batente da direção 0). */
const shaded = (edge: Edge, face: WallFace) =>
  face === 'front'
    ? edge.direction === 1
    : face === 'end' || face === 'jamb'
      ? edge.direction === 0
      : false;

/** Retângulo (px da arte, inteiros) onde o trecho grosso pode ter pixels. */
function wallArea(wall: ThickWall): { x0: number; x1: number; y0: number; y1: number } {
  const { edge, height, depth } = wall;
  const xs = [wall.topFrom, WALL_SEGMENT + depth].map((u) => wallPoint(edge, u, 0, 0).x);
  return {
    x0: Math.floor(Math.min(...xs)),
    x1: Math.ceil(Math.max(...xs)),
    y0: Math.floor(wallPoint(edge, wall.topFrom, depth, height).y),
    y1: Math.ceil(wallPoint(edge, WALL_SEGMENT, 0, 0).y),
  };
}

/** Passa por cada pixel do trecho grosso: canto (px da arte), face e cor. */
function eachWallPixel(
  wall: ThickWall,
  visit: (x: number, y: number, face: WallFace, color: number) => void,
) {
  const { x0, x1, y0, y1 } = wallArea(wall);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const hit = wallFace(wall, x + 0.5, y + 0.5);
      if (hit) visit(x, y, hit[0], hit[1]);
    }
  }
}

/**
 * Uma parede de fora inteira, só a frente: um trecho por tile. A da direita
 * (lado 0) são as bordas (x, 0, 0); a da esquerda (lado 1), as (0, y, 1). No
 * vão da entrada aparece o corredor escuro de fora.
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

/** As bordas das duas paredes de fora: a da direita e depois a da esquerda. */
function outerEdges(room: Room): Edge[] {
  return [
    ...Array.from({ length: room.width }, (_, x): Edge => ({ x, y: 0, direction: 0 })),
    ...Array.from({ length: room.depth }, (_, y): Edge => ({ x: 0, y, direction: 1 })),
  ];
}

/**
 * A espessura das paredes de fora (1/4 de tile, para fora da casa): o topo
 * das duas (a da direita fecha o canto), a ponta de cada uma na frente da
 * casa e, na entrada, o batente e a soleira. Duas imagens: sem sombra e com.
 */
export function wallThickness(room: Room, wall: SurfaceChoice['wall']): [RoomSurface, RoomSurface] {
  const depth = OUTER_DEPTH;
  const origin = {
    x: -room.depth * WALL_SEGMENT - depth,
    y: -HALF_H - WALL_ART_HEIGHT - depth,
  };
  const width = (room.width + room.depth) * WALL_SEGMENT + 2 * depth;
  const rows = Math.max(room.width, room.depth) * HALF_H + WALL_ART_HEIGHT + depth;
  const light = bitmap(width, rows);
  const dark = bitmap(width, rows);
  for (const edge of outerEdges(room)) {
    const last = edge.direction === 0 ? edge.x === room.width - 1 : edge.y === room.depth - 1;
    const opening = edgeKind(room, edge) === 'opening';
    const thick: ThickWall = {
      edge,
      art: wall(edge),
      height: WALL_ART_HEIGHT,
      depth,
      opening,
      endFrom: last ? 0 : WALL_ART_HEIGHT,
      topFrom: edge.direction === 0 && edge.x === 0 ? -depth : 0,
      sill: opening,
    };
    eachWallPixel(thick, (x, y, face, color) => {
      if (face === 'front') return; // a frente está em `wallSurface`
      const i = x - origin.x;
      const j = y - origin.y;
      if (i < 0 || j < 0 || i >= width || j >= rows) return;
      (shaded(edge, face) ? dark : light).pixels[j * width + i] = color;
    });
  }
  return [
    { id: 'paredes-topo', bitmap: light, origin: toWorld(origin), shade: false },
    { id: 'paredes-lado', bitmap: dark, origin: toWorld(origin), shade: true },
  ];
}

/**
 * Altura de onde a ponta do trecho (o fim dele: x + 1 na direção 0, y + 1 na
 * 1) aparece. Abaixo dela, outra parede tampa: a que continua na mesma linha
 * ou a que encosta no fim, de frente (a frente dela fica no mesmo plano da
 * ponta). `heightOf` dá a altura de cada borda, 0 se não tem parede.
 */
export function wallEndFrom(edge: Edge, heightOf: (edge: Edge) => number): number {
  const { x, y } = edge;
  const [next, across]: Edge[] =
    edge.direction === 0
      ? [
          { x: x + 1, y, direction: 0 },
          { x: x + 1, y: y - 1, direction: 1 },
        ]
      : [
          { x, y: y + 1, direction: 1 },
          { x: x - 1, y: y + 1, direction: 0 },
        ];
  return Math.max(heightOf(next!), heightOf(across!));
}

/** Um trecho de parede de dentro pronto para desenhar. */
export interface WallPiece {
  /** As faces sem sombra (a frente da direção 0, o topo...). */
  bitmap: Bitmap;
  /** As faces com sombra, do mesmo tamanho (a frente da direção 1, a ponta da direção 0...). */
  shaded: Bitmap;
  /** Canto de cima à esquerda das imagens, em px de mundo. */
  origin: Point;
  /** Linhas do contorno, em px de mundo. */
  outline: Point[][];
}

/**
 * Trecho de parede de dentro, na borda `edge`, com `height` px da arte de
 * altura (a parede inteira ou abaixada), o vão da porta, se tiver, e a
 * espessura (1/8 de tile, para o cômodo de trás). A ponta (o fim do trecho)
 * aparece de `endFrom` para cima: abaixo, a parede que continua ou a que
 * encosta tampa. Os pixels caem na mesma grade do piso e das paredes de fora.
 */
export function wallPiece(
  edge: Edge,
  art: SurfaceArt,
  height: number,
  opening: boolean,
  endFrom: number,
): WallPiece {
  const depth = INNER_DEPTH;
  const wall: ThickWall = { edge, art, height, depth, opening, endFrom, topFrom: 0, sill: false };
  const start = edgeStart(edge);
  const origin = {
    x: edge.direction === 0 ? start.x : start.x - WALL_SEGMENT - depth,
    y: start.y - height - depth / 2,
  };
  const width = WALL_SEGMENT + depth;
  const rows = height + HALF_H + depth / 2;
  const light = bitmap(width, rows);
  const dark = bitmap(width, rows);
  eachWallPixel(wall, (x, y, face, color) => {
    const i = x - origin.x;
    const j = y - origin.y;
    if (i < 0 || j < 0 || i >= width || j >= rows) return;
    (shaded(edge, face) ? dark : light).pixels[j * width + i] = color;
  });
  const p = (t: number, d: number, h: number) => toWorld(wallPoint(edge, t, d, h));
  const end = WALL_SEGMENT;
  const outline = [
    // Canto do começo, a borda do topo no começo e a de trás.
    [p(0, 0, 0), p(0, 0, height), p(0, depth, height), p(end, depth, height)],
    // A borda da frente do topo e o canto do fim.
    [p(0, 0, height), p(end, 0, height), p(end, 0, 0)],
  ];
  if (endFrom < height)
    outline.push([p(end, 0, height), p(end, depth, height), p(end, depth, endFrom)]);
  if (opening) {
    const top = Math.min(height, DOOR_GAP.height);
    outline.push([
      p(DOOR_GAP.from, 0, top),
      p(DOOR_GAP.from, depth, top),
      p(DOOR_GAP.from, depth, 0),
    ]);
  }
  return { bitmap: light, shaded: dark, origin: toWorld(origin), outline };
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

/** As duas paredes, a espessura delas e o piso, na ordem de desenho. */
export function roomSurfaces(room: Room, choice: SurfaceChoice): RoomSurface[] {
  return [
    wallSurface(room, 0, choice.wall),
    wallSurface(room, 1, choice.wall),
    ...wallThickness(room, choice.wall),
    floorSurface(room, choice.floor),
  ];
}
