import {
  behindEdge,
  edgeBetween,
  sameEdge,
  zoneAt,
  type Edge,
  type Room,
  type Tile,
} from '@inquilinos/shared';
import type { Point } from './iso';

/**
 * Porta que abre sozinha (ver docs/GDD.md): abre quando o avatar vai passar
 * pelo vão (o passo atual ou o próximo atravessa a borda), fica aberta
 * enquanto ele está perto e fecha quando ele se afasta. Só o desenho muda: a
 * porta nunca bloqueia o caminho. Nada disso é gravado.
 */
export interface DoorState {
  /** 0 fechada, 1 aberta. */
  open: number;
  /** O avatar passou (ou vai passar): a porta abre e espera ele se afastar. */
  held: boolean;
}

export const CLOSED_DOOR: DoorState = { open: 0, held: false };
/** Tempo para abrir e para fechar a porta inteira (ms). */
export const DOOR_OPEN_MS = 240;
export const DOOR_CLOSE_MS = 360;
/** Depois de passar, a porta fecha quando o avatar fica mais longe que isso do meio do vão (tiles). */
export const DOOR_HOLD_DISTANCE = 0.9;

/** Meio do vão, em coordenadas de tile. */
export function edgeMiddle(edge: Edge): Point {
  return edge.direction === 0 ? { x: edge.x, y: edge.y - 0.5 } : { x: edge.x - 0.5, y: edge.y };
}

/** Algum dos passos (tiles em sequência) atravessa a borda? */
export function crossesEdge(steps: readonly Tile[], edge: Edge): boolean {
  for (let i = 1; i < steps.length; i++) {
    const between = edgeBetween(steps[i - 1]!, steps[i]!);
    if (between && sameEdge(between, edge)) return true;
  }
  return false;
}

/**
 * A porta depois de `dtMs`: `steps` são os tiles do passo atual e do próximo
 * do avatar (`Walker.nextSteps`) e `avatar` a posição dele.
 */
export function updateDoor(
  state: DoorState,
  edge: Edge,
  steps: readonly Tile[],
  avatar: Point,
  dtMs: number,
): DoorState {
  const middle = edgeMiddle(edge);
  const near = Math.hypot(avatar.x - middle.x, avatar.y - middle.y) < DOOR_HOLD_DISTANCE;
  const held = crossesEdge(steps, edge) || (state.held && near);
  const open = held
    ? Math.min(1, state.open + dtMs / DOOR_OPEN_MS)
    : Math.max(0, state.open - dtMs / DOOR_CLOSE_MS);
  return open === state.open && held === state.held ? state : { open, held };
}

/** Qual desenho mostrar (0 fechada, `count - 1` aberta). */
export function doorFrame(state: DoorState, count: number): number {
  return Math.round(state.open * (count - 1));
}

/** Os dois tiles do vão: o de trás da borda e o dela (o da frente). */
export function edgeSides(edge: Edge): [Tile, Tile] {
  return [behindEdge(edge), { x: edge.x, y: edge.y }];
}

/**
 * Tocar na porta (ou no vão) de uma parede de dentro: o avatar atravessa e
 * para no tile do outro lado, o do outro cômodo. Se os dois lados são do
 * cômodo dele, ou nenhum é, vai para o mais longe pelo caminho (o que passa
 * pelo vão). `pathTo` é o caminho de `from` até o tile, ou null se não chega.
 * Null: o outro lado não tem caminho (um móvel no meio).
 */
export function throughDoor(
  room: Room,
  edge: Edge,
  from: Tile,
  pathTo: (tile: Tile) => Tile[] | null,
): { tile: Tile; path: Tile[] } | null {
  const here = zoneAt(room, from);
  const sides = edgeSides(edge).map((tile) => ({ tile, path: pathTo(tile) }));
  const other = sides.filter(({ tile }) => zoneAt(room, tile) !== here);
  const candidates = other.length === 1 ? other : sides;
  let best: { tile: Tile; path: Tile[] } | null = null;
  for (const { tile, path } of candidates) {
    if (path && (!best || path.length > best.path.length)) best = { tile, path };
  }
  return best;
}
