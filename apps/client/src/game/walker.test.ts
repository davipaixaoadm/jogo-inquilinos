import { describe, expect, it } from 'vitest';
import { findPath, type Tile } from '@inquilinos/shared';
import { Walker } from './walker';

/** Sala vazia sem limite: o caminho é sempre o menor em 8 direções. */
function walkTo(walker: Walker, destination: Tile) {
  walker.follow(findPath(walker.pathStart, destination, () => true)!);
}

describe('Walker', () => {
  it('começa parado no tile inicial', () => {
    const walker = new Walker({ x: 1, y: 1 });
    expect(walker.isWalking).toBe(false);
    expect(walker.position).toEqual({ x: 1, y: 1 });
  });

  it('anda um tile por passo no tempo certo', () => {
    const walker = new Walker({ x: 0, y: 0 }, 2); // 2 tiles por segundo
    walkTo(walker, { x: 2, y: 0 });
    walker.update(250);
    expect(walker.position).toEqual({ x: 0.5, y: 0 });
    walker.update(250);
    expect(walker.position).toEqual({ x: 1, y: 0 });
    walker.update(500);
    expect(walker.position).toEqual({ x: 2, y: 0 });
    expect(walker.isWalking).toBe(false);
  });

  it('um quadro longo não passa do destino', () => {
    const walker = new Walker({ x: 0, y: 0 }, 3);
    walkTo(walker, { x: 3, y: 3 });
    walker.update(10_000);
    expect(walker.position).toEqual({ x: 3, y: 3 });
    expect(walker.isWalking).toBe(false);
  });

  it('novo destino no meio do passo: termina o passo e segue do tile seguinte', () => {
    const walker = new Walker({ x: 0, y: 0 }, 1);
    walkTo(walker, { x: 3, y: 0 });
    walker.update(500); // metade do caminho até (1, 0)
    walkTo(walker, { x: 1, y: 2 });
    expect(walker.destination).toEqual({ x: 1, y: 2 });
    walker.update(500);
    expect(walker.position).toEqual({ x: 1, y: 0 });
    walker.update(2000);
    expect(walker.position).toEqual({ x: 1, y: 2 });
  });
});
