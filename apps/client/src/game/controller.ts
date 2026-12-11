import { createRoom, isInsideRoom, sameTile, type Tile } from '@inquilinos/shared';
import { fitCamera, screenToWorld } from './camera';
import { tileToWorld, worldToTile } from './iso';
import { listenTaps } from './tap';
import { Walker } from './walker';
import type { CreateView, SceneView } from './engines/types';

export interface GameStats {
  fps: number;
}

/**
 * Protótipo da fase 0: sala 4×4, tocar no piso para andar.
 * Devolve a função que desmonta o jogo.
 */
export async function startGame(
  host: HTMLElement,
  createView: CreateView,
  onStats?: (stats: GameStats) => void,
): Promise<() => void> {
  const room = createRoom(4, 4);
  const walker = new Walker({ x: 1, y: 1 });
  let camera = fitCamera(room, host.clientWidth, host.clientHeight);
  let marker: Tile | null = null;
  let view: SceneView | null = null;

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

  view = await createView({
    host,
    room,
    width: host.clientWidth,
    height: host.clientHeight,
    camera,
    onFrame,
  });
  view.setAvatar(tileToWorld(walker.position));

  const stopTaps = listenTaps(host, (point) => {
    const tile = worldToTile(screenToWorld(camera, point));
    if (!isInsideRoom(room, tile)) return;
    if (sameTile(tile, walker.destination) && !walker.isWalking) return;
    walker.walkTo(tile);
    marker = tile;
  });

  const resizeObserver = new ResizeObserver(() => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (width === 0 || height === 0) return;
    camera = fitCamera(room, width, height);
    view?.resize(width, height);
    view?.setCamera(camera);
  });
  resizeObserver.observe(host);

  return () => {
    resizeObserver.disconnect();
    stopTaps();
    view?.destroy();
    view = null;
  };
}
