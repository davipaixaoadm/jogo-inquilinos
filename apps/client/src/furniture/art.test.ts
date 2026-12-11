import { FURNITURE_TYPES } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import { furnitureArt, furnitureArtIds } from './art';

describe('arte dos móveis', () => {
  it('todo móvel do catálogo tem arte com os mesmos tiles', () => {
    for (const id of Object.keys(FURNITURE_TYPES)) {
      expect(() => furnitureArt(id)).not.toThrow();
    }
  });

  it('toda arte é de um móvel do catálogo', () => {
    for (const id of furnitureArtIds()) expect(FURNITURE_TYPES[id]).toBeDefined();
  });
});
