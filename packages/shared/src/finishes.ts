import type { Wallet } from './economy';
import type { Stars } from './furniture';
import { isInsideRoom, type Room, type Tile } from './room';

/**
 * Pisos e paredes da reforma (acabamentos). Não são móveis: ficam fora do
 * layout dos móveis, um por tile do piso, e não voltam para o inventário. Cada
 * tipo e nível é um item, com preço por m² no piso (1 tile = 1 m²) e por metro
 * na parede (1 trecho da largura de um tile = 1 m). O cimento e o reboco são o
 * padrão: grátis, sem item. A reforma é um rascunho que só
 * custa ao concluir; tirar um piso ou uma parede volta ao cimento ou ao reboco e não devolve dinheiro
 * (ver docs/GDD.md). Funções puras, como as do layout, para o servidor validar
 * com as mesmas regras.
 */
export type FinishKind = 'piso' | 'parede';
export type FinishUse = 'comum' | 'banheiro';

export const FINISH_USE_NAMES: Readonly<Record<FinishUse, string>> = {
  comum: 'Comum',
  banheiro: 'Banheiro',
};

export interface FinishType {
  /** `piso-f1-3`, `piso-banheiro-f1-2`: o mesmo nome da textura. */
  id: string;
  kind: FinishKind;
  use: FinishUse;
  /** Nome genérico: "Piso", "Parede de banheiro". */
  name: string;
  description: string;
  stars: Stars;
  /** O fabricante N faz os itens da região N. */
  manufacturer: number;
  /** Preço por m² (piso) ou por metro (parede: um trecho da largura de um tile). */
  price: number;
}

function line(
  kind: FinishKind,
  use: FinishUse,
  slug: string,
  name: string,
  levels: readonly [Stars, number, string][],
): FinishType[] {
  return levels.map(([stars, price, description]) => ({
    id: `${slug}-f1-${stars}`,
    kind,
    use,
    name,
    description,
    stars,
    manufacturer: 1,
    price,
  }));
}

export const FINISH_TYPES: Readonly<Record<string, FinishType>> = Object.fromEntries(
  [
    ...line('piso', 'comum', 'piso', 'Piso', [
      [1, 10, 'Caquinho vermelho: cacos de cerâmica vermelha no cimento'],
      [2, 25, 'Cerâmica bege comum de 50 cm, com rejunte cinza'],
      [3, 60, 'Laminado de madeira clara, em réguas'],
      [4, 120, 'Porcelanato cinza acetinado, em peças grandes'],
      [5, 250, 'Taco de madeira maciça em quadros alternados'],
    ]),
    ...line('piso', 'banheiro', 'piso-banheiro', 'Piso de banheiro', [
      [1, 12, 'Cerâmica branca de 30 cm com rejunte encardido'],
      [2, 30, 'Cerâmica antiderrapante cinza de 30 cm'],
      [3, 70, 'Pastilhas de vidro em tons de azul'],
      [4, 140, 'Ladrilho hidráulico com flor vermelha e círculos azuis'],
      [5, 300, 'Mármore branco com veios cinza, em placas grandes'],
    ]),
    ...line('parede', 'comum', 'parede', 'Parede', [
      [1, 15, 'Pintura branca lisa, com rodapé de cimento'],
      [2, 40, 'Textura grafiato cor de pêssego'],
      [3, 90, 'Papel de parede creme com listras finas azuis'],
      [4, 180, 'Tijolinho aparente com rejunte claro'],
      [5, 350, 'Lambri de madeira e parede verde com losangos'],
    ]),
    ...line('parede', 'banheiro', 'parede-banheiro', 'Parede de banheiro', [
      [1, 20, 'Azulejo branco até a meia altura e pintura em cima'],
      [2, 45, 'Azulejo branco até o teto'],
      [3, 100, 'Azulejo metrô azul-claro, com rejunte branco'],
      [4, 200, 'Pastilhas de vidro verdes'],
      [5, 400, 'Placas de mármore branco com veios cinza'],
    ]),
  ].map((type) => [type.id, type]),
);

export function finishType(id: string): FinishType {
  const type = FINISH_TYPES[id];
  if (!type) throw new Error(`Piso ou parede desconhecido: ${id}`);
  return type;
}

/** Trecho de parede: `side` 0 é a parede da direita (y = 0, ao longo do x), 1 a da esquerda (x = 0, ao longo do y); `index` conta do canto. */
export interface WallSegment {
  side: 0 | 1;
  index: number;
}

/**
 * Pisos e paredes da sala: tile (`"x,y"`) → id do piso, trecho (`"lado:índice"`)
 * → id da parede. O que está fora da lista tem o cimento ou o reboco.
 */
export interface RoomFinishes {
  floors: Readonly<Record<string, string>>;
  walls: Readonly<Record<string, string>>;
}

export const NO_FINISHES: RoomFinishes = { floors: {}, walls: {} };

export const finishKey = (tile: Tile): string => `${tile.x},${tile.y}`;
export const wallKey = (segment: WallSegment): string => `${segment.side}:${segment.index}`;

/** Quantos trechos tem a parede: a da direita vai ao longo do x, a da esquerda ao longo do y. */
export function wallLength(room: Room, side: 0 | 1): number {
  return side === 0 ? room.width : room.depth;
}

