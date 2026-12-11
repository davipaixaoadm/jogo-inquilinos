import { FURNITURE_TYPES, createRoom, sanitizeLayout } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import { defaultLayout, migrateLayout, withAllCatalogItems } from './layoutStorage';

const room = createRoom(6, 8);

describe('layout salvo', () => {
  it('a cama antiga vira a de 3 estrelas, no mesmo lugar', () => {
    const v1 = {
      version: 1,
      placed: [{ id: 'cama-1', type: 'cama', x: 2, y: 3, direction: 1 }],
      stored: [{ id: 'cama-2', type: 'cama' }],
    };
    expect(sanitizeLayout(room, migrateLayout(v1))).toEqual({
      placed: [{ id: 'cama-1', type: 'cama-3', x: 2, y: 3, direction: 1 }],
      stored: [{ id: 'cama-2', type: 'cama-3' }],
    });
  });

  it('dá os itens do catálogo que faltam, com ids novos', () => {
    const layout = withAllCatalogItems({
      placed: [{ id: 'movel-1', type: 'cama-3', x: 4, y: 0, direction: 0 }],
      stored: [{ id: 'movel-2', type: 'cama-1' }],
    });
    const types = [...layout.placed, ...layout.stored].map((f) => f.type).sort();
    expect(types).toEqual(Object.keys(FURNITURE_TYPES).sort());
    const ids = [...layout.placed, ...layout.stored].map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    // Rodar de novo não dá nada a mais.
    expect(withAllCatalogItems(layout)).toEqual(layout);
  });

  it('o layout padrão é válido e tem todos os itens', () => {
    const layout = defaultLayout();
    expect(sanitizeLayout(room, layout)).toEqual(layout);
    expect(layout.placed.length + layout.stored.length).toBe(Object.keys(FURNITURE_TYPES).length);
  });
});
