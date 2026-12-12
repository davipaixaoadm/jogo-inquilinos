import { describe, expect, it } from 'vitest';
import {
  blockedTiles,
  canPlace,
  findFreeSpot,
  fitsEdge,
  putFurniture,
  sanitizeLayout,
  storeFurniture,
  wallTurns,
  type RoomLayout,
} from './layout';
import { isDoor, type Direction, type PlacedFurniture } from './furniture';
import { createPlan, createRoom, KITNET } from './room';

const room = createRoom(6, 8);
const bed = (id: string, x: number, y: number, direction: Direction = 0) => ({
  id,
  type: 'cama-f1-3',
  x,
  y,
  direction,
});

/** Tapete 2×3: de x a x+1 e de y a y+2 (girado, 3×2). */
const rug = (id: string, x: number, y: number, direction: Direction = 0) => ({
  id,
  type: 'tapete-f1-3',
  x,
  y,
  direction,
});

/** Mesa de cabeceira (tem tampo) e abajur (vai em cima), 1×1. */
const stand = (id: string, x: number, y: number, direction: Direction = 0) => ({
  id,
  type: 'mesa-cabeceira-f1-3',
  x,
  y,
  direction,
});
const lamp = (id: string, x: number, y: number, on?: string): PlacedFurniture => ({
  id,
  type: 'abajur-f1-2',
  x,
  y,
  direction: 0,
  ...(on === undefined ? {} : { on }),
});

/** Quadro de parede: o pequeno (1 tile) e o largo (2 tiles de parede). */
const picture = (id: string, x: number, y: number, direction: Direction = 0) => ({
  id,
  type: 'quadro-f1-2',
  x,
  y,
  direction,
});
const door = (id: string, x: number, y: number, direction: Direction = 0) => ({
  id,
  type: 'porta-f1-2',
  x,
  y,
  direction,
});
const wide = (id: string, x: number, y: number, direction: Direction = 0) => ({
  id,
  type: 'quadro-f1-4',
  x,
  y,
  direction,
});

