import type { Room } from '@inquilinos/shared';
import { tileCorners, type Point } from './iso';
import { FLOOR_THICKNESS, WALL_HEIGHT } from './shapes';

/** Tela = mundo × zoom + (x, y). Tudo em px CSS. */
export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Retângulo da sala no mundo, com paredes e espessura do piso. */
export function roomBounds(room: Room): Bounds {
  const [top] = tileCorners({ x: 0, y: 0 });
  const [, , , left] = tileCorners({ x: 0, y: room.depth - 1 });
  const [, right] = tileCorners({ x: room.width - 1, y: 0 });
  const [, , bottom] = tileCorners({ x: room.width - 1, y: room.depth - 1 });
  return {
    minX: left.x,
    maxX: right.x,
    minY: top.y - WALL_HEIGHT,
    maxY: bottom.y + FLOOR_THICKNESS,
  };
}

/** Câmera que centraliza a sala inteira na área visível. */
export function fitCamera(room: Room, width: number, height: number): Camera {
  const b = roomBounds(room);
  const roomWidth = b.maxX - b.minX;
  const roomHeight = b.maxY - b.minY;
  const zoom = Math.min(
    Math.max(Math.min((width * 0.9) / roomWidth, (height * 0.8) / roomHeight), 0.5),
    3,
  );
  return {
    zoom,
    x: width / 2 - ((b.minX + b.maxX) / 2) * zoom,
    y: height / 2 - ((b.minY + b.maxY) / 2) * zoom,
  };
}

export function screenToWorld(camera: Camera, point: Point): Point {
  return { x: (point.x - camera.x) / camera.zoom, y: (point.y - camera.y) / camera.zoom };
}

export function worldToScreen(camera: Camera, point: Point): Point {
  return { x: point.x * camera.zoom + camera.x, y: point.y * camera.zoom + camera.y };
}
