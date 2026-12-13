/** Posição de um tile na grade da sala (inteiros, a partir de 0). */
export interface Tile {
  x: number;
  y: number;
}

/**
 * Borda de trás de um tile, onde pode ficar uma parede. `direction` 0 é a
 * borda do lado do tile (x, y − 1), paralela ao eixo x (como a parede da
 * direita, y = 0); 1 é a do lado do tile (x − 1, y), paralela ao eixo y (como
 * a da esquerda, x = 0). A câmera vê a parede pelo lado do tile (x, y): é a
 * parede "de trás" dele. Itens de parede usam a mesma ideia: o tile e a direção.
 */
export interface Edge {
  x: number;
  y: number;
  direction: 0 | 1;
}

/** O que tem na borda: nada (dentro do cômodo), parede, ou vão de porta na parede. */
export type EdgeKind = 'none' | 'wall' | 'opening';

/**
 * Imóvel: uma grade retangular com paredes. O tamanho não muda. As bordas de
 * trás da grade (y = 0 e x = 0) são as paredes de fora, sempre; as da frente
 * não são desenhadas (a câmera fica ali). As de dentro (`walls`) ficam entre
 * dois tiles, e o jogador vai levantar e derrubar na reforma. Nos vãos
 * (`openings`) a parede tem a passagem da porta; um vão numa parede de fora é
 * a entrada. Cômodo é o que fica entre paredes (`zoneAt`): não tem tipo
 * (decidido com as paredes livres, ver docs/GDD.md).
 */
export interface Room {
  /** Cresce no eixo x. */
  width: number;
  /** Cresce no eixo y. */
  depth: number;
  /** As paredes de dentro, com ou sem vão. */
  walls: readonly Edge[];
  /** Os vãos de porta: nas paredes de dentro, e a entrada numa de fora. */
  openings: readonly Edge[];
}

/** Um cômodo só, sem paredes dentro. */
export function createRoom(width: number, depth: number): Room {
  if (!Number.isInteger(width) || !Number.isInteger(depth) || width < 1 || depth < 1) {
    throw new Error(`Sala inválida: ${width}×${depth}`);
  }
  return { width, depth, walls: [], openings: [] };
}

/**
 * Planta desenhada em texto, uma letra por tile: entre letras diferentes tem
 * parede, menos nas bordas abertas (`open`, sem parede).
 */
export interface Plan {
  rows: readonly string[];
  openings?: readonly Edge[];
  open?: readonly Edge[];
}

