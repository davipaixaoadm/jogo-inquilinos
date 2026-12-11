import { NO_FINISHES, sanitizeFinishes, type Room, type RoomFinishes } from '@inquilinos/shared';

/**
 * Pisos e paredes da kitnet (a reforma concluída) salvos no navegador, à parte dos
 * móveis. Provisório: na fase 3 vai para o servidor junto com o layout.
 */
const STORAGE_KEY = 'inquilinos:kitnet:acabamentos';
const VERSION = 1;

export function loadFinishes(room: Room): RoomFinishes {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeFinishes(room, JSON.parse(raw));
  } catch {
    // Salvo estragado ou navegador sem armazenamento: tudo no cimento.
  }
  return NO_FINISHES;
}

export function saveFinishes(finishes: RoomFinishes): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, ...finishes }));
  } catch {
    // Sem armazenamento: o jogo segue sem salvar.
  }
}
