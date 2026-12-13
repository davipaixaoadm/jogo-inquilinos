import {
  canStep,
  findPath,
  isInsideRoom,
  KITNET,
  setInnerWall,
  setOpening,
  type Edge,
  type Room,
  type Tile,
} from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import {
  CLOSED_DOOR,
  crossesEdge,
  DOOR_CLOSE_MS,
  DOOR_OPEN_MS,
  doorFrame,
  edgeMiddle,
  edgeSides,
  throughDoor,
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

describe('tocar na porta de dentro', () => {
  // Kitnet: a porta do quarto (3, 3) para a sala (4, 3).
  const quarto: Edge = { x: 4, y: 3, direction: 1 };
  /** Caminho pela planta, sem móveis (ou sem os tiles de `blocked`). */
  const pathIn =
    (room: Room, from: Tile, blocked: Tile[] = []) =>
    (tile: Tile) =>
      findPath(
        from,
        tile,
        (t) => isInsideRoom(room, t) && !blocked.some((b) => b.x === t.x && b.y === t.y),
        (a, b) => canStep(room, a, b),
      );
  const go = (room: Room, edge: Edge, from: Tile, blocked: Tile[] = []) =>
    throughDoor(room, edge, from, pathIn(room, from, blocked))?.tile ?? null;

  it('os dois lados são o tile de trás e o da borda', () => {
    expect(edgeSides(quarto)).toEqual([
      { x: 3, y: 3 },
      { x: 4, y: 3 },
    ]);
    expect(edgeSides({ x: 5, y: 3, direction: 0 })).toEqual([
      { x: 5, y: 2 },
      { x: 5, y: 3 },
    ]);
  });

  it('atravessa para o outro cômodo e para no tile da porta', () => {
    expect(go(KITNET, quarto, { x: 7, y: 6 })).toEqual({ x: 3, y: 3 });
    expect(go(KITNET, quarto, { x: 1, y: 1 })).toEqual({ x: 4, y: 3 });
    // Já no tile da porta: um passo para o outro lado.
    const result = throughDoor(KITNET, quarto, { x: 4, y: 3 }, pathIn(KITNET, { x: 4, y: 3 }));
    expect(result).toEqual({ tile: { x: 3, y: 3 }, path: [{ x: 3, y: 3 }] });
  });

  it('de um terceiro cômodo, vai para o lado de lá do vão', () => {
    // Da área de serviço até a porta do quarto: passa pela sala e entra no quarto.
    expect(go(KITNET, quarto, { x: 7, y: 0 })).toEqual({ x: 3, y: 3 });
  });

  it('parede solta no meio do cômodo: vai para o outro lado dela', () => {
    const stub: Edge = { x: 7, y: 6, direction: 0 };
    const room = setOpening(setInnerWall(KITNET, stub, true)!, stub, true)!;
    expect(go(room, stub, { x: 7, y: 7 })).toEqual({ x: 7, y: 5 });
    expect(go(room, stub, { x: 7, y: 4 })).toEqual({ x: 7, y: 6 });
  });

  it('móvel no tile do outro lado: não vai', () => {
    expect(go(KITNET, quarto, { x: 7, y: 6 }, [{ x: 3, y: 3 }])).toBeNull();
    // Na própria frente da porta: o outro lado fica sem caminho.
    expect(go(KITNET, quarto, { x: 7, y: 6 }, [{ x: 4, y: 3 }])).toBeNull();
  });
});
