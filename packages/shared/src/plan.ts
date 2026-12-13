import type { Wallet } from './economy';
import { renovationEstimate, sanitizeFinishes, type Estimate, type RoomFinishes } from './finishes';
import {
  canStep,
  edgeKey,
  edgeKind,
  entrances,
  isInnerEdge,
  isOuterEdge,
  parseEdgeKey,
  sameEdge,
  type Edge,
  type Room,
  type Tile,
} from './room';

/**
 * Obra na reforma (decidido com as paredes livres, ver docs/GDD.md): levantar e
 * derrubar parede de dentro, borda a borda, abrir e fechar vão nelas, e mudar
 * a entrada (uma só) de lugar nas paredes de fora. O tamanho da casa e as
 * paredes de fora não mudam. Como os acabamentos, é um rascunho que só
 * custa ao concluir. Funções puras, para o servidor validar com as mesmas regras.
 */

/**
 * Preços provisórios: levantar e derrubar, por metro (o trecho de parede de 1
 * tile); abrir ou fechar um vão (mudar a entrada é abrir um e fechar outro).
 */
export const WORK_PRICES = { build: 150, demolish: 50, door: 100 } as const;

/**
 * Levanta (`on` true) ou derruba a parede de dentro da borda; derrubar leva
 * junto o vão dela. Devolve a mesma planta se nada muda, e null se a borda não
 * fica entre dois tiles da casa.
 */
export function setInnerWall(room: Room, edge: Edge, on: boolean): Room | null {
  if (!isInnerEdge(room, edge)) return null;
  if ((edgeKind(room, edge) !== 'none') === on) return room;
  const other = (e: Edge) => !sameEdge(e, edge);
  if (on) {
    return { ...room, walls: [...room.walls, { x: edge.x, y: edge.y, direction: edge.direction }] };
  }
  return { ...room, walls: room.walls.filter(other), openings: room.openings.filter(other) };
}

/**
 * Abre (`open` true) ou fecha o vão na parede de dentro da borda. Devolve a
 * mesma planta se nada muda, e null se não tem parede de dentro ali.
 */
export function setOpening(room: Room, edge: Edge, open: boolean): Room | null {
  if (!isInnerEdge(room, edge)) return null;
  const kind = edgeKind(room, edge);
  if (kind === 'none') return null;
  if ((kind === 'opening') === open) return room;
  if (open) {
    return {
      ...room,
      openings: [...room.openings, { x: edge.x, y: edge.y, direction: edge.direction }],
    };
  }
  return { ...room, openings: room.openings.filter((e) => !sameEdge(e, edge)) };
}

/**
 * Muda a entrada para a borda de uma parede de fora: o vão de lá abre e o da
 * entrada de antes fecha. Devolve a mesma planta se ela já é ali, e null se a
 * borda não é de uma parede de fora.
 */
export function moveEntrance(room: Room, edge: Edge): Room | null {
  if (!isOuterEdge(edge) || edgeKind(room, edge) === null) return null;
  if (edgeKind(room, edge) === 'opening') return room;
  return {
    ...room,
    openings: [
      ...room.openings.filter((e) => !isOuterEdge(e)),
      { x: edge.x, y: edge.y, direction: edge.direction },
    ],
  };
}

/** Quantos metros de parede a obra levanta e derruba, quantos vãos abre ou fecha, e quanto custa. */
export interface WorkEstimate {
  built: number;
  demolished: number;
  doors: number;
  cost: number;
}

export function workEstimate(before: Room, after: Room): WorkEstimate {
  const was = new Set(before.walls.map(edgeKey));
  const is = new Set(after.walls.map(edgeKey));
  const built = [...is].filter((key) => !was.has(key)).length;
  const demolished = [...was].filter((key) => !is.has(key)).length;
  // Vão aberto, e vão fechado numa parede que continua (o da parede derrubada sai com ela).
  const opened = new Set(before.openings.map(edgeKey));
  const open = new Set(after.openings.map(edgeKey));
  const doors =
    after.openings.filter((e) => !opened.has(edgeKey(e))).length +
    before.openings.filter((e) => !open.has(edgeKey(e)) && edgeKind(after, e) === 'wall').length;
  return {
    built,
    demolished,
    doors,
    cost: built * WORK_PRICES.build + demolished * WORK_PRICES.demolish + doors * WORK_PRICES.door,
  };
}

