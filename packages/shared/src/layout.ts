import {
  FURNITURE_TYPES,
  furnitureType,
  isDirection,
  occupiedTiles,
  type Direction,
  type Footprint,
  type PlacedFurniture,
} from './furniture';
import { edgeKind, isInsideRoom, isOuterEdge, type Edge, type Room, type Tile } from './room';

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

/** Para onde o móvel vai: lugar, direção e, se for em cima de um tampo, o móvel embaixo. */
export interface FurnitureMove {
  id: string;
  x: number;
  y: number;
  direction: Direction;
  on?: string;
}

const tileKey = (tile: Tile) => `${tile.x},${tile.y}`;

/** Itens em cima do móvel. */
export function itemsOn(placed: readonly PlacedFurniture[], id: string): PlacedFurniture[] {
  return placed.filter((p) => p.on === id);
}

/**
 * O móvel cabe ali (ele mesmo e o que está em cima dele não contam).
 *
 * No chão: todo dentro da sala, sem passar por cima de uma parede (nem de um
 * vão) e sem encostar em outro da mesma camada. Tapete fica embaixo de
 * objeto, e objeto em cima de tapete; tapete em cima de tapete, não. Em cima
 * de um tampo (`on`): o item é pequeno, o de baixo tem tampo e está no chão, e
 * o item fica todo dentro dos tiles dele, sem encostar em outro item do mesmo
 * tampo. Na parede: cada tile tem parede (sem vão) na borda de trás da
 * direção (0: a do lado y − 1; 1: a do lado x − 1), sem outro item ali; a
 * porta vai num vão (`fitsEdge`).
 */
export function canPlace(
  room: Room,
  placed: readonly PlacedFurniture[],
  candidate: PlacedFurniture,
): boolean {
  const others = placed.filter((o) => o.id !== candidate.id && o.on !== candidate.id);
  if (candidate.on !== undefined) {
    const base = others.find((o) => o.id === candidate.on);
    if (!base || base.on !== undefined) return false;
    if (!furnitureType(base.type).hasTop || !furnitureType(candidate.type).fitsOnTop) return false;
    if (placed.some((o) => o.on === candidate.id)) return false; // não empilha dois andares
    const top = new Set(occupiedTiles(base).map(tileKey));
    const taken = new Set(itemsOn(others, base.id).flatMap(occupiedTiles).map(tileKey));
    return occupiedTiles(candidate).every((t) => top.has(tileKey(t)) && !taken.has(tileKey(t)));
  }
  const layer = furnitureType(candidate.type).layer;
  const wall = layer === 'wall';
  if (wall && candidate.direction > 1) return false;
  const onWall = (tile: Tile) =>
    fitsEdge(room, candidate.type, { ...tile, direction: candidate.direction as 0 | 1 });
  const tiles = occupiedTiles(candidate);
  const mine = new Set(tiles.map(tileKey));
  // Um móvel do chão não fica em cima de uma parede: entre dois tiles dele não pode ter nada.
  const crossesWall = (tile: Tile) =>
    ([0, 1] as const).some((direction) => {
      const behind = direction === 0 ? { x: tile.x, y: tile.y - 1 } : { x: tile.x - 1, y: tile.y };
      return mine.has(tileKey(behind)) && edgeKind(room, { ...tile, direction }) !== 'none';
    });
  const taken = new Set(
    others
      .filter(
        (o) =>
          o.on === undefined &&
          furnitureType(o.type).layer === layer &&
          (!wall || o.direction === candidate.direction),
      )
      .flatMap(occupiedTiles)
      .map(tileKey),
  );
  return tiles.every(
    (tile) =>
      isInsideRoom(room, tile) &&
      (wall ? onWall(tile) : !crossesWall(tile)) &&
      !taken.has(tileKey(tile)),
  );
}

/**
 * O item da camada da parede cabe nesta borda? O quadro, numa parede sem vão;
 * a porta, num vão (de dentro ou a entrada); a janela, numa parede de fora
 * sem vão.
 */
export function fitsEdge(room: Room, typeId: string, edge: Edge): boolean {
  const { mount } = furnitureType(typeId);
  const kind = edgeKind(room, edge);
  if (mount === 'opening') return kind === 'opening';
  return kind === 'wall' && (mount === 'wall' || isOuterEdge(edge));
}

/**
 * Tiles onde o avatar não passa: os dos objetos no chão (o tapete e o quadro
 * não bloqueiam, e o que está em cima de um tampo já está nos tiles do móvel).
 */
export function blockedTiles(placed: readonly PlacedFurniture[]): Tile[] {
  return placed
    .filter((p) => furnitureType(p.type).layer === 'object' && p.on === undefined)
    .flatMap(occupiedTiles);
}

/**
 * Para onde o Girar leva um item de parede, na ordem de tentar: a outra
 * parede de trás do mesmo tile (no canto de um cômodo, a parede do lado), e
 * depois a parede do outro lado da sala, na mesma distância do canto (o
 * espelho). Quem chama confere qual cabe.
 */
export function wallTurns(item: PlacedFurniture): PlacedFurniture[] {
  const direction: Direction = item.direction === 0 ? 1 : 0;
  return [
    { ...item, direction },
    { ...item, x: item.y, y: item.x, direction },
  ];
}

