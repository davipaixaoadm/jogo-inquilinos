import {
  areaAt,
  behindEdge,
  type AreaKind,
  type Edge,
  type Room,
  type Tile,
} from '@inquilinos/shared';
import type { Bitmap } from '../art/sprite';
import { isBehind, type DepthBox } from './depth';
import { wallBox, type ImageRect } from './furniture';
import { tileToWorld, type Point } from './iso';
import { FLOOR_THICKNESS, WALL_HEIGHT, WALL_THICKNESS } from './shapes';

/**
 * Cômodo em foco (o do avatar, ou o do quadro selecionado): o que cobre ele
 * na tela sai da frente, e os outros cômodos ficam escurecidos. Decidido com
 * a casa montada (ver docs/GDD.md). Aqui, cômodo é o que fica entre paredes:
 * a sala e a cozinha americana, sem parede entre elas, são um só.
 *
 * "Cobre" é: fica na frente de um tile do cômodo (na ordem de desenho) e, na
 * tela, tampa um pedaço da coluna desse tile, do piso até a altura do avatar.
 * Na vista isométrica, uma parede de outro cômodo, mais para a frente, também
 * tampa, não só as que encostam no cômodo.
 */

/** Altura (px de mundo) do que tem que aparecer no cômodo: o avatar, com folga. */
export const FOCUS_HEIGHT = 56;
/** Quanto (px de mundo) tem que tampar para contar: uma lasca na ponta do losango não conta. */
export const COVER_MARGIN = 10;

/** Ponto da grade com frações (o centro do tile é inteiro) a `h` px de mundo do chão. */
function point(x: number, y: number, h = 0): Point {
  const p = tileToWorld({ x, y });
  return { x: p.x, y: p.y - h };
}

/** O losango do tile levantado até `height`: o que fica em pé nele cabe aqui. */
export function tileColumn(tile: Tile, height = FOCUS_HEIGHT): Point[] {
  const { x, y } = tile;
  return [
    point(x - 0.5, y - 0.5, height),
    point(x + 0.5, y - 0.5, height),
    point(x + 0.5, y - 0.5),
    point(x + 0.5, y + 0.5),
    point(x - 0.5, y + 0.5),
    point(x - 0.5, y - 0.5, height),
  ];
}

/** A frente do trecho de parede, do chão até `height`. */
export function wallFace(edge: Edge, height = WALL_HEIGHT): Point[] {
  const { x, y } = edge;
  const end = edge.direction === 0 ? { x: x + 0.5, y: y - 0.5 } : { x: x - 0.5, y: y + 0.5 };
  return [
    point(x - 0.5, y - 0.5),
    point(end.x, end.y),
    point(end.x, end.y, height),
    point(x - 0.5, y - 0.5, height),
  ];
}

export function rectPolygon(rect: ImageRect): Point[] {
  const { x, y, width, height } = rect;
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
}

interface Bounds {
  x0: number;
  y0: number;
  /** Uma coluna (linha) depois do último pixel pintado. */
  x1: number;
  y1: number;
}
const paintedCache = new WeakMap<Bitmap, Bounds | null>();

/** O retângulo dos pixels pintados da arte (null se ela é toda transparente). */
export function paintedBounds(art: Bitmap): Bounds | null {
  if (paintedCache.has(art)) return paintedCache.get(art)!;
  let bounds: Bounds | null = null;
  for (let j = 0; j < art.rows; j++) {
    for (let i = 0; i < art.width; i++) {
      if (art.pixels[j * art.width + i] === 0) continue;
      bounds = bounds ?? { x0: i, y0: j, x1: i + 1, y1: j + 1 };
      bounds.x0 = Math.min(bounds.x0, i);
      bounds.x1 = Math.max(bounds.x1, i + 1);
      bounds.y0 = Math.min(bounds.y0, j);
      bounds.y1 = Math.max(bounds.y1, j + 1);
    }
  }
  paintedCache.set(art, bounds);
  return bounds;
}

/** Onde a parte pintada da arte cai no mundo: o desenho do móvel, sem a sobra transparente. */
export function paintedPolygon(art: Bitmap, rect: ImageRect): Point[] {
  const b = paintedBounds(art);
  if (!b) return [];
  const scale = rect.width / art.width;
  const [from, to] = rect.mirrored ? [art.width - b.x1, art.width - b.x0] : [b.x0, b.x1];
  return rectPolygon({
    x: rect.x + from * scale,
    y: rect.y + b.y0 * scale,
    width: (to - from) * scale,
    height: (b.y1 - b.y0) * scale,
    mirrored: false,
  });
}

/**
 * Quanto dois polígonos convexos se cruzam (px de mundo): a menor sobreposição
 * entre as projeções nos eixos dos lados. Zero ou menos: não se cruzam.
 */
export function overlapDepth(a: readonly Point[], b: readonly Point[]): number {
  let least = Infinity;
  for (const shape of [a, b]) {
    for (let i = 0; i < shape.length; i++) {
      const p = shape[i]!;
      const q = shape[(i + 1) % shape.length]!;
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      if (length === 0) continue;
      const axis = { x: (p.y - q.y) / length, y: (q.x - p.x) / length };
      const project = (points: readonly Point[]) => {
        const values = points.map((v) => v.x * axis.x + v.y * axis.y);
        return [Math.min(...values), Math.max(...values)] as const;
      };
      const [minA, maxA] = project(a);
      const [minB, maxB] = project(b);
      least = Math.min(least, Math.min(maxA, maxB) - Math.max(minA, minB));
    }
  }
  return least;
}

