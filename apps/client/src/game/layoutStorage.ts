import { FURNITURE_TYPES, sanitizeLayout, type Room, type RoomLayout } from '@inquilinos/shared';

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

/**
 * Protótipo, enquanto não tem loja: todo item do catálogo que o jogador ainda
 * não tem entra nos guardados, para dar para testar cada móvel novo.
 */
export function withAllCatalogItems(layout: RoomLayout): RoomLayout {
  const all = [...layout.placed, ...layout.stored];
  const owned = new Set(all.map((f) => f.type));
  const ids = new Set(all.map((f) => f.id));
  const stored = [...layout.stored];
  let n = 1;
  for (const type of Object.keys(FURNITURE_TYPES)) {
    if (owned.has(type)) continue;
    while (ids.has(`movel-${n}`)) n++;
    ids.add(`movel-${n}`);
    stored.push({ id: `movel-${n}`, type });
  }
  return { placed: layout.placed, stored };
}

/** Primeira vez: a cama de 3 estrelas na sala e o resto guardado. */
export function defaultLayout(): RoomLayout {
  return withAllCatalogItems({
    placed: [{ id: 'movel-1', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }],
    stored: [],
  });
}

export function loadLayout(room: Room): RoomLayout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return withAllCatalogItems(sanitizeLayout(room, migrateLayout(JSON.parse(raw))));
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
