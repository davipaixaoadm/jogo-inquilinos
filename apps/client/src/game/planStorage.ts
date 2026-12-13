import { planData, sanitizePlan, type Room } from '@inquilinos/shared';

/**
 * A planta da kitnet (paredes de dentro e vãos, depois da obra) salva no
 * navegador. Provisório: na fase 3 vai para o servidor junto com o layout.
 */
const STORAGE_KEY = 'inquilinos:kitnet:planta';
const VERSION = 1;

/** A planta salva, ou `base` (a do começo) se não tem salva ou ela não vale. */
export function loadPlan(base: Room): Room {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizePlan(base, JSON.parse(raw));
  } catch {
    // Salvo estragado ou navegador sem armazenamento: a planta do começo.
  }
  return base;
}

export function savePlan(room: Room): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, ...planData(room) }));
  } catch {
    // Sem armazenamento: o jogo segue sem salvar.
  }
}
