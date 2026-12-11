import type { Room, Tile } from '@inquilinos/shared';
import type { Camera } from '../camera';
import type { Point } from '../iso';

/**
 * O que o jogo pede ao motor de renderização. Só desenho: regras, toque e
 * câmera ficam fora do motor, para dar para trocar de motor sem reescrever o jogo.
 */
export interface SceneView {
  /** Tamanho da área visível em px CSS. */
  resize(width: number, height: number): void;
  setCamera(camera: Camera): void;
  /** Pés do avatar em coordenadas de mundo. */
  setAvatar(world: Point): void;
  setMarker(tile: Tile | null): void;
  destroy(): void;
}

export interface ViewOptions {
  host: HTMLElement;
  room: Room;
  /** Tiles bloqueados (provisório, até os móveis). */
  blocked: readonly Tile[];
  width: number;
  height: number;
  camera: Camera;
  /** Chamado a cada quadro com o tempo desde o anterior. */
  onFrame: (dtMs: number) => void;
}

export type CreateView = (options: ViewOptions) => Promise<SceneView>;
