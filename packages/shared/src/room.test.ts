import { describe, expect, it } from 'vitest';
import { createRoom, isInsideRoom, sameTile } from './room';

describe('createRoom', () => {
  it('cria uma sala válida', () => {
    expect(createRoom(4, 4)).toEqual({ width: 4, depth: 4 });
  });

  it('recusa tamanhos inválidos', () => {
    expect(() => createRoom(0, 4)).toThrow();
    expect(() => createRoom(4, 2.5)).toThrow();
  });
});

describe('isInsideRoom', () => {
  const room = createRoom(4, 3);

  it('aceita os cantos', () => {
    expect(isInsideRoom(room, { x: 0, y: 0 })).toBe(true);
    expect(isInsideRoom(room, { x: 3, y: 2 })).toBe(true);
  });

  it('recusa fora da sala e posições quebradas', () => {
    expect(isInsideRoom(room, { x: 4, y: 0 })).toBe(false);
    expect(isInsideRoom(room, { x: 0, y: 3 })).toBe(false);
    expect(isInsideRoom(room, { x: -1, y: 0 })).toBe(false);
    expect(isInsideRoom(room, { x: 1.5, y: 1 })).toBe(false);
  });
});

describe('sameTile', () => {
  it('compara as coordenadas', () => {
    expect(sameTile({ x: 1, y: 2 }, { x: 1, y: 2 })).toBe(true);
    expect(sameTile({ x: 1, y: 2 }, { x: 2, y: 1 })).toBe(false);
  });
});
