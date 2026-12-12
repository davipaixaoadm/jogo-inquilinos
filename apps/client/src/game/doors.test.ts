import type { Edge } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import {
  CLOSED_DOOR,
  crossesEdge,
  DOOR_CLOSE_MS,
  DOOR_OPEN_MS,
  doorFrame,
  edgeMiddle,
  updateDoor,
  type DoorState,
} from './doors';
import { Walker } from './walker';

// Porta do quarto (y ≤ 2) para a sala (y ≥ 3), na borda de trás do tile (1, 3).
const door: Edge = { x: 1, y: 3, direction: 0 };

describe('porta que abre sozinha', () => {
  it('o meio do vão fica na borda', () => {
    expect(edgeMiddle(door)).toEqual({ x: 1, y: 2.5 });
    expect(edgeMiddle({ x: 0, y: 4, direction: 1 })).toEqual({ x: -0.5, y: 4 });
  });

  it('sabe quando um passo atravessa o vão, nos dois sentidos', () => {
    expect(
      crossesEdge(
        [
          { x: 1, y: 2 },
          { x: 1, y: 3 },
        ],
        door,
      ),
    ).toBe(true);
    expect(
      crossesEdge(
        [
          { x: 1, y: 4 },
          { x: 1, y: 3 },
          { x: 1, y: 2 },
        ],
        door,
      ),
    ).toBe(true);
    expect(
      crossesEdge(
        [
          { x: 0, y: 3 },
          { x: 1, y: 3 },
          { x: 2, y: 3 },
        ],
        door,
      ),
    ).toBe(false);
    expect(crossesEdge([{ x: 1, y: 3 }], door)).toBe(false);
  });

  it('abre quando o avatar vai passar e fecha depois que ele se afasta', () => {
    const run = (
      state: DoorState,
      steps: { x: number; y: number }[],
      at: { x: number; y: number },
      ms: number,
    ) => updateDoor(state, door, steps, at, ms);
    // Vindo da sala: o próximo passo atravessa.
    let state = run(
      CLOSED_DOOR,
      [
        { x: 1, y: 4 },
        { x: 1, y: 3 },
        { x: 1, y: 2 },
      ],
      { x: 1, y: 3.6 },
      DOOR_OPEN_MS / 2,
    );
    expect(state).toEqual({ open: 0.5, held: true });
    state = run(
      state,
      [
        { x: 1, y: 3 },
        { x: 1, y: 2 },
      ],
      { x: 1, y: 2.8 },
      DOOR_OPEN_MS,
    );
    expect(state.open).toBe(1);
    // Parou logo depois do vão: continua aberta.
    state = run(state, [{ x: 1, y: 2 }], { x: 1, y: 2 }, 1000);
    expect(state).toEqual({ open: 1, held: true });
    // Foi embora: fecha.
    state = run(
      state,
      [
        { x: 1, y: 1 },
        { x: 0, y: 0 },
      ],
      { x: 1, y: 1.2 },
      DOOR_CLOSE_MS / 2,
    );
    expect(state).toEqual({ open: 0.5, held: false });
    state = run(state, [{ x: 0, y: 0 }], { x: 0, y: 0 }, DOOR_CLOSE_MS);
    expect(state.open).toBe(0);
    // Passando ao lado, sem atravessar, não abre.
    expect(
      run(
        state,
        [
          { x: 0, y: 3 },
          { x: 1, y: 3 },
          { x: 2, y: 3 },
        ],
        { x: 0.5, y: 3 },
        100,
      ),
    ).toBe(state);
  });

  it('escolhe o desenho pelo quanto está aberta', () => {
    expect(doorFrame({ open: 0, held: false }, 5)).toBe(0);
    expect(doorFrame({ open: 0.5, held: true }, 5)).toBe(2);
    expect(doorFrame({ open: 1, held: true }, 5)).toBe(4);
  });

  it('o avatar diz o passo atual e o próximo', () => {
    const walker = new Walker({ x: 1, y: 4 });
    expect(walker.nextSteps).toEqual([{ x: 1, y: 4 }]);
    walker.follow([
      { x: 1, y: 3 },
      { x: 1, y: 2 },
      { x: 1, y: 1 },
    ]);
    expect(walker.nextSteps).toEqual([
      { x: 1, y: 4 },
      { x: 1, y: 3 },
      { x: 1, y: 2 },
    ]);
  });
});
