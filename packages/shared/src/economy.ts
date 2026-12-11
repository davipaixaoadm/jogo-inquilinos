import { FURNITURE_TYPES } from './furniture';
import type { RoomLayout } from './layout';

/**
 * Economia: dinheiro, compra e venda de móveis. Funções puras que devolvem o
 * estado novo (ou null se não pode). Por enquanto rodam no navegador, para
 * testar; na fase 3 o servidor passa a ser a autoridade, com estas mesmas
 * regras (ver docs/ARQUITETURA.md).
 */

/** Dinheiro do começo. Provisório: alto, para testar a loja (ver docs/GDD.md). */
export const START_MONEY = 100_000;

/** Dinheiro do jogador e quanto ele pagou em cada móvel que tem. */
export interface Wallet {
  money: number;
  /** Id do móvel (o da sala, não o do catálogo) → preço pago. */
  paid: Readonly<Record<string, number>>;
}

/** Dinheiro como o jogo mostra: `$ 100.000`. */
export function formatMoney(value: number): string {
  return `$ ${value.toLocaleString('pt-BR')}`;
}

/** Quanto a loja paga num móvel usado: metade do que o jogador pagou. */
export function sellPrice(paid: number): number {
  return Math.floor(paid / 2);
}

/** Id para um móvel novo: `movel-N`, depois do maior N que já existe. */
export function newFurnitureId(layout: RoomLayout): string {
  let max = 0;
  for (const { id } of [...layout.placed, ...layout.stored]) {
    const match = /^movel-(\d+)$/.exec(id);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `movel-${max + 1}`;
}

export interface Purchase {
  layout: RoomLayout;
  wallet: Wallet;
  /** Id do móvel comprado (fica guardado). */
  id: string;
}

/** Compra um item do catálogo pelo preço da loja; ele entra nos guardados. */
export function buyFurniture(layout: RoomLayout, wallet: Wallet, typeId: string): Purchase | null {
  const type = FURNITURE_TYPES[typeId];
  if (!type || type.price > wallet.money) return null;
  const id = newFurnitureId(layout);
  return {
    id,
    layout: { placed: layout.placed, stored: [...layout.stored, { id, type: typeId }] },
    wallet: { money: wallet.money - type.price, paid: { ...wallet.paid, [id]: type.price } },
  };
}

export interface Sale {
  layout: RoomLayout;
  wallet: Wallet;
  /** Quanto o jogador recebeu. */
  value: number;
}

/**
 * Vende um móvel do jogador (na sala ou guardado) pela metade do que ele pagou.
 * O que estava em cima dele vai para os guardados.
 */
export function sellFurniture(layout: RoomLayout, wallet: Wallet, id: string): Sale | null {
  const owned = [...layout.placed, ...layout.stored].some((item) => item.id === id);
  if (!owned) return null;
  const value = sellPrice(wallet.paid[id] ?? 0);
  const paid = { ...wallet.paid };
  delete paid[id];
  return {
    value,
    layout: {
      placed: layout.placed.filter((item) => item.id !== id && item.on !== id),
      stored: [
        ...layout.stored.filter((item) => item.id !== id),
        ...layout.placed
          .filter((item) => item.on === id)
          .map((item) => ({ id: item.id, type: item.type })),
      ],
    },
    wallet: { money: wallet.money + value, paid },
  };
}

const isAmount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

/**
 * Lê uma carteira salva e deixa de acordo com o layout: dinheiro inválido
 * volta ao do começo; móvel sem preço pago conta o preço da loja; preço de
 * móvel que o jogador não tem mais sai.
 */
export function sanitizeWallet(layout: RoomLayout, data: unknown): Wallet {
  const record = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
  const saved =
    typeof record.paid === 'object' && record.paid !== null
      ? (record.paid as Record<string, unknown>)
      : {};
  const paid: Record<string, number> = {};
  for (const { id, type } of [...layout.placed, ...layout.stored]) {
    const value = saved[id];
    paid[id] = isAmount(value) ? value : (FURNITURE_TYPES[type]?.price ?? 0);
  }
  return { money: isAmount(record.money) ? record.money : START_MONEY, paid };
}
