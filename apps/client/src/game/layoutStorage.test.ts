import { createRoom, sanitizeLayout } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import { defaultLayout, migrateLayout } from './layoutStorage';

const room = createRoom(6, 8);

describe('layout salvo', () => {
  it('a cama antiga vira a de 3 estrelas do fabricante 1, no mesmo lugar', () => {
    const v1 = {
      version: 1,
      placed: [{ id: 'cama-1', type: 'cama', x: 2, y: 3, direction: 1 }],
      stored: [{ id: 'cama-2', type: 'cama' }],
    };
    expect(sanitizeLayout(room, migrateLayout(v1))).toEqual({
      placed: [{ id: 'cama-1', type: 'cama-f1-3', x: 2, y: 3, direction: 1 }],
      stored: [{ id: 'cama-2', type: 'cama-f1-3' }],
    });
  });

  it('os ids sem fabricante viram os do fabricante 1, no mesmo lugar', () => {
    const v2 = {
      version: 2,
      placed: [{ id: 'movel-1', type: 'geladeira-5', x: 0, y: 0, direction: 2 }],
      stored: [
        { id: 'movel-2', type: 'cama-1' },
        { id: 'movel-3', type: 'fogao-4' },
      ],
    };
    expect(sanitizeLayout(room, migrateLayout(v2))).toEqual({
      placed: [{ id: 'movel-1', type: 'geladeira-f1-5', x: 0, y: 0, direction: 2 }],
      stored: [
        { id: 'movel-2', type: 'cama-f1-1' },
        { id: 'movel-3', type: 'fogao-f1-4' },
      ],
    });
  });

  it('o layout padrão é válido', () => {
    const layout = defaultLayout();
    expect(sanitizeLayout(room, layout)).toEqual(layout);
  });
});
