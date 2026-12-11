import { describe, expect, it } from 'vitest';
import { cloneSprite, createSprite, getPixel, setPixel } from '../art/sprite';
import { History } from './history';

describe('History', () => {
  it('desfaz e refaz', () => {
    const history = new History(cloneSprite);
    let sprite = createSprite('x', { width: 1, depth: 1 }, 0);
    history.push(sprite);
    setPixel(sprite, 1, 1, 5);

    sprite = history.undo(sprite)!;
    expect(getPixel(sprite, 1, 1)).toBe(0);
    expect(history.canUndo).toBe(false);

    sprite = history.redo(sprite)!;
    expect(getPixel(sprite, 1, 1)).toBe(5);
    expect(history.canRedo).toBe(false);
  });

  it('uma mudança nova apaga o refazer', () => {
    const history = new History(cloneSprite);
    const sprite = createSprite('x', { width: 1, depth: 1 }, 0);
    history.push(sprite);
    history.undo(sprite);
    history.push(sprite);
    expect(history.canRedo).toBe(false);
  });

  it('guarda no máximo o limite', () => {
    const history = new History(cloneSprite, 2);
    const sprite = createSprite('x', { width: 1, depth: 1 }, 0);
    history.push(sprite);
    history.push(sprite);
    history.push(sprite);
    expect(history.undo(sprite)).not.toBeNull();
    expect(history.undo(sprite)).not.toBeNull();
    expect(history.undo(sprite)).toBeNull();
  });
});