describe('layout dos móveis', () => {
  it('não deixa sair da sala nem encostar em outro móvel', () => {
    const placed = [bed('a', 4, 0)]; // (4,0) e (4,1)
    expect(canPlace(room, placed, bed('b', 3, 0))).toBe(true);
    expect(canPlace(room, placed, bed('b', 4, 1))).toBe(false);
    expect(canPlace(room, placed, bed('b', 3, 1, 1))).toBe(false); // (3,1) e (4,1)
    expect(canPlace(room, placed, bed('b', 5, 7))).toBe(false); // (5,8) fora
    expect(canPlace(room, placed, bed('b', 5, 6))).toBe(true);
    // Ele mesmo não atrapalha: dá para girar no lugar.
    expect(canPlace(room, placed, bed('a', 4, 0, 1))).toBe(true); // (4,0) e (5,0)
    expect(canPlace(room, placed, bed('a', 5, 0, 1))).toBe(false); // (6,0) fora
  });

  it('tapete fica no piso: embaixo dos objetos, nunca em cima de outro tapete', () => {
    const withRug = [rug('t', 0, 0)];
    expect(canPlace(room, withRug, bed('a', 0, 0))).toBe(true); // cama em cima do tapete
    expect(canPlace(room, [bed('a', 1, 1)], rug('t', 0, 0))).toBe(true); // tapete embaixo da cama
    expect(canPlace(room, withRug, rug('u', 1, 2))).toBe(false); // encosta no outro tapete
    expect(canPlace(room, withRug, rug('u', 2, 0, 1))).toBe(true); // (2..4, 0..1)
    expect(canPlace(room, withRug, rug('u', 4, 0, 1))).toBe(false); // (6,0) fora
    // O avatar passa por cima do tapete, não da cama.
    expect(blockedTiles([rug('t', 0, 0), bed('a', 1, 1)])).toEqual([
      { x: 1, y: 1 },
      { x: 1, y: 2 },
    ]);
    // Layout salvo com cama em cima de tapete continua valendo.
    const data = { placed: [bed('a', 1, 1), rug('t', 0, 0), rug('u', 0, 2)], stored: [] };
    expect(sanitizeLayout(room, data)).toEqual({
      placed: [bed('a', 1, 1), rug('t', 0, 0)],
      stored: [{ id: 'u', type: 'tapete-f1-3' }],
    });
  });

  it('item pequeno vai em cima de um tampo, um por tile', () => {
    const room1 = [stand('m', 0, 0)];
    expect(canPlace(room, room1, lamp('l', 0, 0, 'm'))).toBe(true);
    expect(canPlace(room, room1, lamp('l', 1, 0, 'm'))).toBe(false); // fora do tampo
    expect(canPlace(room, room1, lamp('l', 0, 0, 'x'))).toBe(false); // móvel que não existe
    expect(canPlace(room, [bed('a', 0, 0)], lamp('l', 0, 0, 'a'))).toBe(false); // cama não tem tampo
    expect(canPlace(room, room1, { ...bed('a', 0, 0), on: 'm' })).toBe(false); // cama não sobe
    const withLamp = [...room1, lamp('l', 0, 0, 'm')];
    expect(canPlace(room, withLamp, lamp('k', 0, 0, 'm'))).toBe(false); // tile do tampo ocupado
    expect(canPlace(room, withLamp, lamp('k', 0, 0, 'l'))).toBe(false); // abajur não tem tampo
    // No chão, o abajur é um objeto como os outros.
    // Micro-ondas no balcão; a torre quente não sobe.
    const counter = { id: 'b', type: 'balcao-f1-3', x: 3, y: 3, direction: 0 as Direction };
    const microwave = (type: string) => ({ id: 'w', type, x: 3, y: 3, direction: 0, on: 'b' });
    expect(canPlace(room, [counter], microwave('micro-ondas-f1-4') as PlacedFurniture)).toBe(true);
    expect(canPlace(room, [counter], microwave('micro-ondas-f1-5') as PlacedFurniture)).toBe(false);
    expect(canPlace(room, room1, lamp('l', 0, 0))).toBe(false);
    expect(canPlace(room, withLamp, lamp('k', 1, 0))).toBe(true);
    // O abajur em cima não bloqueia o chão nem o avatar a mais.
    expect(canPlace(room, withLamp, bed('a', 1, 0))).toBe(true);
    expect(blockedTiles(withLamp)).toEqual([{ x: 0, y: 0 }]);
  });

  it('o que está em cima anda, gira e é guardado junto', () => {
    const layout: RoomLayout = { placed: [stand('m', 0, 0), lamp('l', 0, 0, 'm')], stored: [] };
    const moved = putFurniture(room, layout, { id: 'm', x: 3, y: 2, direction: 1 })!;
    // O abajur tem só 2 direções: segue o giro da mesa nelas.
    expect(moved.placed).toEqual([stand('m', 3, 2, 1), { ...lamp('l', 3, 2, 'm'), direction: 1 }]);
    // Tirar do tampo e pôr no chão; depois voltar para o tampo.
    const floor = putFurniture(room, layout, { id: 'l', x: 2, y: 2, direction: 0 })!;
    expect(floor.placed[1]).toEqual(lamp('l', 2, 2));
    const back = putFurniture(room, floor, { id: 'l', x: 0, y: 0, direction: 0, on: 'm' })!;
    expect(back.placed[1]).toEqual(lamp('l', 0, 0, 'm'));
    expect(storeFurniture(layout, 'm')).toEqual({
      placed: [],
      stored: [
        { id: 'm', type: 'mesa-cabeceira-f1-3' },
        { id: 'l', type: 'abajur-f1-2' },
      ],
    });
    // Layout salvo com o abajur antes da mesa, ou em cima de um móvel que não existe.
    const data = { placed: [lamp('l', 0, 0, 'm'), stand('m', 0, 0), lamp('k', 2, 2, 'x')] };
    expect(sanitizeLayout(room, data)).toEqual({
      placed: [stand('m', 0, 0), lamp('l', 0, 0, 'm')],
      stored: [{ id: 'k', type: 'abajur-f1-2' }],
    });
  });

  it('no rack (2×1), a TV e o abajur giram junto, cada um no seu canto do tampo', () => {
    const rack = (direction: Direction) => ({ id: 'r', type: 'rack-f1-2', x: 1, y: 1, direction });
    const tv = (x: number, y: number, direction: Direction, type = 'tv-f1-3') => ({
      id: 't',
      type,
      x,
      y,
      direction,
      on: 'r',
    });
    const layout: RoomLayout = {
      placed: [rack(0), tv(2, 1, 0), { ...lamp('l', 1, 1, 'r') }],
      stored: [],
    };
    expect(canPlace(room, layout.placed, tv(1, 1, 0, 'tv-f1-4'))).toBe(false); // abajur no caminho
    // Girado, o rack fica 1×2: a TV (na ponta +x) vai para a ponta +y.
    const turned = putFurniture(room, layout, { id: 'r', x: 1, y: 1, direction: 1 })!;
    expect(turned.placed).toEqual([
      rack(1),
      tv(1, 2, 1),
      { ...lamp('l', 1, 1, 'r'), direction: 1 },
    ]);
    // De costas, as pontas trocam de lado; o abajur tem só 2 direções.
    const back = putFurniture(room, layout, { id: 'r', x: 1, y: 1, direction: 2 })!;
    expect(back.placed).toEqual([rack(2), tv(1, 1, 2), lamp('l', 2, 1, 'r')]);
    // A TV de 50" (2×1) ocupa o tampo todo e gira com ele.
    const big: RoomLayout = { placed: [rack(0), tv(1, 1, 0, 'tv-f1-4')], stored: [] };
    expect(canPlace(room, [rack(0)], tv(2, 1, 0, 'tv-f1-4'))).toBe(false); // sai do tampo
    const bigTurned = putFurniture(room, big, { id: 'r', x: 1, y: 1, direction: 1 })!;
    expect(bigTurned.placed).toEqual([rack(1), tv(1, 1, 1, 'tv-f1-4')]);
  });

  it('quadro só vai na parede da direção, um por tile de parede', () => {
    // Direção 0: parede da direita (y = 0). Direção 1: parede da esquerda (x = 0).
    expect(canPlace(room, [], picture('q', 3, 0))).toBe(true);
    expect(canPlace(room, [], picture('q', 3, 1))).toBe(false);
    expect(canPlace(room, [], picture('q', 0, 5, 1))).toBe(true);
    expect(canPlace(room, [], picture('q', 3, 0, 1))).toBe(false);
    // O largo ocupa 2 tiles da parede e não passa do canto.
    expect(canPlace(room, [], wide('q', 4, 0))).toBe(true); // (4,0) e (5,0)
    expect(canPlace(room, [], wide('q', 5, 0))).toBe(false); // (6,0) fora
    expect(canPlace(room, [], wide('q', 0, 6, 1))).toBe(true); // (0,6) e (0,7)
    // Um por tile de parede; no canto (0,0) cabe um em cada parede.
    const placed = [wide('a', 2, 0), picture('b', 0, 0)];
    expect(canPlace(room, placed, picture('q', 3, 0))).toBe(false);
    expect(canPlace(room, placed, picture('q', 1, 0))).toBe(true);
    expect(canPlace(room, placed, picture('q', 0, 0, 1))).toBe(true);
    // Não disputa lugar com o que está no chão, não bloqueia o avatar, não sobe em tampo.
    expect(canPlace(room, [bed('c', 3, 0)], picture('q', 3, 0))).toBe(true);
    expect(canPlace(room, [picture('q', 3, 0)], bed('c', 3, 0))).toBe(true);
    expect(blockedTiles([picture('q', 3, 0)])).toEqual([]);
    expect(canPlace(room, [stand('s', 3, 0)], { ...picture('q', 3, 0), on: 's' })).toBe(false);
    // Na parede não vira de costas.
    expect(canPlace(room, [], picture('q', 3, 0, 2))).toBe(false);
  });

  it('o Girar do quadro tenta a outra parede do mesmo tile, depois o espelho', () => {
    expect(wallTurns(picture('q', 3, 0))).toEqual([picture('q', 3, 0, 1), picture('q', 0, 3, 1)]);
    expect(wallTurns(picture('q', 0, 3, 1))).toEqual([picture('q', 0, 3), picture('q', 3, 0)]);
    // Numa sala sem paredes dentro, o mesmo tile só tem a outra parede no canto.
    expect(canPlace(room, [], wallTurns(picture('q', 3, 0))[0]!)).toBe(false);
    expect(canPlace(room, [], wallTurns(picture('q', 0, 0))[0]!)).toBe(true);
  });

  it('acha um lugar livre na parede para o quadro', () => {
    const spot = findFreeSpot(
      room,
      [picture('a', 3, 0)],
      { id: 'q', type: 'quadro-f1-2', direction: 0 },
      { x: 3, y: 4 },
    );
    expect(spot).toEqual({ x: 2, y: 0 });
  });

  it('coloca, move, gira e guarda', () => {
    let layout: RoomLayout | null = { placed: [], stored: [{ id: 'a', type: 'cama-f1-3' }] };
    layout = putFurniture(room, layout, { id: 'a', x: 0, y: 0, direction: 0 });
    expect(layout).toEqual({ placed: [bed('a', 0, 0)], stored: [] });
    layout = putFurniture(room, layout!, { id: 'a', x: 2, y: 3, direction: 1 });
    expect(layout!.placed).toEqual([bed('a', 2, 3, 1)]);
    layout = storeFurniture(layout!, 'a');
    expect(layout).toEqual({ placed: [], stored: [{ id: 'a', type: 'cama-f1-3' }] });
  });

  it('recusa mudança inválida', () => {
    const layout: RoomLayout = { placed: [bed('a', 0, 0), bed('b', 2, 0)], stored: [] };
    expect(putFurniture(room, layout, { id: 'b', x: 0, y: 1, direction: 0 })).toBeNull();
    expect(putFurniture(room, layout, { id: 'x', x: 4, y: 4, direction: 0 })).toBeNull();
    // de costas ocupa os mesmos tiles; direção que não existe é recusada
    expect(putFurniture(room, layout, { id: 'a', x: 2, y: 3, direction: 2 })).not.toBeNull();
    const bad = { id: 'a', x: 2, y: 3, direction: 4 as Direction };
    expect(putFurniture(room, layout, bad)).toBeNull();
    expect(storeFurniture(layout, 'x')).toBeNull();
  });

  it('acha o lugar livre mais perto', () => {
    const placed = [bed('a', 2, 3)]; // (2,3) e (2,4)
    const item = { id: 'b', type: 'cama-f1-3', direction: 0 as const };
    expect(findFreeSpot(room, placed, item, { x: 2, y: 3 })).toEqual({ x: 1, y: 3 });
    // Com o avatar em (1,4), o lado esquerdo não serve.
    const free = (t: { x: number; y: number }) => !(t.x === 1 && t.y === 4);
    expect(findFreeSpot(room, placed, item, { x: 2, y: 3 }, free)).toEqual({ x: 3, y: 3 });
    const tiny = createRoom(1, 1);
    expect(findFreeSpot(tiny, [], item, { x: 0, y: 0 })).toBeNull();
  });

  it('arruma layout salvo inválido', () => {
    const data = {
      placed: [
        bed('a', 4, 0),
        bed('b', 4, 1), // encosta na 'a': vai para guardados
        bed('a', 0, 0), // id repetido
        { id: 'c', type: 'nave', x: 0, y: 0, direction: 0 }, // tipo desconhecido
        { id: 'd', type: 'cama-f1-3', x: 1.5, y: 0, direction: 0 }, // posição inválida
        bed('f', 0, 0, 3), // de costas girada: vale
        { id: 'g', type: 'cama-f1-3', x: 0, y: 3, direction: 4 }, // direção inválida
      ],
      stored: [{ id: 'e', type: 'cama-f1-3' }, { id: 'e', type: 'cama-f1-3' }, 'lixo'],
    };
    expect(sanitizeLayout(room, data)).toEqual({
      placed: [bed('a', 4, 0), bed('f', 0, 0, 3)],
      stored: [
        { id: 'b', type: 'cama-f1-3' },
        { id: 'd', type: 'cama-f1-3' },
        { id: 'g', type: 'cama-f1-3' },
        { id: 'e', type: 'cama-f1-3' },
      ],
    });
    expect(sanitizeLayout(room, 'lixo')).toEqual({ placed: [], stored: [] });
  });
});

