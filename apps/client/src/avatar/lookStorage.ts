import type { Look } from './compose';
import { DEFAULT_LOOK, sanitizeLook } from './look';

/**
 * O visual do avatar salvo no navegador. Provisório: na fase 3 vai para o
 * servidor, com o jogador (a roupa é grátis, então não é dado de economia).
 */
const STORAGE_KEY = 'inquilinos:visual';
const VERSION = 1;

export function loadLook(): Look {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeLook((JSON.parse(raw) as { look?: unknown }).look);
  } catch {
    // Salvo estragado ou navegador sem armazenamento: o visual do começo.
  }
  return DEFAULT_LOOK;
}

export function saveLook(look: Look): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, look }));
  } catch {
    // Sem armazenamento: o jogo segue sem salvar.
  }
}
