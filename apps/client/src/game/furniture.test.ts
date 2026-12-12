import { describe, expect, it } from 'vitest';
import { furnitureArt } from '../furniture/art';
import { createRoom, KITNET, type PlacedFurniture } from '@inquilinos/shared';
import {
  dropTarget,
  furnitureLift,
  furnitureRect,
  hitFurniture,
  wallSpot,
  wallTarget,
} from './furniture';
import { tileCorners, tileToWorld } from './iso';

describe('posição do móvel no mundo', () => {
  const art = furnitureArt('cama-f1-3'); // 1×2 tiles: imagem de 48 px de largura

  it('encaixa o canto de trás da arte no canto de trás do tile', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }, art);
    const [top] = tileCorners({ x: 4, y: 0 });
    expect(rect).toEqual({
      x: top.x - 32 * 2,
      y: top.y - art.height * 2,
      width: art.width * 2,
      height: art.rows * 2,
      mirrored: false,
    });
  });

  it('girada, a imagem espelha e cobre os tiles com x e y trocados', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 1 }, art);
    // Ocupa (4,0) e (5,0): vai do canto esquerdo de (4,0) ao canto direito de (5,0).
    const [, , , left] = tileCorners({ x: 4, y: 0 });
    const [, right] = tileCorners({ x: 5, y: 0 });
    expect(rect.mirrored).toBe(true);
    expect(rect.x).toBe(left.x);
    expect(rect.x + rect.width).toBe(right.x);
  });

  it('de costas fica no mesmo lugar; de costas girada espelha', () => {
    const back = furnitureArt('cama-f1-3', 2);
    expect(back).not.toBe(art);
    expect(furnitureArt('cama-f1-3', 3)).toBe(back);
    const front = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }, art);
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 2 }, back);
    expect(rect).toEqual(front);
    const turned = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 3 }, back);
    const flipped = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 1 }, art);
    expect(turned).toEqual(flipped);
  });

  it('o toque acerta o desenho, não o espaço vazio da imagem', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }, art);
    const items = [{ id: 'a', art, rect }];
    // Meio da coberta (o centro dos tiles do móvel, um pouco acima do piso).
    const [, , bottom] = tileCorners({ x: 4, y: 1 });
    expect(hitFurniture({ x: bottom.x, y: bottom.y - 30 }, items)).toBe('a');
    // Canto de cima à esquerda da imagem é transparente.
    expect(hitFurniture({ x: rect.x + 2, y: rect.y + 2 }, items)).toBeNull();
    // Espelhada, o canto de cima à direita fica vazio e o meio continua acertando.
    const flipped = furnitureRect({ id: 'b', type: 'cama-f1-3', x: 4, y: 0, direction: 1 }, art);
    const flippedItems = [{ id: 'b', art, rect: flipped }];
    expect(
      hitFurniture({ x: flipped.x + flipped.width - 2, y: flipped.y + 2 }, flippedItems),
    ).toBeNull();
  });

  it('o da frente ganha', () => {
    const rect = furnitureRect({ id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 }, art);
    const point = { x: rect.x + rect.width / 2, y: rect.y + rect.height - 20 };
    const items = [
      { id: 'frente', art, rect },
      { id: 'tras', art, rect },
    ];
    expect(hitFurniture(point, items)).toBe('frente');
  });
});

describe('item em cima de um tampo', () => {
  const stand: PlacedFurniture = { id: 'm', type: 'mesa-cabeceira-f1-2', x: 3, y: 3, direction: 0 };
  const lamp: PlacedFurniture = { id: 'l', type: 'abajur-f1-2', x: 0, y: 0, direction: 0 };
  const lift = furnitureLift({ ...lamp, x: 3, y: 3, on: 'm' }, [stand]);
  const tops = [{ base: stand, lift }];

  it('sobe o desenho a altura do tampo', () => {
    expect(lift).toBe(10 * 2);
    expect(furnitureLift(lamp, [stand])).toBe(0);
    const art = furnitureArt('abajur-f1-2');
    const low = furnitureRect(lamp, art);
    expect(furnitureRect(lamp, art, lift)).toEqual({ ...low, y: low.y - lift });
  });

  it('arrastado por cima do tampo, encaixa nele', () => {
    const center = tileToWorld(stand);
    // O desenho do abajur aparece em cima do tampo.
    expect(dropTarget(lamp, { x: center.x, y: center.y - lift }, tops)).toEqual({
      ...lamp,
      x: 3,
      y: 3,
      on: 'm',
    });
    // O pé do abajur no tile do móvel também encaixa.
    expect(dropTarget(lamp, center, tops)).toEqual({ ...lamp, x: 3, y: 3, on: 'm' });
  });

  it('longe do tampo vai para o chão; móvel grande nunca sobe', () => {
    const onTop = { ...lamp, x: 3, y: 3, on: 'm' };
    expect(dropTarget(onTop, tileToWorld({ x: 1, y: 1 }), tops)).toEqual({ ...lamp, x: 1, y: 1 });
    const chair: PlacedFurniture = { id: 'c', type: 'cadeira-f1-1', x: 0, y: 0, direction: 0 };
    const center = tileToWorld(stand);
    expect(dropTarget(chair, { x: center.x, y: center.y - lift }, tops)).toEqual({
      ...chair,
      x: 2,
      y: 2,
    });
  });
});

