import {
  fitsEdge,
  furnitureType,
  occupiedTiles,
  placedFootprint,
  type Edge,
  type PlacedFurniture,
  type Room,
  type Tile,
} from '@inquilinos/shared';
import { ART_TILE_HEIGHT, ART_TILE_WIDTH, backCorner, getPixel, type Sprite } from '../art/sprite';
import { furnitureSurface } from '../furniture/art';
import type { DepthBox } from './depth';
import { TILE_HEIGHT, TILE_WIDTH, tileCorners, tileToWorld, worldToTile, type Point } from './iso';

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
 * `lift` sobe a imagem (px de mundo): o item em cima de um tampo.
 */
export function furnitureRect(placed: PlacedFurniture, art: Sprite, lift = 0): ImageRect {
  const [top] = tileCorners({ x: placed.x, y: placed.y });
  const corner = backCorner(art.footprint, art.height);
  const mirrored = placed.direction % 2 === 1;
  const cornerX = mirrored ? art.width - corner.x : corner.x;
  return {
    x: top.x - cornerX * ART_SCALE,
    y: top.y - corner.y * ART_SCALE - lift,
    width: art.width * ART_SCALE,
    height: art.rows * ART_SCALE,
    mirrored,
  };
}

/**
 * Quanto sobe (px de mundo) o desenho do item: a altura do tampo do móvel
 * embaixo dele, ou 0 no chão.
 */
export function furnitureLift(item: PlacedFurniture, placed: readonly PlacedFurniture[]): number {
  const base = item.on === undefined ? undefined : placed.find((p) => p.id === item.on);
  return base ? furnitureSurface(base.type) * ART_SCALE : 0;
}

/** Móvel com tampo e quanto sobe (px de mundo) o que fica em cima dele. */
export interface TopSurface {
  base: PlacedFurniture;
  lift: number;
}

const tileKey = (tile: Tile) => `${tile.x},${tile.y}`;

/** O mesmo item, no chão (sem o móvel de baixo). */
function onFloor(item: PlacedFurniture): PlacedFurniture {
  const copy = { ...item };
  delete copy.on;
  return copy;
}

/**
 * Onde cai o item arrastado quando o centro do tile de trás dele aparece em
 * `anchor` (px de mundo). Item pequeno encaixa num tampo: primeiro o tampo
 * desenhado embaixo do dedo (`tops` vem da frente para trás), depois o móvel
 * com tampo que está no tile embaixo do dedo. Senão, vai para o chão.
 * Não confere se o tile do tampo está livre (isso é com `canPlace`).
 */
export function dropTarget(
  item: PlacedFurniture,
  anchor: Point,
  tops: readonly TopSurface[],
): PlacedFurniture {
  const floor = { ...onFloor(item), ...worldToTile(anchor) };
  if (!furnitureType(item.type).fitsOnTop) return floor;
  const inside = (candidate: PlacedFurniture, base: PlacedFurniture) => {
    const top = new Set(occupiedTiles(base).map(tileKey));
    return occupiedTiles(candidate).every((t) => top.has(tileKey(t)));
  };
  for (const { base, lift } of tops) {
    const tile = worldToTile({ x: anchor.x, y: anchor.y + lift });
    const candidate = { ...floor, ...tile, on: base.id };
    if (inside(candidate, base)) return candidate;
  }
  for (const { base } of tops) {
    const candidate = { ...floor, on: base.id };
    if (inside(candidate, base)) return candidate;
  }
  return floor;
}

/**
 * Ponto do quadro na parede (px de mundo): o meio da borda de trás do primeiro
 * tile dele, a da direção (0: a do lado y − 1, à direita do centro do tile;
 * 1: a do lado x − 1, à esquerda). É o ponto que o dedo arrasta.
 */
export function wallSpot(item: PlacedFurniture): Point {
  const center = tileToWorld(item);
  const side = item.direction === 0 ? 1 : -1;
  return { x: center.x + (side * TILE_WIDTH) / 4, y: center.y - TILE_HEIGHT / 4 };
}

/**
 * Onde cai o quadro arrastado: no lugar de parede (de fora ou de dentro, sem
 * vão) cujo ponto (`wallSpot`) fica mais perto de `spot`, com o quadro todo
 * na parede; a porta, no vão mais perto (`fitsEdge`). Não confere se o lugar
 * está livre (isso é com `canPlace`).
 */
export function wallTarget(item: PlacedFurniture, spot: Point, room: Room): PlacedFurniture {
  let best = item;
  let bestDistance = Infinity;
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) {
      for (const direction of [0, 1] as const) {
        const candidate: PlacedFurniture = { ...item, x, y, direction };
        const onWall = occupiedTiles(candidate).every((tile) =>
          fitsEdge(room, item.type, { ...tile, direction }),
        );
        if (!onWall) continue;
        const at = wallSpot(candidate);
        const distance = Math.hypot(at.x - spot.x, at.y - spot.y);
        if (distance < bestDistance) {
          best = candidate;
          bestDistance = distance;
        }
      }
    }
  }
  return best;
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

/** Caixa do trecho de parede de dentro, para a ordem de desenho: uma linha na borda de trás do tile. */
export function wallBox(edge: Edge): DepthBox {
  const { x, y } = edge;
  return edge.direction === 0
    ? { minX: x - 0.5, maxX: x + 0.5, minY: y - 0.5, maxY: y - 0.5 }
    : { minX: x - 0.5, maxX: x - 0.5, minY: y - 0.5, maxY: y + 0.5 };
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
