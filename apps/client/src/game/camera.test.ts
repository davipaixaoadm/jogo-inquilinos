import { describe, expect, it } from 'vitest';
import { createRoom } from '@inquilinos/shared';
import { fitCamera, roomBounds, screenToWorld, worldToScreen } from './camera';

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