/** Tile relativo ao canto do móvel, na direção dada, para o tile da direção 0. */
function toCanonical(t: Tile, direction: Direction, { width: w, depth: d }: Footprint): Tile {
  if (direction === 1) return { x: t.y, y: t.x };
  if (direction === 2) return { x: w - 1 - t.x, y: d - 1 - t.y };
  if (direction === 3) return { x: w - 1 - t.y, y: d - 1 - t.x };
  return t;
}

/** O contrário de `toCanonical`. */
function fromCanonical(c: Tile, direction: Direction, { width: w, depth: d }: Footprint): Tile {
  if (direction === 1) return { x: c.y, y: c.x };
  if (direction === 2) return { x: w - 1 - c.x, y: d - 1 - c.y };
  if (direction === 3) return { x: d - 1 - c.y, y: w - 1 - c.x };
  return c;
}

/**
 * Onde fica um item de cima quando o móvel embaixo vai de `before` para
 * `after`: anda junto e, se o móvel girou, gira junto (o mesmo canto do tampo
 * e a mesma direção em relação ao móvel).
 */
function carry(
  item: PlacedFurniture,
  before: PlacedFurniture,
  after: PlacedFurniture,
): PlacedFurniture {
  const footprint = furnitureType(before.type).footprint;
  const tiles = occupiedTiles(item).map((t) => {
    const rel = { x: t.x - before.x, y: t.y - before.y };
    const c = fromCanonical(
      toCanonical(rel, before.direction, footprint),
      after.direction,
      footprint,
    );
    return { x: after.x + c.x, y: after.y + c.y };
  });
  // As direções 0 a 3 se combinam como bits: 1 troca os eixos, 2 vira de costas.
  let direction = (item.direction ^ before.direction ^ after.direction) as Direction;
  if (furnitureType(item.type).directions === 2) direction = (direction & 1) as Direction;
  return {
    ...item,
    x: Math.min(...tiles.map((t) => t.x)),
    y: Math.min(...tiles.map((t) => t.y)),
    direction,
  };
}

/**
 * Os móveis da sala com `next` no lugar do que tem o mesmo id (ou a mais, se
 * é novo), levando junto o que está em cima dele. Não confere as regras.
 */
export function withMoved(
  placed: readonly PlacedFurniture[],
  next: PlacedFurniture,
): PlacedFurniture[] {
  const current = placed.find((p) => p.id === next.id);
  if (!current) return [...placed, next];
  return placed.map((p) => {
    if (p.id === next.id) return next;
    return p.on === next.id ? carry(p, current, next) : p;
  });
}

/**
 * Põe na sala um móvel guardado, ou muda de lugar, de direção ou de tampo um
 * que já está nela. O que está em cima dele vai junto.
 */
export function putFurniture(
  room: Room,
  layout: RoomLayout,
  move: FurnitureMove,
): RoomLayout | null {
  const current = layout.placed.find((p) => p.id === move.id);
  const stored = layout.stored.find((s) => s.id === move.id);
  const type = current?.type ?? stored?.type;
  if (!type || !isDirection(FURNITURE_TYPES[type]!, move.direction)) return null;
  const { on, ...rest } = move;
  const next: PlacedFurniture = on === undefined ? { ...rest, type } : { ...rest, type, on };
  if (!canPlace(room, layout.placed, next)) return null;
  return {
    placed: withMoved(layout.placed, next),
    stored: layout.stored.filter((s) => s.id !== move.id),
  };
}

/** Tira o móvel da sala e guarda, junto com o que está em cima dele. */
export function storeFurniture(layout: RoomLayout, id: string): RoomLayout | null {
  const current = layout.placed.find((p) => p.id === id);
  if (!current) return null;
  const going = [current, ...itemsOn(layout.placed, id)];
  return {
    placed: layout.placed.filter((p) => !going.includes(p)),
    stored: [...layout.stored, ...going.map((p) => ({ id: p.id, type: p.type }))],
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
 * Primeiro os móveis do chão, depois os que estão em cima de um tampo.
 */
export function sanitizeLayout(room: Room, data: unknown): RoomLayout {
  const layout: RoomLayout = { placed: [], stored: [] };
  if (!isRecord(data)) return layout;
  const seen = new Set<string>();
  const placed = Array.isArray(data.placed) ? data.placed : [];
  const stored = Array.isArray(data.stored) ? data.stored : [];

  const candidates: { item: StoredFurniture; value: Record<string, unknown> }[] = [];
  for (const value of placed) {
    const item = asStored(value);
    if (!item || seen.has(item.id) || !isRecord(value)) continue;
    seen.add(item.id);
    candidates.push({ item, value });
  }
  const onTop = ({ value }: { value: Record<string, unknown> }) => value.on !== undefined;
  for (const { item, value } of [
    ...candidates.filter((c) => !onTop(c)),
    ...candidates.filter(onTop),
  ]) {
    const { x, y, direction, on } = value;
    const candidate = { ...item, x, y, direction, ...(on === undefined ? {} : { on }) };
    const valid =
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      (on === undefined || typeof on === 'string') &&
      isDirection(FURNITURE_TYPES[item.type]!, direction) &&
      canPlace(room, layout.placed, candidate as PlacedFurniture);
    if (valid) layout.placed.push(candidate as PlacedFurniture);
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
