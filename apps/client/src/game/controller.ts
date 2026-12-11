import {
  createRoom,
  findPath,
  isInsideRoom,
  occupiedTiles,
  sameTile,
  type PlacedFurniture,
  type Tile,
} from '@inquilinos/shared';
import { furnitureArt } from '../furniture/art';
import {
  clampCamera,
  fitCamera,
  panCamera,
  screenToWorld,
  zoomCameraAt,
  zoomLimits,
  type Camera,
} from './camera';
import { depthOrder } from './depth';
import { avatarBox, furnitureBox, furnitureRect } from './furniture';
import { listenGestures } from './gestures';
import { tileToWorld, worldToTile } from './iso';
import { Walker } from './walker';
import { AVATAR_ID, type CreateView, type SceneView } from './engines/types';

export interface GameStats {
  fps: number;
}

/** Kitnet: 6 tiles no eixo x e 8 no eixo y (ver docs/GDD.md). */
const KITNET_WIDTH = 6;
const KITNET_DEPTH = 8;

/**
 * Móveis de teste: uma cama como foi desenhada (cabeceira na parede da direita)
 * e outra girada (na parede da esquerda). Ficam fixos até dar para colocar,
 * mover e guardar pelo toque.
 */
const TEST_FURNITURE: readonly PlacedFurniture[] = [
  { id: 'cama-1', type: 'cama', x: 4, y: 0, direction: 0 },
  { id: 'cama-2', type: 'cama', x: 0, y: 5, direction: 1 },
];

/**
 * Kitnet: tocar no piso para andar (desviando dos móveis),
 * arrastar para mover a câmera, pinça para zoom.
 * Devolve a função que desmonta o jogo.
 */
export async function startGame(
  host: HTMLElement,
  createView: CreateView,
  onStats?: (stats: GameStats) => void,
): Promise<() => void> {
  const room = createRoom(KITNET_WIDTH, KITNET_DEPTH);
  const furniture = TEST_FURNITURE;
  const blocked = new Set(furniture.flatMap(occupiedTiles).map((t) => `${t.x},${t.y}`));
  const furnitureBoxes = furniture.map(furnitureBox);
  const depthIds = [...furniture.map((f) => f.id), AVATAR_ID];
  let lastOrder = '';
  /** Reordena móveis e avatar quando o avatar anda (só manda se mudar). */
  const updateDepth = () => {
    const boxes = [...furnitureBoxes, avatarBox(walker.position)];
    const order = depthOrder(boxes).map((i) => depthIds[i]!);
    const key = order.join(',');
    if (key === lastOrder) return;
    lastOrder = key;
    view?.setDepthOrder(order);
  };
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
    updateDepth();

    frames++;
    elapsed += dtMs;
    if (elapsed >= 500) {
      onStats?.({ fps: Math.round((frames * 1000) / elapsed) });
      frames = 0;
      elapsed = 0;
    }
  };

  view = await createView({ host, room, width, height, camera, onFrame });
  view.setFurniture(
    furniture.map((placed) => {
      const art = furnitureArt(placed.type);
      return { id: placed.id, art, rect: furnitureRect(placed, art) };
    }),
  );
  view.setAvatar(tileToWorld(walker.position));
  updateDepth();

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
