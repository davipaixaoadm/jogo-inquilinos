import type { Room } from '@inquilinos/shared';
import { tileCorners, tileToWorld, worldToTilePosition, type Point } from './iso';
import { FLOOR_THICKNESS, WALL_HEIGHT, WALL_THICKNESS } from './shapes';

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

/** Retângulo da sala no mundo, com as paredes (e a espessura delas) e a espessura do piso. */
export function roomBounds(room: Room): Bounds {
  const [top] = tileCorners({ x: 0, y: 0 });
  const [, , , left] = tileCorners({ x: 0, y: room.depth - 1 });
  const [, right] = tileCorners({ x: room.width - 1, y: 0 });
  const [, , bottom] = tileCorners({ x: room.width - 1, y: room.depth - 1 });
  // A espessura das paredes de fora vai para fora: as pontas saem dos lados e o canto sobe.
  const out = tileToWorld({ x: WALL_THICKNESS.outer, y: 0 });
  return {
    minX: left.x - out.x,
    maxX: right.x + out.x,
    minY: top.y - WALL_HEIGHT - 2 * out.y,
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

/** Zoom mínimo e máximo, em relação ao zoom que mostra a sala inteira. */
export const MIN_ZOOM_FACTOR = 0.75;
export const MAX_ZOOM_FACTOR = 3;

export interface ZoomLimits {
  min: number;
  max: number;
}

export function zoomLimits(fitZoom: number): ZoomLimits {
  return { min: fitZoom * MIN_ZOOM_FACTOR, max: fitZoom * MAX_ZOOM_FACTOR };
}

export function panCamera(camera: Camera, dx: number, dy: number): Camera {
  return { ...camera, x: camera.x + dx, y: camera.y + dy };
}

/**
 * Multiplica o zoom por `factor` mantendo parado o ponto `center` da tela
 * (o ponto entre os dedos na pinça).
 */
export function zoomCameraAt(
  camera: Camera,
  center: Point,
  factor: number,
  limits: ZoomLimits,
): Camera {
  const zoom = Math.min(Math.max(camera.zoom * factor, limits.min), limits.max);
  const world = screenToWorld(camera, center);
  return { zoom, x: center.x - world.x * zoom, y: center.y - world.y * zoom };
}

/**
 * Impede que a sala suma da tela: o centro da tela tem que ficar sobre o piso
 * (dentro do losango da sala, não só do retângulo, que tem cantos vazios).
 */
export function clampCamera(camera: Camera, room: Room, width: number, height: number): Camera {
  const center = worldToTilePosition(screenToWorld(camera, { x: width / 2, y: height / 2 }));
  const world = tileToWorld({
    x: Math.min(Math.max(center.x, -0.5), room.width - 0.5),
    y: Math.min(Math.max(center.y, -0.5), room.depth - 0.5),
  });
  return {
    zoom: camera.zoom,
    x: width / 2 - world.x * camera.zoom,
    y: height / 2 - world.y * camera.zoom,
  };
}
