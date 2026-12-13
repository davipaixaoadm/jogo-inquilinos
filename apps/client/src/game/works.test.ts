import { KITNET } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import { tileToWorld } from './iso';
import { edgeGuides, edgeNear } from './works';

const at = (x: number, y: number) => tileToWorld({ x, y });

describe('a linha entre os tiles embaixo do dedo', () => {
  it('pega a borda de trás do tile, nas duas direções', () => {
    // Na linha y = 4,5, entre (2,4) e (2,5): a borda de trás de (2,5), direção 0.
    expect(edgeNear(KITNET, at(2.1, 4.55))).toEqual({ x: 2, y: 5, direction: 0 });
    // Na linha x = 2,5, entre (2,6) e (3,6): a de trás de (3,6), direção 1.
    expect(edgeNear(KITNET, at(2.45, 5.9))).toEqual({ x: 3, y: 6, direction: 1 });
  });

  it('no meio do tile, longe das linhas, não pega nada', () => {
    expect(edgeNear(KITNET, at(2, 6))).toBeNull();
  });

  it('não pega as paredes de fora nem fora da casa', () => {
    expect(edgeNear(KITNET, at(3, -0.45))).toBeNull();
    expect(edgeNear(KITNET, at(-0.5, 3))).toBeNull();
    expect(edgeNear(KITNET, at(3, 7.5))).toBeNull();
  });

  it('as guias cruzam a casa entre os tiles', () => {
    const guides = edgeGuides(KITNET);
    expect(guides).toHaveLength(9 + 7);
    expect(guides[0]).toEqual([at(0.5, -0.5), at(0.5, 7.5)]);
  });
});
