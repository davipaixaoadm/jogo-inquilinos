import type { Wallet } from './economy';
import type { Stars } from './furniture';
import { isInsideRoom, type Room, type Tile } from './room';

/**
 * Pisos e paredes da reforma (acabamentos). Não são móveis: ficam fora do
 * layout dos móveis, um por tile do piso, e não voltam para o inventário. Cada
 * tipo e nível é um item, com preço por m² (1 tile de piso = 1 m²). O cimento
 * e o reboco são o padrão: grátis, sem item. A reforma é um rascunho que só
 * custa ao concluir; tirar um piso volta ao cimento e não devolve dinheiro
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
  /** Nome genérico: "Piso", "Piso de banheiro". */
  name: string;
  description: string;
  stars: Stars;
  /** O fabricante N faz os itens da região N. */
  manufacturer: number;
  /** Preço por m² (piso). */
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
  ].map((type) => [type.id, type]),
);

export function finishType(id: string): FinishType {
  const type = FINISH_TYPES[id];
  if (!type) throw new Error(`Piso ou parede desconhecido: ${id}`);
  return type;
}

/** Pisos da sala: tile (`"x,y"`) → id do piso. Tile fora da lista tem o cimento. */
export interface RoomFinishes {
  floors: Readonly<Record<string, string>>;
}

export const NO_FINISHES: RoomFinishes = { floors: {} };

export const finishKey = (tile: Tile): string => `${tile.x},${tile.y}`;

/** O piso do tile, ou null se é o cimento. */
export function floorAt(finishes: RoomFinishes, tile: Tile): string | null {
  return finishes.floors[finishKey(tile)] ?? null;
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
  if (floorAt(finishes, tile) === id) return finishes;
  const floors = { ...finishes.floors };
  if (id === null) delete floors[finishKey(tile)];
  else floors[finishKey(tile)] = id;
  return { ...finishes, floors };
}

/** Orçamento da reforma: quantos m² ganham um piso novo, quanto custam e quantos voltam ao cimento. */
export interface Estimate {
  area: number;
  cost: number;
  removed: number;
}

/**
 * Quanto custa passar de `before` para `after`: o preço de cada tile que
 * ganhou um piso diferente do que tinha. Voltar ao cimento não custa nem
 * devolve; pôr de novo o piso que já estava não custa.
 */
export function renovationEstimate(before: RoomFinishes, after: RoomFinishes): Estimate {
  let area = 0;
  let cost = 0;
  for (const [key, id] of Object.entries(after.floors)) {
    if (before.floors[key] === id) continue;
    area += 1;
    cost += FINISH_TYPES[id]?.price ?? 0;
  }
  const removed = Object.keys(before.floors).filter((key) => !(key in after.floors)).length;
  return { area, cost, removed };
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

/** Lê os pisos salvos: fica só o que é um piso de verdade num tile da sala. */
export function sanitizeFinishes(room: Room, data: unknown): RoomFinishes {
  const record = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
  const saved =
    typeof record.floors === 'object' && record.floors !== null
      ? (record.floors as Record<string, unknown>)
      : {};
  let finishes = NO_FINISHES;
  for (const [key, id] of Object.entries(saved)) {
    const match = /^(\d+),(\d+)$/.exec(key);
    if (!match || typeof id !== 'string') continue;
    finishes =
      setFloor(room, finishes, { x: Number(match[1]), y: Number(match[2]) }, id) ?? finishes;
  }
  return finishes;
}
