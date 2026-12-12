import type { Room, Tile } from '@inquilinos/shared';
import { tileCorners, type Point } from './iso';

/**
 * Geometria da cena descrita sem depender do motor.
 * O motor (PixiJS) só percorre estas listas e desenha.
 * O piso e as paredes são imagens (`surfaces.ts`); aqui ficam só as bordas
 * deles. O avatar ainda é provisório.
 */

export const BACKGROUND = 0x1d2433;
export const WALL_HEIGHT = 72;
export const FLOOR_THICKNESS = 10;

export interface Polygon {
  points: Point[];
  fill?: number;
  /** Opacidade do preenchimento (1 se não disser). */
  alpha?: number;
  stroke?: number;
}

const FLOOR_BASE = 0x7d776e;
const WALL_BASE = 0xc9bea9;
const WALL_BASE_SHADE = 0xa39a8d;
const FLOOR_SIDE_LEFT = 0x6a655d;
const FLOOR_SIDE_RIGHT = 0x57534c;
/** Contorno das paredes (de fora e de dentro). */
export const WALL_LINE = 0x8c806b;
/** Sombra do piso junto das paredes: dá fundo ao canto. */
const WALL_SHADOW = { color: 0x000000, alpha: 0.14, depth: 6 };

function raise(p: Point, dy: number): Point {
  return { x: p.x, y: p.y + dy };
}

function roomCorners(room: Room) {
  const last = { x: room.width - 1, y: room.depth - 1 };
  const [top] = tileCorners({ x: 0, y: 0 });
  const [, , , backLeft] = tileCorners({ x: 0, y: last.y });
  const [, backRight] = tileCorners({ x: last.x, y: 0 });
  const [, , front] = tileCorners(last);
  return { top, backLeft, backRight, front };
}

/**
 * Fundo liso atrás das imagens do piso e das paredes, na cor média de cada
 * um: fecha as frestas entre os degraus dos pixels nas bordas. Inclui a
 * espessura do piso nas duas bordas da frente.
 */
export function roomBackdrop(room: Room): Polygon[] {
  const { top, backLeft, backRight, front } = roomCorners(room);
  const up = (p: Point) => raise(p, -WALL_HEIGHT);
  return [
    { points: [top, backLeft, up(backLeft), up(top)], fill: WALL_BASE_SHADE },
    { points: [top, backRight, up(backRight), up(top)], fill: WALL_BASE },
    { points: [top, backRight, front, backLeft], fill: FLOOR_BASE },
    {
      points: [backLeft, front, raise(front, FLOOR_THICKNESS), raise(backLeft, FLOOR_THICKNESS)],
      fill: FLOOR_SIDE_LEFT,
    },
    {
      points: [front, backRight, raise(backRight, FLOOR_THICKNESS), raise(front, FLOOR_THICKNESS)],
      fill: FLOOR_SIDE_RIGHT,
    },
  ];
}

/** Por cima das imagens: a sombra no pé das paredes e o contorno delas. */
export function roomPolygons(room: Room): Polygon[] {
  const { top, backLeft, backRight } = roomCorners(room);
  const { depth } = WALL_SHADOW;
  // Ao longo de cada parede, a sombra entra `depth` px de mundo no piso.
  const inLeft = (p: Point) => ({ x: p.x + depth, y: p.y + depth / 2 });
  const inRight = (p: Point) => ({ x: p.x - depth, y: p.y + depth / 2 });
  const inCorner = { x: top.x, y: top.y + depth };
  const shadow = { fill: WALL_SHADOW.color, alpha: WALL_SHADOW.alpha };
  const up = (p: Point) => raise(p, -WALL_HEIGHT);
  return [
    { points: [top, backLeft, inLeft(backLeft), inCorner], ...shadow },
    { points: [top, backRight, inRight(backRight), inCorner], ...shadow },
    { points: [top, backLeft, up(backLeft), up(top)], stroke: WALL_LINE },
    { points: [top, backRight, up(backRight), up(top)], stroke: WALL_LINE },
  ];
}

/** Destaque do piso ao mexer num móvel. */
export const HIGHLIGHT = {
  selected: { fill: 0x60d6ff, alpha: 0.35, stroke: 0x60d6ff },
  valid: { fill: 0x5ee38f, alpha: 0.45, stroke: 0x3fbf6e },
  invalid: { fill: 0xff6b6b, alpha: 0.5, stroke: 0xe04848 },
} as const;

/** Contorno do tile de destino. */
export const MARKER = { fill: 0xfff3a3, fillAlpha: 0.35, stroke: 0xffe14d };

export function markerPolygon(tile: Tile): Point[] {
  return tileCorners(tile);
}

/** Avatar provisório, com origem nos pés (centro do tile). */
export const AVATAR = {
  shadow: { x: 0, y: 0, radiusX: 15, radiusY: 7, color: 0x000000, alpha: 0.25 },
  body: { x: -10, y: -34, width: 20, height: 28, radius: 8, color: 0x3b82f6 },
  head: { x: 0, y: -42, radius: 9, color: 0xf2c5a0 },
} as const;
