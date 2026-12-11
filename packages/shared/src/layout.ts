import {
  FURNITURE_TYPES,
  isDirection,
  isFloorItem,
  occupiedTiles,
  type Direction,
  type PlacedFurniture,
} from './furniture';
import { isInsideRoom, type Room, type Tile } from './room';

/**
 * Móveis de uma sala: os colocados e os guardados. As mudanças são funções
 * puras que devolvem um layout novo (ou null se não pode), para o servidor
 * validar com as mesmas regras quando o jogo ficar online.
 */

/** Móvel guardado (fora da sala). */
export interface StoredFurniture {
  id: string;
  type: string;
}

export interface RoomLayout {
  placed: PlacedFurniture[];
  stored: StoredFurniture[];
}

/** Para onde o móvel vai: lugar e direção. */
export interface FurnitureMove {
  id: string;
  x: number;
  y: number;
  direction: Direction;
}

const tileKey = (tile: Tile) => `${tile.x},${tile.y}`;

/**
 * O móvel cabe ali: todo dentro da sala e sem encostar em outro da mesma
 * camada (ele mesmo não conta). Tapete fica embaixo de objeto, e objeto em
 * cima de tapete; tapete em cima de tapete, não.
 */
export function canPlace(
  room: Room,
  placed: readonly PlacedFurniture[],
  candidate: PlacedFurniture,
): boolean {
  const floor = isFloorItem(candidate);
  const taken = new Set(
    placed
      .filter((other) => other.id !== candidate.id && isFloorItem(other) === floor)
      .flatMap(occupiedTiles)
      .map(tileKey),
  );
  return occupiedTiles(candidate).every(
    (tile) => isInsideRoom(room, tile) && !taken.has(tileKey(tile)),
  );
}

/** Tiles onde o avatar não passa: os dos objetos (o tapete não bloqueia). */
export function blockedTiles(placed: readonly PlacedFurniture[]): Tile[] {
  return placed.filter((p) => !isFloorItem(p)).flatMap(occupiedTiles);
}

/** Põe na sala um móvel guardado, ou muda de lugar ou de direção um que já está nela. */
export function putFurniture(
  room: Room,
  layout: RoomLayout,
  move: FurnitureMove,
): RoomLayout | null {
  const current = layout.placed.find((p) => p.id === move.id);
  const stored = layout.stored.find((s) => s.id === move.id);
  const type = current?.type ?? stored?.type;
  if (!type || !isDirection(FURNITURE_TYPES[type]!, move.direction)) return null;
  const next: PlacedFurniture = { ...move, type };
  if (!canPlace(room, layout.placed, next)) return null;
  return {
    placed: current
      ? layout.placed.map((p) => (p.id === move.id ? next : p))
      : [...layout.placed, next],
    stored: layout.stored.filter((s) => s.id !== move.id),
  };
}

/** Tira o móvel da sala e guarda. */
export function storeFurniture(layout: RoomLayout, id: string): RoomLayout | null {
  const current = layout.placed.find((p) => p.id === id);
  if (!current) return null;
  return {
    placed: layout.placed.filter((p) => p.id !== id),
    stored: [...layout.stored, { id, type: current.type }],
  };
}

/**
 * Lugar livre mais perto de `near` para o móvel na direção dada.
 * `isFree` recusa tiles a mais (por exemplo, onde o avatar está).
 */
export function findFreeSpot(
  room: Room,
  placed: readonly PlacedFurniture[],
  item: { id: string; type: string; direction: Direction },
  near: Tile,
  isFree: (tile: Tile) => boolean = () => true,
): Tile | null {
  let best: Tile | null = null;
  let bestDistance = Infinity;
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) {
      const candidate: PlacedFurniture = { ...item, x, y };
      if (!canPlace(room, placed, candidate)) continue;
      if (!occupiedTiles(candidate).every(isFree)) continue;
      const distance = (x - near.x) ** 2 + (y - near.y) ** 2;
      if (distance < bestDistance) {
        best = { x, y };
        bestDistance = distance;
      }
    }
  }
  return best;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asStored(value: unknown): StoredFurniture | null {
  if (!isRecord(value)) return null;
  const { id, type } = value;
  if (typeof id !== 'string' || id === '' || typeof type !== 'string') return null;
  if (!FURNITURE_TYPES[type]) return null;
  return { id, type };
}

/**
 * Lê um layout salvo (ou vindo de fora) e deixa válido: ignora o que não
 * for móvel conhecido e ids repetidos; o que não couber na sala é guardado.
 */
export function sanitizeLayout(room: Room, data: unknown): RoomLayout {
  const layout: RoomLayout = { placed: [], stored: [] };
  if (!isRecord(data)) return layout;
  const seen = new Set<string>();
  const placed = Array.isArray(data.placed) ? data.placed : [];
  const stored = Array.isArray(data.stored) ? data.stored : [];

  for (const value of placed) {
    const item = asStored(value);
    if (!item || seen.has(item.id) || !isRecord(value)) continue;
    seen.add(item.id);
    const { x, y, direction } = value;
    const candidate = { ...item, x, y, direction } as PlacedFurniture;
    const valid =
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      isDirection(FURNITURE_TYPES[item.type]!, direction) &&
      canPlace(room, layout.placed, candidate);
    if (valid) layout.placed.push(candidate);
    else layout.stored.push(item);
  }
  for (const value of stored) {
    const item = asStored(value);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    layout.stored.push(item);
  }
  return layout;
}