/** Os tiles sem caminho até a entrada (todos, se a casa não tem entrada). */
export function closedTiles(room: Room): Tile[] {
  const door = entrances(room)[0];
  const reached = new Set<string>();
  const key = ({ x, y }: Tile) => `${x},${y}`;
  if (door) {
    const queue: Tile[] = [{ x: door.x, y: door.y }];
    reached.add(key(door));
    for (let tile = queue.pop(); tile; tile = queue.pop()) {
      for (const near of [
        { x: tile.x + 1, y: tile.y },
        { x: tile.x - 1, y: tile.y },
        { x: tile.x, y: tile.y + 1 },
        { x: tile.x, y: tile.y - 1 },
      ]) {
        if (reached.has(key(near)) || !canStep(room, tile, near)) continue;
        reached.add(key(near));
        queue.push(near);
      }
    }
  }
  const closed: Tile[] = [];
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) if (!reached.has(key({ x, y }))) closed.push({ x, y });
  }
  return closed;
}

/** A planta vale: uma entrada só, e todo cômodo com caminho até ela. */
export function isValidPlan(room: Room): boolean {
  return entrances(room).length === 1 && closedTiles(room).length === 0;
}

/** O que se grava da planta: as bordas das paredes de dentro e dos vãos. */
export function planData(room: Room): { walls: string[]; openings: string[] } {
  return { walls: room.walls.map(edgeKey), openings: room.openings.map(edgeKey) };
}

/**
 * Lê a planta salva sobre a casa `base` (o mesmo tamanho): fica só parede em
 * borda de dentro e vão em parede. Se a planta não vale (sem a entrada, ou
 * cômodo fechado), volta a `base`.
 */
export function sanitizePlan(base: Room, data: unknown): Room {
  if (typeof data !== 'object' || data === null) return base;
  const record = data as Record<string, unknown>;
  const edges = (field: string): Edge[] => {
    const value = record[field];
    if (!Array.isArray(value)) return [];
    return value.flatMap((key) => {
      const edge = typeof key === 'string' ? parseEdgeKey(key) : null;
      return edge ? [edge] : [];
    });
  };
  let room: Room = { width: base.width, depth: base.depth, walls: [], openings: [] };
  for (const edge of edges('walls')) room = setInnerWall(room, edge, true) ?? room;
  const openings: Edge[] = [];
  for (const edge of edges('openings')) {
    const taken = openings.some((e) => sameEdge(e, edge));
    if (!taken && edgeKind(room, edge) === 'wall') openings.push(edge);
  }
  room = { ...room, openings };
  return isValidPlan(room) ? room : base;
}

/** A casa que a reforma muda: a planta e os acabamentos. */
export interface Home {
  room: Room;
  finishes: RoomFinishes;
}

/** Orçamento da reforma inteira: os acabamentos e a obra. `cost` é a soma. */
export type HomeEstimate = Estimate & Omit<WorkEstimate, 'cost'>;

/**
 * Os acabamentos que valem na planta (sem a pintura das paredes derrubadas).
 * Parede derrubada leva a pintura embora sem contar como removida.
 */
function finishesFor(room: Room, finishes: RoomFinishes): RoomFinishes {
  return sanitizeFinishes(room, finishes);
}

export function homeEstimate(before: Home, after: Home): HomeEstimate {
  const finishes = renovationEstimate(
    finishesFor(after.room, before.finishes),
    finishesFor(after.room, after.finishes),
  );
  const work = workEstimate(before.room, after.room);
  return {
    ...finishes,
    built: work.built,
    demolished: work.demolished,
    doors: work.doors,
    cost: finishes.cost + work.cost,
  };
}

export interface HomeRenovation {
  wallet: Wallet;
  home: Home;
  cost: number;
}

/**
 * Conclui a reforma: paga o orçamento de uma vez e devolve a casa nova (com os
 * acabamentos das paredes derrubadas tirados). Null se o dinheiro não dá ou a
 * planta não vale.
 */
export function renovateHome(wallet: Wallet, before: Home, after: Home): HomeRenovation | null {
  if (!isValidPlan(after.room)) return null;
  const { cost } = homeEstimate(before, after);
  if (cost > wallet.money) return null;
  return {
    wallet: { ...wallet, money: wallet.money - cost },
    home: { room: after.room, finishes: finishesFor(after.room, after.finishes) },
    cost,
  };
}
