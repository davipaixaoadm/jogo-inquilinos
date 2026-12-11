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