export function isWallSegment(room: Room, segment: WallSegment): boolean {
  return (
    (segment.side === 0 || segment.side === 1) &&
    Number.isInteger(segment.index) &&
    segment.index >= 0 &&
    segment.index < wallLength(room, segment.side)
  );
}

/** O piso do tile, ou null se é o cimento. */
export function floorAt(finishes: RoomFinishes, tile: Tile): string | null {
  return finishes.floors[finishKey(tile)] ?? null;
}

/** A parede do trecho, ou null se é o reboco. */
export function wallAt(finishes: RoomFinishes, segment: WallSegment): string | null {
  return finishes.walls[wallKey(segment)] ?? null;
}

/** Troca um item do mapa (null tira); devolve o mesmo mapa se nada muda. */
function put(
  map: Readonly<Record<string, string>>,
  key: string,
  id: string | null,
): Readonly<Record<string, string>> {
  if ((map[key] ?? null) === id) return map;
  const next = { ...map };
  if (id === null) delete next[key];
  else next[key] = id;
  return next;
}

/**
 * Põe o piso `id` no tile, ou volta ao cimento com null. Devolve o mesmo
 * objeto se nada muda, e null se o tile é fora da sala ou `id` não é um piso.
 */
export function setFloor(
  room: Room,
  finishes: RoomFinishes,
  tile: Tile,
  id: string | null,
): RoomFinishes | null {
  if (!isInsideRoom(room, tile)) return null;
  if (id !== null && FINISH_TYPES[id]?.kind !== 'piso') return null;
  const floors = put(finishes.floors, finishKey(tile), id);
  return floors === finishes.floors ? finishes : { ...finishes, floors };
}

/**
 * Põe a parede `id` no trecho, ou volta ao reboco com null. Devolve o mesmo
 * objeto se nada muda, e null se o trecho não existe ou `id` não é uma parede.
 */
export function setWall(
  room: Room,
  finishes: RoomFinishes,
  segment: WallSegment,
  id: string | null,
): RoomFinishes | null {
  if (!isWallSegment(room, segment)) return null;
  if (id !== null && FINISH_TYPES[id]?.kind !== 'parede') return null;
  const walls = put(finishes.walls, wallKey(segment), id);
  return walls === finishes.walls ? finishes : { ...finishes, walls };
}

/**
 * Orçamento da reforma: quantos m² de piso e metros de parede ganham um
 * acabamento novo, quanto custam, e quantos voltam ao cimento ou ao reboco.
 */
export interface Estimate {
  area: number;
  walls: number;
  cost: number;
  removed: number;
}

/** Quantos itens do mapa mudaram para outro acabamento, quanto custam e quantos saíram. */
function changes(
  before: Readonly<Record<string, string>>,
  after: Readonly<Record<string, string>>,
) {
  let count = 0;
  let cost = 0;
  for (const [key, id] of Object.entries(after)) {
    if (before[key] === id) continue;
    count += 1;
    cost += FINISH_TYPES[id]?.price ?? 0;
  }
  const removed = Object.keys(before).filter((key) => !(key in after)).length;
  return { count, cost, removed };
}

/**
 * Quanto custa passar de `before` para `after`: o preço de cada tile e trecho
 * que ganhou um acabamento diferente do que tinha. Voltar ao cimento ou ao
 * reboco não custa nem devolve; pôr de novo o que já estava não custa.
 */
export function renovationEstimate(before: RoomFinishes, after: RoomFinishes): Estimate {
  const floors = changes(before.floors, after.floors);
  const walls = changes(before.walls, after.walls);
  return {
    area: floors.count,
    walls: walls.count,
    cost: floors.cost + walls.cost,
    removed: floors.removed + walls.removed,
  };
}

export interface Renovation {
  wallet: Wallet;
  finishes: RoomFinishes;
  cost: number;
}

/** Conclui a reforma: paga o orçamento de uma vez. Null se o dinheiro não dá. */
export function renovate(
  wallet: Wallet,
  before: RoomFinishes,
  after: RoomFinishes,
): Renovation | null {
  const { cost } = renovationEstimate(before, after);
  if (cost > wallet.money) return null;
  return { wallet: { ...wallet, money: wallet.money - cost }, finishes: after, cost };
}

/** Lê o salvo: fica só o que é um piso num tile da sala ou uma parede num trecho dela. */
export function sanitizeFinishes(room: Room, data: unknown): RoomFinishes {
  const record = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
  const entries = (field: string) => {
    const value = record[field];
    return typeof value === 'object' && value !== null
      ? Object.entries(value as Record<string, unknown>)
      : [];
  };
  let finishes = NO_FINISHES;
  for (const [key, id] of entries('floors')) {
    const match = /^(\d+),(\d+)$/.exec(key);
    if (!match || typeof id !== 'string') continue;
    finishes =
      setFloor(room, finishes, { x: Number(match[1]), y: Number(match[2]) }, id) ?? finishes;
  }
  for (const [key, id] of entries('walls')) {
    const match = /^([01]):(\d+)$/.exec(key);
    if (!match || typeof id !== 'string') continue;
    const segment = { side: Number(match[1]) as 0 | 1, index: Number(match[2]) };
    finishes = setWall(room, finishes, segment, id) ?? finishes;
  }
  return finishes;
}
