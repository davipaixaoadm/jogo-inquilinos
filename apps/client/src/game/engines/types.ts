import type { Room, Tile } from '@inquilinos/shared';
import type { Sprite } from '../../art/sprite';
import type { Camera } from '../camera';
import type { ImageRect } from '../furniture';
import type { Point } from '../iso';

/** Id do avatar na ordem de desenho. */
export const AVATAR_ID = 'avatar';

/** Móvel para desenhar: a arte e onde ela cai no mundo. */
export interface FurnitureSprite {
  id: string;
  art: Sprite;
  rect: ImageRect;
}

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
  /** Troca os móveis da sala. */
  setFurniture(items: readonly FurnitureSprite[]): void;
  /** Ordem de desenho dos móveis e do avatar (`AVATAR_ID`), de trás para frente. */
  setDepthOrder(ids: readonly string[]): void;
  destroy(): void;
}

export interface ViewOptions {
  host: HTMLElement;
  room: Room;
  width: number;
  height: number;
  camera: Camera;
  /** Chamado a cada quadro com o tempo desde o anterior. */
  onFrame: (dtMs: number) => void;
}

export type CreateView = (options: ViewOptions) => Promise<SceneView>;
