import { describe, expect, it } from 'vitest';
import { createRoom } from '@inquilinos/shared';
import {
  clampCamera,
  fitCamera,
  panCamera,
  roomBounds,
  screenToWorld,
  worldToScreen,
  zoomCameraAt,
  zoomLimits,
} from './camera';
import { worldToTilePosition } from './iso';

describe('câmera', () => {
  const room = createRoom(4, 4);

  it('centraliza a sala na tela', () => {
    const camera = fitCamera(room, 390, 700);
    const b = roomBounds(room);
    const center = worldToScreen(camera, { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });
    expect(center.x).toBeCloseTo(195);
    expect(center.y).toBeCloseTo(350);
  });

  it('a sala cabe na largura do celular', () => {
    const camera = fitCamera(room, 390, 700);
    const b = roomBounds(room);
    expect((b.maxX - b.minX) * camera.zoom).toBeLessThanOrEqual(390);
  });

  it('tela → mundo → tela é ida e volta', () => {
    const camera = fitCamera(room, 390, 700);
    const point = { x: 123, y: 456 };
    const back = worldToScreen(camera, screenToWorld(camera, point));
    expect(back.x).toBeCloseTo(point.x);
    expect(back.y).toBeCloseTo(point.y);
  });
});

describe('arrastar, zoom e limites', () => {
  const room = createRoom(4, 4);
  const width = 390;
  const height = 700;
  const fit = fitCamera(room, width, height);
  const limits = zoomLimits(fit.zoom);

  it('arrastar move a câmera junto com o dedo', () => {
    expect(panCamera(fit, 30, -10)).toEqual({ ...fit, x: fit.x + 30, y: fit.y - 10 });
  });

  it('o ponto entre os dedos fica parado no zoom', () => {
    const center = { x: 100, y: 200 };
    const before = screenToWorld(fit, center);
    const zoomed = zoomCameraAt(fit, center, 2, limits);
    expect(zoomed.zoom).toBeCloseTo(fit.zoom * 2);
    const after = worldToScreen(zoomed, before);
    expect(after.x).toBeCloseTo(center.x);
    expect(after.y).toBeCloseTo(center.y);
  });

  it('o zoom respeita o mínimo e o máximo', () => {
    const center = { x: 195, y: 350 };
    expect(zoomCameraAt(fit, center, 100, limits).zoom).toBeCloseTo(limits.max);
    expect(zoomCameraAt(fit, center, 0.01, limits).zoom).toBeCloseTo(limits.min);
  });

  it('a sala não sai da tela: o centro da tela fica sobre o piso', () => {
    for (const [dx, dy] of [
      [5000, -5000],
      [-5000, -5000],
      [5000, 5000],
      [-5000, 5000],
      [0, 9000],
    ] as const) {
      const far = clampCamera(panCamera(fit, dx, dy), room, width, height);
      const center = worldToTilePosition(screenToWorld(far, { x: width / 2, y: height / 2 }));
      expect(center.x).toBeGreaterThanOrEqual(-0.5 - 1e-9);
      expect(center.x).toBeLessThanOrEqual(room.width - 0.5 + 1e-9);
      expect(center.y).toBeGreaterThanOrEqual(-0.5 - 1e-9);
      expect(center.y).toBeLessThanOrEqual(room.depth - 0.5 + 1e-9);
    }
  });

  it('não mexe na câmera que já está dentro do limite', () => {
    const clamped = clampCamera(fit, room, width, height);
    expect(clamped.x).toBeCloseTo(fit.x);
    expect(clamped.y).toBeCloseTo(fit.y);
  });
});
