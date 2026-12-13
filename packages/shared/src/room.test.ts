import { describe, expect, it } from 'vitest';
import {
  canStep,
  createPlan,
  createRoom,
  edgeBetween,
  edgeKind,
  entrances,
  isInsideRoom,
  KITNET,
  sameTile,
  roomZones,
  wallEdges,
  zoneAt,
  type Edge,
} from './room';

describe('createRoom', () => {
  it('cria uma sala válida', () => {
    const room = createRoom(4, 4);
    expect(room).toEqual({ width: 4, depth: 4, walls: [], openings: [] });
    expect(roomZones(room).every((zone) => zone === 0)).toBe(true);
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

describe('planta com cômodos', () => {
  const plan = createPlan({
    rows: ['QQS', 'QQS', 'SSS'],
    openings: [{ x: 1, y: 2, direction: 0 }],
  });

  it('parede entre letras diferentes e nas bordas de fora; nada dentro do cômodo', () => {
    expect(edgeKind(plan, { x: 0, y: 0, direction: 0 })).toBe('wall'); // de fora
    expect(edgeKind(plan, { x: 0, y: 1, direction: 0 })).toBe('none'); // dentro do quarto
    expect(edgeKind(plan, { x: 2, y: 0, direction: 1 })).toBe('wall'); // quarto | sala
    expect(edgeKind(plan, { x: 0, y: 2, direction: 0 })).toBe('wall');
    expect(edgeKind(plan, { x: 1, y: 2, direction: 0 })).toBe('opening');
    expect(edgeKind(plan, { x: 3, y: 0, direction: 1 })).toBeNull(); // fora da sala
  });

  it('o avatar passa pelo vão, não pela parede', () => {
    expect(canStep(plan, { x: 1, y: 1 }, { x: 1, y: 2 })).toBe(true);
    expect(canStep(plan, { x: 0, y: 1 }, { x: 0, y: 2 })).toBe(false);
    expect(canStep(plan, { x: 1, y: 0 }, { x: 2, y: 0 })).toBe(false);
    expect(canStep(plan, { x: 2, y: 0 }, { x: 2, y: 1 })).toBe(true);
    expect(canStep(plan, { x: 0, y: 0 }, { x: 1, y: 1 })).toBe(false); // só lado com lado
  });

  it('a borda entre vizinhos é a de trás do tile da frente', () => {
    expect(edgeBetween({ x: 1, y: 1 }, { x: 1, y: 2 })).toEqual({ x: 1, y: 2, direction: 0 });
    expect(edgeBetween({ x: 2, y: 1 }, { x: 1, y: 1 })).toEqual({ x: 2, y: 1, direction: 1 });
  });

  it('cômodo é o que fica entre paredes: o vão separa', () => {
    expect(roomZones(plan)).toEqual([0, 0, 1, 0, 0, 1, 1, 1, 1]);
    expect(zoneAt(plan, { x: 3, y: 0 })).toBeNull();
  });

  it('recusa linha torta, vão fora de parede e abertura na parede de fora', () => {
    expect(() => createPlan({ rows: ['SS', 'S'] })).toThrow('linha 1');
    expect(() => createPlan({ rows: ['SS'], openings: [{ x: 1, y: 0, direction: 1 }] })).toThrow(
      'vão',
    );
    expect(() => createPlan({ rows: ['SS'], open: [{ x: 0, y: 0, direction: 0 }] })).toThrow(
      'abertura',
    );
  });

  it('vão na parede de fora é a entrada', () => {
    const entrance: Edge = { x: 0, y: 0, direction: 0 };
    const plan = createPlan({ rows: ['SS'], openings: [entrance] });
    expect(edgeKind(plan, entrance)).toBe('opening');
    expect(edgeKind(plan, { x: 1, y: 0, direction: 0 })).toBe('wall');
    expect(entrances(plan)).toEqual([entrance]);
  });
});

describe('a kitnet', () => {
  it('tem 80 m² em 4 cômodos entre paredes: a cozinha é aberta para a sala', () => {
    const size = (x: number, y: number) =>
      roomZones(KITNET).filter((zone) => zone === zoneAt(KITNET, { x, y })).length;
    expect(KITNET.width * KITNET.depth).toBe(80);
    expect(new Set(roomZones(KITNET)).size).toBe(4);
    // Quarto, banheiro, área de serviço, e sala com a cozinha.
    expect([size(0, 0), size(4, 0), size(6, 0), size(0, 5)]).toEqual([16, 6, 8, 38 + 12]);
    expect(zoneAt(KITNET, { x: 7, y: 3 })).toBe(zoneAt(KITNET, { x: 0, y: 5 }));
  });

  it('dá para chegar em todos os cômodos pela sala, e a cozinha é aberta na frente', () => {
    expect(canStep(KITNET, { x: 4, y: 3 }, { x: 3, y: 3 })).toBe(true); // porta do quarto
    expect(canStep(KITNET, { x: 5, y: 3 }, { x: 5, y: 2 })).toBe(true); // porta do banheiro
    expect(canStep(KITNET, { x: 9, y: 2 }, { x: 9, y: 1 })).toBe(true); // porta da área
    expect(canStep(KITNET, { x: 6, y: 5 }, { x: 6, y: 4 })).toBe(true); // sala → cozinha
    expect(canStep(KITNET, { x: 9, y: 5 }, { x: 9, y: 4 })).toBe(true);
    expect(canStep(KITNET, { x: 5, y: 4 }, { x: 6, y: 4 })).toBe(false); // parede da cozinha
    expect(canStep(KITNET, { x: 4, y: 3 }, { x: 4, y: 2 })).toBe(false); // parede do banheiro
    expect(canStep(KITNET, { x: 3, y: 4 }, { x: 3, y: 3 })).toBe(false); // parede do quarto
    expect(zoneAt(KITNET, { x: 4, y: 3 })).toBe(zoneAt(KITNET, { x: 0, y: 5 })); // o corredor
  });

  it('as paredes: as de fora primeiro, depois as de dentro, com os 3 vãos e a entrada', () => {
    const edges = wallEdges(KITNET);
    expect(edges.slice(0, 18).every((e) => (e.direction === 0 ? e.y === 0 : e.x === 0))).toBe(true);
    expect(edges).toHaveLength(18 + 19);
    expect(edges.filter((e) => edgeKind(KITNET, e) === 'opening')).toHaveLength(4);
    // A entrada fica na parede da esquerda, para a sala.
    expect(entrances(KITNET)).toEqual([{ x: 0, y: 5, direction: 1 }]);
    expect(zoneAt(KITNET, { x: 0, y: 5 })).toBe(zoneAt(KITNET, { x: 9, y: 7 }));
  });
});
