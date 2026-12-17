import type { Room, Tile } from '@inquilinos/shared';
import type { Sprite } from '../../art/sprite';
import type { AvatarImage } from '../../avatar/compose';
import type { RoomSurface, WallPiece } from '../surfaces';
import type { Camera } from '../camera';
import type { ImageRect } from '../furniture';
import type { Point } from '../iso';

/** Id do avatar na ordem de desenho. */
export const AVATAR_ID = 'avatar';
/** Id das canelas do avatar sentado de costas na ordem de desenho (logo antes do assento). */
export const AVATAR_LEGS_ID = 'avatar-canelas';

/** Móvel para desenhar: a arte e onde ela cai no mundo. */
export interface FurnitureSprite {
  id: string;
  art: Sprite;
  rect: ImageRect;
  /** Opacidade: o móvel sendo arrastado fica um pouco transparente. */
  alpha?: number;
  /** Cor multiplicada sobre a arte (avermelha quando o lugar não serve). */
  tint?: number;
  /** Item do piso (tapete): fica numa camada embaixo do destaque e dos objetos. */
  floor?: boolean;
  /**
   * Item numa parede de fora (quadro): fica numa camada logo acima delas, atrás
   * de tudo. Numa parede de dentro, fica com os objetos, logo depois do trecho.
   */
  wall?: boolean;
}

/** Desenho do avatar: a imagem (virada para a direita), se espelha e onde ficam os pés nela. */
export interface AvatarArt {
  image: AvatarImage;
  mirrored: boolean;
  /**
   * Ponto da imagem que fica na posição do avatar: embaixo dos pés, ou
   * (sentado) abaixo do quadril na altura do assento.
   */
  feet: Point;
  /** A sombra no chão (some sentado: o assento está embaixo). */
  shadow: boolean;
  /**
   * Sentado de costas: as canelas, que ficam do outro lado do assento. Vão à
   * parte, antes dele na ordem (`AVATAR_LEGS_ID`), e só a ponta aparece embaixo
   * dele. Do tamanho de `image` (que fica sem elas), no mesmo ponto. Null: o
   * avatar inteiro está em `image`.
   */
  legs: AvatarImage | null;
}

/** Trecho de parede de dentro para desenhar. */
export interface WallSprite extends WallPiece {
  id: string;
  /** Cor multiplicada sobre o trecho (escurece o de um cômodo fora de foco). */
  tint?: number;
}

/** Destaque no piso: móvel selecionado, lugar válido ou inválido ao arrastar. */
export type HighlightKind = 'selected' | 'valid' | 'invalid';

export interface HighlightOptions {
  /** Só contorna os tiles, sem pintar: para o tapete selecionado continuar à vista. */
  outlineOnly?: boolean;
  /**
   * Sobe o destaque (px de mundo) para o tampo de um móvel: fica por cima
   * dos móveis, só com o contorno.
   */
  lift?: number;
  /**
   * Item de parede: o destaque vai na parede, em cima dos tiles encostados
   * nela (0: a parede da direita, y = 0; 1: a da esquerda, x = 0).
   */
  wall?: 0 | 1;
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
  /** Troca o desenho do avatar (a direção e o passo). */
  setAvatarArt(art: AvatarArt): void;
  /** Esconde o avatar (na reforma, a casa aparece vazia). */
  setAvatarVisible(visible: boolean): void;
  setMarker(tile: Tile | null): void;
  /**
   * Pinta tiles do piso (por baixo dos móveis e por cima dos tapetes). Lista
   * vazia apaga.
   */
  setHighlight(tiles: readonly Tile[], kind: HighlightKind, options?: HighlightOptions): void;
  /** Troca o piso e as paredes (imagens montadas em `game/surfaces.ts`). */
  setSurfaces(surfaces: readonly RoomSurface[]): void;
  /**
   * Sombra por cima do piso, dos tapetes e das paredes de fora (os cômodos
   * fora de foco), embaixo dos objetos. Lista vazia apaga.
   */
  setShade(polygons: readonly Point[][]): void;
  /** Linhas finas no piso (as guias da obra, entre os tiles), por cima da sombra. Lista vazia apaga. */
  setGuides(lines: readonly Point[][]): void;
  /**
   * Troca os trechos de parede de dentro. Ficam na camada dos objetos e entram
   * na ordem de desenho (`setDepthOrder`) pelo id.
   */
  setWalls(pieces: readonly WallSprite[]): void;
  /** Troca os móveis da sala. */
  setFurniture(items: readonly FurnitureSprite[]): void;
  /** Troca só o desenho de um móvel já na sala, do mesmo tamanho (a porta abrindo). */
  setFurnitureArt(id: string, art: Sprite): void;
  /** Ordem de desenho dos móveis e do avatar (`AVATAR_ID`), de trás para frente (os tapetes, na camada deles). */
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
