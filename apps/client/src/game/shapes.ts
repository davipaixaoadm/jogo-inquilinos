import type { Room, Tile } from '@inquilinos/shared';
import { tileCorners, tileToWorld, type Point } from './iso';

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
const BLOCKED = 0x5a4a3c;
const BLOCKED_INNER = 0x463a2f;

function raise(p: Point, dy: number): Point {
  return { x: p.x, y: p.y + dy };
}

/** Piso, paredes e tiles bloqueados. Os bloqueados são provisórios, até os móveis chegarem. */
export function roomPolygons(room: Room, blocked: readonly Tile[] = []): Polygon[] {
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

  for (const tile of blocked) {
    const corners = tileCorners(tile);
    const center = tileToWorld(tile);
    polygons.push({ points: corners, fill: BLOCKED, stroke: FLOOR_LINE });
    polygons.push({
      points: corners.map((p) => ({
        x: center.x + (p.x - center.x) * 0.6,
        y: center.y + (p.y - center.y) * 0.6,
      })),
      fill: BLOCKED_INNER,
    });
  }
  return polygons;
}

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
