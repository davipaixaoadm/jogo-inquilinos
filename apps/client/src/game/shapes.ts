import type { Room, Tile } from '@inquilinos/shared';
import { tileCorners, type Point } from './iso';

/**
 * Geometria da cena descrita sem depender do motor.
 * O motor (PixiJS) só percorre estas listas e desenha.
 * É provisório: na fase 1 o piso, as paredes e o avatar viram sprites.
 */

export const BACKGROUND = 0x1d2433;
export const WALL_HEIGHT = 72;
export const FLOOR_THICKNESS = 10;

export interface Polygon {
  points: Point[];
  fill: number;
  stroke?: number;
}

const FLOOR_A = 0xc9a77c;
const FLOOR_B = 0xbf9b6d;
const FLOOR_LINE = 0xa88458;
const FLOOR_SIDE_LEFT = 0x8a6a45;
const FLOOR_SIDE_RIGHT = 0x77593a;
const WALL_LEFT = 0x9fb4c7;
const WALL_RIGHT = 0xb9cad8;
const WALL_LINE = 0x7f95a8;

function raise(p: Point, dy: number): Point {
  return { x: p.x, y: p.y + dy };
}

/** Piso e paredes. */
export function roomPolygons(room: Room): Polygon[] {
  const last = { x: room.width - 1, y: room.depth - 1 };
  const [top] = tileCorners({ x: 0, y: 0 });
  const [, , , backLeft] = tileCorners({ x: 0, y: last.y });
  const [, backRight] = tileCorners({ x: last.x, y: 0 });
  const [, , front] = tileCorners(last);

  const polygons: Polygon[] = [
    // Paredes nas duas bordas do fundo.
    {
      points: [top, backLeft, raise(backLeft, -WALL_HEIGHT), raise(top, -WALL_HEIGHT)],
      fill: WALL_LEFT,
      stroke: WALL_LINE,
    },
    {
      points: [top, backRight, raise(backRight, -WALL_HEIGHT), raise(top, -WALL_HEIGHT)],
      fill: WALL_RIGHT,
      stroke: WALL_LINE,
    },
    // Espessura do piso nas duas bordas da frente.
    {
      points: [backLeft, front, raise(front, FLOOR_THICKNESS), raise(backLeft, FLOOR_THICKNESS)],
      fill: FLOOR_SIDE_LEFT,
    },
    {
      points: [front, backRight, raise(backRight, FLOOR_THICKNESS), raise(front, FLOOR_THICKNESS)],
      fill: FLOOR_SIDE_RIGHT,
    },
  ];

  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) {
      polygons.push({
        points: tileCorners({ x, y }),
        fill: (x + y) % 2 === 0 ? FLOOR_A : FLOOR_B,
        stroke: FLOOR_LINE,
      });
    }
  }
  return polygons;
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
