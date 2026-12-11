import type { PlacedFurniture } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import { depthOrder } from './depth';
import { avatarBox, furnitureBox } from './furniture';

const bed = (x: number, y: number, direction: 0 | 1 = 0): PlacedFurniture => ({
  id: 'cama-1',
  type: 'cama-f1-3',
  x,
  y,
  direction,
});

/** Ordem [cama, avatar]: devolve quem é desenhado primeiro. */
function first(bedAt: PlacedFurniture, avatar: { x: number; y: number }): 'cama' | 'avatar' {
  const order = depthOrder([furnitureBox(bedAt), avatarBox(avatar)]);
  return order[0] === 0 ? 'cama' : 'avatar';
}

describe('ordem de desenho', () => {
  it('avatar no pé da cama fica na frente', () => {
    expect(first(bed(4, 0), { x: 4, y: 2 })).toBe('cama');
  });

  it('avatar atrás da cama fica atrás', () => {
    expect(first(bed(1, 0), { x: 0, y: 1 })).toBe('avatar');
  });

  it('avatar ao lado do fundo de um móvel comprido fica na frente', () => {
    // Sofá 1×4 em x = 0, y = 0..3; avatar em (1, 0). Pelo centro (x + y), o sofá
    // pareceria mais para a frente e cobriria o avatar.
    const sofa = { minX: -0.5, maxX: 0.5, minY: -0.5, maxY: 3.5 };
    expect(depthOrder([sofa, avatarBox({ x: 1, y: 0 })])).toEqual([0, 1]);
    // Avatar com x menor que o do sofá, ao lado dele: fica atrás.
    const sofa2 = { minX: 0.5, maxX: 1.5, minY: 0.5, maxY: 4.5 };
    expect(depthOrder([sofa2, avatarBox({ x: 0, y: 1 })])).toEqual([1, 0]);
  });

  it('no meio de um passo a ordem continua certa', () => {
    // Indo de (5,2) para (4,3), passando na frente da cama em (4,0)–(4,1).
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      expect(first(bed(4, 0), { x: 5 - t, y: 2 + t })).toBe('cama');
    }
  });

  it('ordena vários móveis sem perder nenhum', () => {
    const boxes = [
      furnitureBox(bed(4, 0)),
      furnitureBox({ ...bed(0, 5, 1), id: 'cama-2' }),
      avatarBox({ x: 2, y: 2 }),
    ];
    expect(depthOrder(boxes).sort()).toEqual([0, 1, 2]);
  });
});
