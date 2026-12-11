import { sanitizeLayout, type Room, type RoomLayout } from '@inquilinos/shared';

/**
 * Layout dos móveis da kitnet salvo no navegador. Provisório: na fase 3 vai
 * para o servidor (só o layout e os eventos de economia vão para o banco).
 */
const STORAGE_KEY = 'inquilinos:kitnet:moveis';

/** Primeira vez: uma cama na sala e outra guardada, para testar o "colocar". */
export function defaultLayout(): RoomLayout {
  return {
    placed: [{ id: 'cama-1', type: 'cama', x: 4, y: 0, direction: 0 }],
    stored: [{ id: 'cama-2', type: 'cama' }],
  };
}

export function loadLayout(room: Room): RoomLayout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeLayout(room, JSON.parse(raw));
  } catch {
    // Salvo estragado ou navegador sem armazenamento: começa do padrão.
  }
  return defaultLayout();
}

export function saveLayout(layout: RoomLayout): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...layout }));
  } catch {
    // Sem armazenamento (aba anônima cheia, por exemplo): o jogo segue sem salvar.
  }
}
