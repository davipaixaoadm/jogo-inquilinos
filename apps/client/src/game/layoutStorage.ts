import { sanitizeLayout, type Room, type RoomLayout } from '@inquilinos/shared';

/**
 * Layout dos móveis da kitnet salvo no navegador. Provisório: na fase 3 vai
 * para o servidor (só o layout e os eventos de economia vão para o banco).
 */
const STORAGE_KEY = 'inquilinos:kitnet:moveis';
const VERSION = 3;

/**
 * Ids de tipo que mudaram: a cama única virou a cama de 3 estrelas (versão 2)
 * e os ids ganharam o fabricante, `cama-3` virou `cama-f1-3` (versão 3).
 */
const RENAMED_TYPES: Readonly<Record<string, string>> = {
  cama: 'cama-f1-3',
  ...Object.fromEntries(
    ['cama', 'geladeira', 'fogao'].flatMap((kind) =>
      [1, 2, 3, 4, 5].map((stars) => [`${kind}-${stars}`, `${kind}-f1-${stars}`]),
    ),
  ),
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Atualiza um layout salvo por uma versão antiga do jogo. */
export function migrateLayout(data: unknown): unknown {
  if (!isRecord(data)) return data;
  const rename = (item: unknown) => {
    if (!isRecord(item) || typeof item.type !== 'string') return item;
    const type = RENAMED_TYPES[item.type];
    return type ? { ...item, type } : item;
  };
  const list = (value: unknown) => (Array.isArray(value) ? value.map(rename) : []);
  return { ...data, placed: list(data.placed), stored: list(data.stored) };
}

/** Primeira vez: só a cama de 3 estrelas, no quarto. O resto se compra na loja. */
export function defaultLayout(): RoomLayout {
  return {
    placed: [{ id: 'movel-1', type: 'cama-f1-3', x: 1, y: 0, direction: 0 }],
    stored: [],
  };
}

export function loadLayout(room: Room): RoomLayout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeLayout(room, migrateLayout(JSON.parse(raw)));
  } catch {
    // Salvo estragado ou navegador sem armazenamento: começa do padrão.
  }
  return defaultLayout();
}

export function saveLayout(layout: RoomLayout): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, ...layout }));
  } catch {
    // Sem armazenamento (aba anônima cheia, por exemplo): o jogo segue sem salvar.
  }
}
