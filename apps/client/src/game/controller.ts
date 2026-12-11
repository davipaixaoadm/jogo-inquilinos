import { createRoom, findPath, isInsideRoom, sameTile, type Tile } from '@inquilinos/shared';
import {
  clampCamera,
  fitCamera,
  panCamera,
  screenToWorld,
  zoomCameraAt,
  zoomLimits,
  type Camera,
} from './camera';
import { listenGestures } from './gestures';
import { tileToWorld, worldToTile } from './iso';
import { Walker } from './walker';
import type { CreateView, SceneView } from './engines/types';

export interface GameStats {
  fps: number;
}

/** Kitnet: 6 tiles no eixo x e 8 no eixo y (ver docs/GDD.md). */
const KITNET_WIDTH = 6;
const KITNET_DEPTH = 8;

/**
 * Tiles bloqueados só para testar o pathfinding: uma barreira no meio da sala.
 * Saem quando os móveis passarem a bloquear o caminho.
 */
const TEST_BLOCKED: readonly Tile[] = [
  { x: 1, y: 4 },
  { x: 2, y: 4 },
  { x: 3, y: 4 },
  { x: 4, y: 4 },
];

/**
 * Kitnet: tocar no piso para andar (desviando do que bloqueia),
 * arrastar para mover a câmera, pinça para zoom.
 * Devolve a função que desmonta o jogo.
 */
export async function startGame(
  host: HTMLElement,
  createView: CreateView,
  onStats?: (stats: GameStats) => void,
): Promise<() => void> {
  const room = createRoom(KITNET_WIDTH, KITNET_DEPTH);
  const blocked = new Set(TEST_BLOCKED.map((t) => `${t.x},${t.y}`));
  const isWalkable = (tile: Tile) =>
    isInsideRoom(room, tile) && !blocked.has(`${tile.x},${tile.y}`);
  const walker = new Walker({ x: 1, y: 1 });
  let marker: Tile | null = null;
  let view: SceneView | null = null;

  let width = host.clientWidth;
  let height = host.clientHeight;
  let camera = fitCamera(room, width, height);
  let limits = zoomLimits(camera.zoom);
  /** Enquanto o jogador não mexer na câmera, ela sempre enquadra a sala inteira. */
  let userMovedCamera = false;

  const moveCamera = (next: Camera) => {
    userMovedCamera = true;
    camera = clampCamera(next, room, width, height);
    view?.setCamera(camera);
  };

  let frames = 0;
  let elapsed = 0;

  const onFrame = (dtMs: number) => {
    walker.update(dtMs);
    if (!walker.isWalking) marker = null;
    view?.setAvatar(tileToWorld(walker.position));
    view?.setMarker(marker);

    frames++;
    elapsed += dtMs;
    if (elapsed >= 500) {
      onStats?.({ fps: Math.round((frames * 1000) / elapsed) });
      frames = 0;
      elapsed = 0;
    }
  };

  view = await createView({ host, room, blocked: TEST_BLOCKED, width, height, camera, onFrame });
  view.setAvatar(tileToWorld(walker.position));

  const stopGestures = listenGestures(host, {
    onTap: (point) => {
      const tile = worldToTile(screenToWorld(camera, point));
      if (sameTile(tile, walker.destination)) return;
      // Tile bloqueado, fora da sala ou sem caminho: o avatar não sai do lugar.
      const path = findPath(walker.pathStart, tile, isWalkable);
      if (!path) return;
      walker.follow(path);
      marker = tile;
    },
    onPan: (dx, dy) => moveCamera(panCamera(camera, dx, dy)),
    onZoom: (center, factor) => moveCamera(zoomCameraAt(camera, center, factor, limits)),
  });

  const resizeObserver = new ResizeObserver(() => {
    const newWidth = host.clientWidth;
    const newHeight = host.clientHeight;
    if (newWidth === 0 || newHeight === 0) return;
    if (newWidth === width && newHeight === height) return;

    const fit = fitCamera(room, newWidth, newHeight);
    limits = zoomLimits(fit.zoom);
    if (userMovedCamera) {
      // Mantém no centro da tela o mesmo ponto da sala e o mesmo zoom.
      const center = screenToWorld(camera, { x: width / 2, y: height / 2 });
      const zoom = Math.min(Math.max(camera.zoom, limits.min), limits.max);
      camera = clampCamera(
        { zoom, x: newWidth / 2 - center.x * zoom, y: newHeight / 2 - center.y * zoom },
        room,
        newWidth,
        newHeight,
      );
    } else {
      camera = fit;
    }
    width = newWidth;
    height = newHeight;
    view?.resize(width, height);
    view?.setCamera(camera);
  });
  resizeObserver.observe(host);

  return () => {
    resizeObserver.disconnect();
    stopGestures();
    view?.destroy();
    view = null;
  };
}
