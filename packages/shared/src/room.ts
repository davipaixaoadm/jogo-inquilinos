/** Posição de um tile na grade da sala (inteiros, a partir de 0). */
export interface Tile {
  x: number;
  y: number;
}

/** Tipos de cômodo (os nomes ficam em `AREA_NAMES`, junto com os locais dos móveis). */
export type AreaKind = 'sala' | 'quarto' | 'banheiro' | 'cozinha' | 'servico';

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

/** O que tem na borda: nada (dentro do cômodo, ou aberta), parede, ou vão de porta na parede. */
export type EdgeKind = 'none' | 'wall' | 'opening';

/**
 * Imóvel: uma grade retangular dividida em cômodos. Entre dois cômodos há
 * parede, menos nas bordas abertas (`open`, a cozinha aberta para a sala); nos
 * vãos (`openings`) a parede tem a passagem da porta. As bordas de trás da
 * grade (y = 0 e x = 0) são as paredes de fora; as da frente não são
 * desenhadas (a câmera fica ali). Um vão numa parede de fora é a entrada.
 */
export interface Room {
  /** Cresce no eixo x. */
  width: number;
  /** Cresce no eixo y. */
  depth: number;
  /** Cômodo de cada tile, linha por linha: `areas[y * width + x]`. */
  areas: readonly AreaKind[];
  openings: readonly Edge[];
  open: readonly Edge[];
}

/** Um cômodo só, sem paredes dentro. */
export function createRoom(width: number, depth: number): Room {
  if (!Number.isInteger(width) || !Number.isInteger(depth) || width < 1 || depth < 1) {
    throw new Error(`Sala inválida: ${width}×${depth}`);
  }
  return {
    width,
    depth,
    areas: new Array<AreaKind>(width * depth).fill('sala'),
    openings: [],
    open: [],
  };
}

/** Planta desenhada em texto: uma letra por tile, e o cômodo de cada letra. */
export interface Plan {
  rows: readonly string[];
  legend: Readonly<Record<string, AreaKind>>;
  openings?: readonly Edge[];
  open?: readonly Edge[];
}

export function createPlan({ rows, legend, openings = [], open = [] }: Plan): Room {
  const width = rows[0]?.length ?? 0;
  const room = createRoom(width, rows.length);
  const areas = rows.flatMap((row, y) => {
    if (row.length !== width) throw new Error(`Planta: a linha ${y} não tem ${width} tiles.`);
    return [...row].map((letter) => {
      const area = legend[letter];
      if (!area) throw new Error(`Planta: letra sem cômodo: ${letter}`);
      return area;
    });
  });
  const planned: Room = { ...room, areas, openings: [], open: [] };
  for (const edge of openings) {
    if (edgeKind(planned, edge) !== 'wall') {
      throw new Error(`Planta: vão fora de uma parede: ${edgeKey(edge)}`);
    }
  }
  for (const edge of open) {
    if (edgeKind(planned, edge) !== 'wall' || isOuterEdge(edge)) {
      throw new Error(`Planta: abertura fora de uma parede de dentro: ${edgeKey(edge)}`);
    }
  }
  return { ...planned, openings, open };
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

/** O cômodo do tile, ou null fora da sala. */
export function areaAt(room: Room, tile: Tile): AreaKind | null {
  return isInsideRoom(room, tile) ? room.areas[tile.y * room.width + tile.x]! : null;
}

export const edgeKey = (edge: Edge): string => `${edge.x},${edge.y},${edge.direction}`;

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

/** O que tem na borda, ou null se o tile da frente dela está fora da sala. */
export function edgeKind(room: Room, edge: Edge): EdgeKind | null {
  if ((edge.direction !== 0 && edge.direction !== 1) || !isInsideRoom(room, edge)) return null;
  const front = areaAt(room, edge)!;
  const back = areaAt(room, behindEdge(edge));
  if (back === front) return 'none';
  if (room.open.some((e) => sameEdge(e, edge))) return 'none';
  if (room.openings.some((e) => sameEdge(e, edge))) return 'opening';
  return 'wall';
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

/**
 * A kitnet (ver docs/GDD.md): 10 × 8 tiles. Quarto e banheiro abrem para um
 * corredorzinho da sala, a área de serviço abre para a cozinha, e a cozinha é
 * aberta para a sala na frente. A entrada é na parede da esquerda, para a
 * sala. Os vãos ficam nas pontas das paredes, para sobrar trecho inteiro para
 * os móveis. Em cima, a parede da direita; à esquerda, a outra.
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
  legend: { Q: 'quarto', B: 'banheiro', A: 'servico', C: 'cozinha', S: 'sala' },
  openings: [
    { x: 4, y: 3, direction: 1 }, // quarto → corredor
    { x: 5, y: 3, direction: 0 }, // banheiro → corredor
    { x: 9, y: 2, direction: 0 }, // área → cozinha
    { x: 0, y: 5, direction: 1 }, // entrada → sala
  ],
  open: [6, 7, 8, 9].map((x) => ({ x, y: 5, direction: 0 as const })),
});