const tileBox = ({ x, y }: Tile): DepthBox => ({
  minX: x - 0.5,
  maxX: x + 0.5,
  minY: y - 0.5,
  maxY: y + 0.5,
});

/** A coisa (caixa no piso e desenho na tela) cobre algum dos tiles? */
export function coversTiles(box: DepthBox, shape: readonly Point[], tiles: readonly Tile[]) {
  if (shape.length === 0) return false;
  return tiles.some(
    (tile) => isBehind(tileBox(tile), box) && overlapDepth(shape, tileColumn(tile)) > COVER_MARGIN,
  );
}

/** Um cômodo entre paredes: as áreas da planta que se juntam sem parede no meio. */
export type Zone = ReadonlySet<AreaKind>;

/**
 * O cômodo entre paredes de cada área da planta. Áreas ligadas por uma borda
 * aberta (a sala e a cozinha americana) dão o mesmo objeto.
 */
export function roomZones(room: Room): Map<AreaKind, Zone> {
  const zones = new Map<AreaKind, Set<AreaKind>>();
  for (const area of room.areas) if (!zones.has(area)) zones.set(area, new Set([area]));
  for (const edge of room.open) {
    const front = zones.get(areaAt(room, edge)!)!;
    const back = zones.get(areaAt(room, behindEdge(edge))!)!;
    if (front === back) continue;
    for (const area of back) {
      front.add(area);
      zones.set(area, front);
    }
  }
  return zones;
}

/** O tile é do cômodo? */
export function inZone(room: Room, zone: Zone, tile: Tile): boolean {
  const area = areaAt(room, tile);
  return area !== null && zone.has(area);
}

/** Os tiles do cômodo. */
export function zoneTiles(room: Room, zone: Zone): Tile[] {
  const tiles: Tile[] = [];
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) if (inZone(room, zone, { x, y })) tiles.push({ x, y });
  }
  return tiles;
}

/**
 * As paredes de dentro que abaixam com o cômodo em foco: as que encostam nele
 * pela frente (também as do meio dele, como a da cozinha com o corredor, que
 * tampam o próprio cômodo) e as que, mais para a frente, cobrem ele na tela.
 */
export function wallsCovering(room: Room, zone: Zone, edges: readonly Edge[]): Edge[] {
  const tiles = zoneTiles(room, zone);
  return edges.filter(
    (edge) =>
      inZone(room, zone, behindEdge(edge)) || coversTiles(wallBox(edge), wallFace(edge), tiles),
  );
}

/**
 * Sombra dos cômodos escurecidos: o piso de cada tile deles, a frente da laje
 * embaixo dos da frente da casa, e o trecho das paredes de fora atrás deles,
 * com o topo e a ponta da espessura. As paredes de dentro e os móveis ficam na
 * camada de cima: escurecem por cor, um por um.
 */
export function shadePolygons(room: Room, dim: (tile: Tile) => boolean): Point[][] {
  const polygons: Point[][] = [];
  const t = WALL_THICKNESS.outer;
  const h = WALL_HEIGHT;
  const quad = (a: Point, b: Point, c: Point, d: Point) => polygons.push([a, b, c, d]);
  const down = (p: Point) => ({ x: p.x, y: p.y + FLOOR_THICKNESS });
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) {
      if (!dim({ x, y })) continue;
      const back = point(x - 0.5, y - 0.5);
      const right = point(x + 0.5, y - 0.5);
      const front = point(x + 0.5, y + 0.5);
      const left = point(x - 0.5, y + 0.5);
      quad(back, right, front, left);
      if (y === room.depth - 1) quad(left, front, down(front), down(left));
      if (x === room.width - 1) quad(front, right, down(right), down(front));
      if (y === 0) {
        quad(back, right, point(x + 0.5, -0.5, h), point(x - 0.5, -0.5, h));
        quad(
          point(x - 0.5, -0.5, h),
          point(x + 0.5, -0.5, h),
          point(x + 0.5, -0.5 - t, h),
          point(x - 0.5, -0.5 - t, h),
        );
        if (x === room.width - 1) {
          quad(
            right,
            point(x + 0.5, -0.5 - t),
            point(x + 0.5, -0.5 - t, h),
            point(x + 0.5, -0.5, h),
          );
        }
      }
      if (x === 0) {
        quad(back, left, point(-0.5, y + 0.5, h), point(-0.5, y - 0.5, h));
        quad(
          point(-0.5, y - 0.5, h),
          point(-0.5, y + 0.5, h),
          point(-0.5 - t, y + 0.5, h),
          point(-0.5 - t, y - 0.5, h),
        );
        if (y === room.depth - 1) {
          quad(
            left,
            point(-0.5 - t, y + 0.5),
            point(-0.5 - t, y + 0.5, h),
            point(-0.5, y + 0.5, h),
          );
        }
      }
      if (x === 0 && y === 0) {
        quad(
          point(-0.5, -0.5, h),
          point(-0.5, -0.5 - t, h),
          point(-0.5 - t, -0.5 - t, h),
          point(-0.5 - t, -0.5, h),
        );
      }
    }
  }
  return polygons;
}
