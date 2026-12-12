import { sanitizeWallet, type RoomLayout, type Wallet } from '@inquilinos/shared';

/**
 * Dinheiro e preços pagos, salvos no navegador. Provisório, para testar a
 * loja: na fase 3 a economia passa para o servidor (o cliente nunca decide
 * dinheiro no jogo online).
 */
const STORAGE_KEY = 'inquilinos:carteira';
const VERSION = 1;

/** Carteira salva, de acordo com os móveis do layout (sem salvo: dinheiro do começo). */
export function loadWallet(layout: RoomLayout): Wallet {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return sanitizeWallet(layout, raw ? JSON.parse(raw) : null);
  } catch {
    // Salvo estragado ou navegador sem armazenamento: começa do padrão.
    return sanitizeWallet(layout, null);
  }
}

export function saveWallet(wallet: Wallet): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, ...wallet }));
  } catch {
    // Sem armazenamento: o jogo segue sem salvar.
  }
}

/**
 * Dinheiro infinito, para testar montando a casa (provisório: sai na fase 3,
 * com a economia no servidor). `?dinheiro=infinito` no link liga e
 * `?dinheiro=normal` desliga; o navegador lembra entre as visitas.
 */
const TEST_MONEY_KEY = 'inquilinos:dinheiro-infinito';
export const TEST_MONEY = 999_999_999;

/** O modo de teste fica ligado? O link manda; sem nada no link, vale o que estava salvo. */
export function testMoneyMode(search: string, saved: boolean): boolean {
  const value = new URLSearchParams(search).get('dinheiro');
  if (value === 'infinito') return true;
  if (value === 'normal') return false;
  return saved;
}

export function loadTestMoney(): boolean {
  try {
    const on = testMoneyMode(location.search, localStorage.getItem(TEST_MONEY_KEY) === '1');
    if (on) localStorage.setItem(TEST_MONEY_KEY, '1');
    else localStorage.removeItem(TEST_MONEY_KEY);
    return on;
  } catch {
    return false;
  }
}

/**
 * No modo de teste, o jogo mostra e gasta `TEST_MONEY`, que volta cheio a
 * cada compra. O salvo continua com o dinheiro de verdade, que não muda.
 */
export function withTestMoney(wallet: Wallet, on: boolean): Wallet {
  return on ? { ...wallet, money: TEST_MONEY } : wallet;
}