describe('quadro arrastado', () => {
  const room = createRoom(6, 8);
  const picture: PlacedFurniture = { id: 'q', type: 'quadro-f1-2', x: 2, y: 0, direction: 0 };
  const wide: PlacedFurniture = { id: 'w', type: 'quadro-f1-4', x: 2, y: 0, direction: 0 };
  const left = (y: number) => wallSpot({ ...picture, x: 0, y, direction: 1 });

  it('o ponto na parede fica à direita do canto na parede da direita e à esquerda na outra', () => {
    expect(wallSpot({ ...picture, x: 0 }).x).toBeGreaterThan(0);
    expect(left(0).x).toBeLessThan(0);
  });

  it('à direita do canto do fundo vai para a parede da direita, no lugar mais perto do ponto', () => {
    expect(wallTarget(picture, wallSpot({ ...picture, x: 4 }), room)).toEqual({ ...picture, x: 4 });
    const near = wallSpot({ ...picture, x: 3 });
    expect(wallTarget(picture, { x: near.x + 10, y: near.y + 10 }, room)).toEqual({
      ...picture,
      x: 3,
    });
  });

  it('vai para a parede de dentro mais perto, do lado do cômodo da frente, e não no vão', () => {
    // No corredor, perto da parede do banheiro (bordas (4..5, 3, 0); o vão é a (5, 3)).
    const wall = { ...picture, x: 4, y: 3 };
    expect(wallTarget(picture, wallSpot(wall), KITNET)).toEqual(wall);
    const door = wallSpot({ ...picture, x: 5, y: 3 });
    const target = wallTarget(picture, door, KITNET);
    expect(target.y === 3 && target.x === 5 && target.direction === 0).toBe(false);
  });

  it('a porta vai para o vão mais perto, até a entrada', () => {
    const door: PlacedFurniture = { id: 'p', type: 'porta-f1-3', x: 1, y: 3, direction: 0 };
    // Na parede da cozinha, no fim do corredor: o vão do banheiro, (5, 3).
    expect(wallTarget(door, wallSpot({ ...door, x: 6, y: 3, direction: 1 }), KITNET)).toEqual({
      ...door,
      x: 5,
      y: 3,
    });
    // Na parede da esquerda da sala: a entrada.
    expect(wallTarget(door, wallSpot({ ...door, x: 0, y: 6, direction: 1 }), KITNET)).toEqual({
      ...door,
      x: 0,
      y: 5,
      direction: 1,
    });
  });

  it('a janela só vai para as paredes de fora', () => {
    const win: PlacedFurniture = { id: 'j', type: 'janela-f1-2', x: 1, y: 0, direction: 0 };
    // O dedo na parede de dentro entre a área de serviço e a cozinha: vai
    // para a parede de fora mais perto, a da área.
    expect(wallTarget(win, wallSpot({ ...win, x: 7, y: 2 }), KITNET)).toEqual({ ...win, x: 6 });
    // Na parede da esquerda, na entrada: não fica no vão.
    expect(wallTarget(win, wallSpot({ ...win, x: 0, y: 5, direction: 1 }), KITNET)).toMatchObject({
      x: 0,
      direction: 1,
    });
    expect(wallTarget(win, wallSpot({ ...win, x: 0, y: 5, direction: 1 }), KITNET)?.y).not.toBe(5);
  });

  it('à esquerda vai para a parede da esquerda, espelhado', () => {
    expect(wallTarget(picture, left(5), room)).toEqual({ ...picture, x: 0, y: 5, direction: 1 });
  });

  it('no canto, fica na parede em que está até o dedo passar para o outro lado', () => {
    const corner: PlacedFurniture = { ...picture, x: 0, y: 0, direction: 1 };
    expect(wallTarget(corner, { x: left(0).x + 15, y: 0 }, room)).toEqual(corner);
    expect(wallTarget(corner, { x: left(0).x + 17, y: 0 }, room)).toEqual({
      ...corner,
      direction: 0,
    });
  });

  it('não passa do fim da parede', () => {
    expect(wallTarget(wide, wallSpot({ ...wide, x: 9 }), room)).toEqual({ ...wide, x: 4 });
    expect(wallTarget(wide, left(12), room)).toEqual({ ...wide, x: 0, y: 6, direction: 1 });
  });
});