export function createPlan({ rows, openings = [], open = [] }: Plan): Room {
  const width = rows[0]?.length ?? 0;
  const room = createRoom(width, rows.length);
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Planta: a linha ${y} não tem ${width} tiles.`);
  });
  const letter = ({ x, y }: Tile) => rows[y]![x]!;
  const walls: Edge[] = [];
  for (const edge of innerEdges(room)) {
    if (letter(edge) === letter(behindEdge(edge))) continue;
    if (open.some((e) => sameEdge(e, edge))) continue;
    walls.push(edge);
  }
  for (const edge of open) {
    if (
      isOuterEdge(edge) ||
      !isInsideRoom(room, edge) ||
      letter(edge) === letter(behindEdge(edge))
    ) {
      throw new Error(`Planta: abertura fora de uma parede de dentro: ${edgeKey(edge)}`);
    }
  }
  const planned: Room = { ...room, walls };
  for (const edge of openings) {
    if (edgeKind(planned, edge) !== 'wall') {
      throw new Error(`Planta: vão fora de uma parede: ${edgeKey(edge)}`);
    }
  }
  return { ...planned, openings };
}

/** O tile existe dentro da sala? O servidor usa a mesma regra para validar `move`. */
export function isInsideRoom(room: Room, tile: Tile): boolean {
  return (
    Number.isInteger(tile.x) &&
    Number.isInteger(tile.y) &&
    tile.x >= 0 &&
    tile.y >= 0 &&
    tile.x < room.width &&
    tile.y < room.depth
  );
}

export function sameTile(a: Tile, b: Tile): boolean {
  return a.x === b.x && a.y === b.y;
}

export const edgeKey = (edge: Edge): string => `${edge.x},${edge.y},${edge.direction}`;

/** A borda da chave `"x,y,direção"` (a de `edgeKey`), ou null se não é uma. */
export function parseEdgeKey(key: string): Edge | null {
  const match = /^(\d+),(\d+),([01])$/.exec(key);
  return match
    ? { x: Number(match[1]), y: Number(match[2]), direction: Number(match[3]) as 0 | 1 }
    : null;
}

export function sameEdge(a: Edge, b: Edge): boolean {
  return a.x === b.x && a.y === b.y && a.direction === b.direction;
}

/** O tile do outro lado da borda (atrás da parede). */
export function behindEdge(edge: Edge): Tile {
  return edge.direction === 0 ? { x: edge.x, y: edge.y - 1 } : { x: edge.x - 1, y: edge.y };
}

/** Borda de uma das paredes de fora (a de trás da grade). */
export function isOuterEdge(edge: Edge): boolean {
  return edge.direction === 0 ? edge.y === 0 : edge.x === 0;
}

/** Borda de dentro da sala: entre dois tiles dela. */
export function isInnerEdge(room: Room, edge: Edge): boolean {
  return (
    (edge.direction === 0 || edge.direction === 1) && isInsideRoom(room, edge) && !isOuterEdge(edge)
  );
}

/** Todas as bordas de dentro da sala (entre dois tiles), linha por linha. */
export function innerEdges(room: Room): Edge[] {
  const edges: Edge[] = [];
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) {
      for (const direction of [0, 1] as const) {
        const edge = { x, y, direction };
        if (!isOuterEdge(edge)) edges.push(edge);
      }
    }
  }
  return edges;
}

interface EdgeIndex {
  walls: ReadonlySet<string>;
  openings: ReadonlySet<string>;
}
const edgeIndexes = new WeakMap<Room, EdgeIndex>();

/** As paredes e os vãos por chave, para achar rápido (a planta não muda: muda o objeto). */
function edgeIndex(room: Room): EdgeIndex {
  let index = edgeIndexes.get(room);
  if (!index) {
    index = {
      walls: new Set(room.walls.map(edgeKey)),
      openings: new Set(room.openings.map(edgeKey)),
    };
    edgeIndexes.set(room, index);
  }
  return index;
}

/** O que tem na borda, ou null se o tile da frente dela está fora da sala. */
export function edgeKind(room: Room, edge: Edge): EdgeKind | null {
  if ((edge.direction !== 0 && edge.direction !== 1) || !isInsideRoom(room, edge)) return null;
  const key = edgeKey(edge);
  const { walls, openings } = edgeIndex(room);
  if (!isOuterEdge(edge) && !walls.has(key)) return 'none';
  return openings.has(key) ? 'opening' : 'wall';
}

/** Os vãos das paredes de fora: as entradas do imóvel. */
export function entrances(room: Room): Edge[] {
  return room.openings.filter(isOuterEdge);
}

/** A borda entre dois tiles vizinhos (lado com lado), ou null se não são vizinhos. */
export function edgeBetween(a: Tile, b: Tile): Edge | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  const front = dx > 0 || dy > 0 ? b : a;
  return { x: front.x, y: front.y, direction: dx !== 0 ? 1 : 0 };
}

/** Dá para passar de um tile para o vizinho (lado com lado)? Parede não deixa; vão e borda aberta, sim. */
export function canStep(room: Room, from: Tile, to: Tile): boolean {
  const edge = edgeBetween(from, to);
  return (
    edge !== null &&
    isInsideRoom(room, from) &&
    isInsideRoom(room, to) &&
    edgeKind(room, edge) !== 'wall'
  );
}

/** Todas as bordas com parede (com ou sem vão), as de fora primeiro. */
export function wallEdges(room: Room): Edge[] {
  const edges: Edge[] = [];
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) {
      for (const direction of [0, 1] as const) {
        const edge = { x, y, direction };
        const kind = edgeKind(room, edge);
        if (kind === 'wall' || kind === 'opening') edges.push(edge);
      }
    }
  }
  return [...edges.filter(isOuterEdge), ...edges.filter((e) => !isOuterEdge(e))];
}

const zoneCache = new WeakMap<Room, readonly number[]>();

/**
 * O cômodo de cada tile, `zones[y * width + x]`: os tiles ligados sem parede no
 * meio têm o mesmo número (vão de porta separa). Numerados na ordem em que
 * aparecem, linha por linha, a partir de 0.
 */
export function roomZones(room: Room): readonly number[] {
  const cached = zoneCache.get(room);
  if (cached) return cached;
  const zones = new Array<number>(room.width * room.depth).fill(-1);
  let next = 0;
  for (let start = 0; start < zones.length; start++) {
    if (zones[start] !== -1) continue;
    const zone = next++;
    zones[start] = zone;
    const queue: Tile[] = [{ x: start % room.width, y: Math.floor(start / room.width) }];
    for (let tile = queue.pop(); tile; tile = queue.pop()) {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const near = { x: tile.x + dx, y: tile.y + dy };
        if (!isInsideRoom(room, near) || zones[near.y * room.width + near.x] !== -1) continue;
        if (edgeKind(room, edgeBetween(tile, near)!) !== 'none') continue;
        zones[near.y * room.width + near.x] = zone;
        queue.push(near);
      }
    }
  }
  zoneCache.set(room, zones);
  return zones;
}

/** O cômodo do tile (o número dele em `roomZones`), ou null fora da sala. */
export function zoneAt(room: Room, tile: Tile): number | null {
  return isInsideRoom(room, tile) ? roomZones(room)[tile.y * room.width + tile.x]! : null;
}

/**
 * A kitnet (ver docs/GDD.md): 10 × 8 tiles. Quarto e banheiro abrem para um
 * corredorzinho da sala, a área de serviço abre para a cozinha, e a cozinha é
 * aberta para a sala na frente. A entrada é na parede da esquerda, para a
 * sala. Os vãos ficam nas pontas das paredes, para sobrar trecho inteiro para
 * os móveis. Em cima, a parede da direita; à esquerda, a outra. É a planta
 * do começo: Q quarto, B banheiro, A área de serviço, C cozinha, S sala.
 *
 *     Q Q Q Q B B A A A A
 *     Q Q Q Q B B A A A A
 *     Q Q Q Q B B C C C C
 *     Q Q Q Q S S C C C C
 *     S S S S S S C C C C
 *     S S S S S S S S S S
 *     S S S S S S S S S S
 *     S S S S S S S S S S
 */
export const KITNET: Room = createPlan({
  rows: [
    'QQQQBBAAAA',
    'QQQQBBAAAA',
    'QQQQBBCCCC',
    'QQQQSSCCCC',
    'SSSSSSCCCC',
    'SSSSSSSSSS',
    'SSSSSSSSSS',
    'SSSSSSSSSS',
  ],
  openings: [
    { x: 4, y: 3, direction: 1 }, // quarto → corredor
    { x: 5, y: 3, direction: 0 }, // banheiro → corredor
    { x: 9, y: 2, direction: 0 }, // área → cozinha
    { x: 0, y: 5, direction: 1 }, // entrada → sala
  ],
  open: [6, 7, 8, 9].map((x) => ({ x, y: 5, direction: 0 as const })),
});
