import { describe, expect, it } from 'vitest';
import { simplePath } from './path';

describe('simplePath', () => {
  it('fica vazio quando já está no destino', () => {
    expect(simplePath({ x: 2, y: 2 }, { x: 2, y: 2 })).toEqual([]);
  });

  it('anda na diagonal e depois em linha reta', () => {
    expect(simplePath({ x: 0, y: 0 }, { x: 3, y: 1 })).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
    ]);
  });

  it('funciona em qualquer direção', () => {
    expect(simplePath({ x: 3, y: 3 }, { x: 1, y: 0 })).toEqual([
      { x: 2, y: 2 },
      { x: 1, y: 1 },
      { x: 1, y: 0 },
    ]);
  });
});