describe('móveis e paredes de dentro', () => {
  // Quarto 2×2 no canto, com vão em (1,2) para a sala.
  const plan = createPlan({
    rows: ['QQS', 'QQS', 'SSS'],
    legend: { Q: 'quarto', S: 'sala' },
    openings: [{ x: 1, y: 2, direction: 0 }],
  });

  it('móvel do chão não fica em cima de parede nem de vão', () => {
    // Cama 1×2 (de y a y + 1).
    expect(canPlace(plan, [], bed('c', 0, 0))).toBe(true);
    expect(canPlace(plan, [], bed('c', 0, 1))).toBe(false); // (0,1) quarto, (0,2) sala
    expect(canPlace(plan, [], bed('c', 1, 1))).toBe(false); // em cima do vão
    expect(canPlace(plan, [], bed('c', 1, 1, 1))).toBe(false); // (1,1) quarto, (2,1) sala
    expect(canPlace(plan, [], bed('c', 2, 0))).toBe(true);
    // O tapete 2×3 também.
    expect(canPlace(plan, [], rug('t', 0, 0))).toBe(false);
  });

  it('na cozinha aberta, o móvel pode ficar entre ela e a sala', () => {
    // (7,4) cozinha e (7,5) sala, sem parede entre eles.
    expect(canPlace(KITNET, [], bed('c', 7, 4))).toBe(true);
    expect(canPlace(KITNET, [], bed('c', 4, 2))).toBe(false); // banheiro → corredor, com parede
  });

  it('quadro vai em parede de dentro, no lado do cômodo da frente, mas não no vão', () => {
    expect(canPlace(plan, [], picture('q', 0, 2))).toBe(true); // parede do quarto, lado da sala
    expect(canPlace(plan, [], picture('q', 2, 1, 1))).toBe(true); // parede do quarto, lado da sala
    expect(canPlace(plan, [], picture('q', 1, 2))).toBe(false); // o vão
    expect(canPlace(plan, [], picture('q', 1, 1))).toBe(false); // sem parede (dentro do quarto)
    expect(canPlace(plan, [], wide('q', 0, 2))).toBe(false); // passa pelo vão
  });

  it('a porta só vai num vão, uma por vão', () => {
    expect(isDoor(door('p', 1, 2))).toBe(true);
    expect(isDoor(picture('q', 0, 2))).toBe(false);
    expect(canPlace(plan, [], door('p', 1, 2))).toBe(true);
    expect(canPlace(plan, [], door('p', 0, 2))).toBe(false); // parede sem vão
    expect(canPlace(plan, [], door('p', 1, 1))).toBe(false); // sem parede
    expect(canPlace(plan, [door('a', 1, 2)], door('p', 1, 2))).toBe(false); // o vão já tem porta
    // Na kitnet, os 3 vãos de dentro e a entrada.
    expect(canPlace(KITNET, [], door('p', 0, 5, 1))).toBe(true);
    expect(fitsEdge(KITNET, 'porta-f1-1', { x: 5, y: 3, direction: 0 })).toBe(true);
    expect(fitsEdge(KITNET, 'quadro-f1-1', { x: 5, y: 3, direction: 0 })).toBe(false);
  });

  it('a janela só vai numa parede de fora, sem vão', () => {
    const win = (x: number, y: number, direction: Direction, type = 'janela-f1-2') => ({
      id: 'j',
      type,
      x,
      y,
      direction,
    });
    expect(isDoor(win(1, 0, 0))).toBe(false);
    expect(canPlace(plan, [], win(1, 0, 0))).toBe(true); // parede de fora da direita
    expect(canPlace(plan, [], win(0, 1, 1))).toBe(true); // a da esquerda
    expect(canPlace(plan, [], win(2, 0, 1))).toBe(false); // parede de dentro
    expect(canPlace(plan, [], picture('q', 2, 0, 1))).toBe(true);
    expect(canPlace(plan, [picture('q', 1, 0)], win(1, 0, 0))).toBe(false); // já tem quadro
    // A larga não passa pela entrada da kitnet.
    expect(canPlace(KITNET, [], win(0, 4, 1, 'janela-f1-3'))).toBe(false);
    expect(canPlace(KITNET, [], win(0, 6, 1, 'janela-f1-3'))).toBe(true);
    expect(fitsEdge(KITNET, 'janela-f1-1', { x: 0, y: 5, direction: 1 })).toBe(false);
  });

  it('a porta guardada vai para um vão livre', () => {
    const spot = findFreeSpot(
      plan,
      [],
      { id: 'p', type: 'porta-f1-1', direction: 0 },
      { x: 0, y: 0 },
    );
    expect(spot).toMatchObject({ x: 1, y: 2 });
    expect(
      findFreeSpot(
        plan,
        [door('a', 1, 2)],
        { id: 'p', type: 'porta-f1-1', direction: 0 },
        { x: 0, y: 0 },
      ),
    ).toBeNull();
  });
});
