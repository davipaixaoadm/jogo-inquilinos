import { describe, expect, it } from 'vitest';
import {
  backCorner,
  backSpriteFromFile,
  createSprite,
  drawLine,
  floodFill,
  footprintGuide,
  getPixel,
  isBlankSprite,
  resizeSprite,
  setPixel,
  spriteFromFile,
  spriteSize,
  spriteToFile,
} from './sprite';

describe('tamanho do móvel', () => {
  it('1×1 tile com 0 de altura é um losango de 32×16', () => {
    expect(spriteSize({ width: 1, depth: 1 }, 0)).toEqual({ width: 32, rows: 16 });
  });

  it('cama 1×2 com 24 px de altura', () => {
    expect(spriteSize({ width: 1, depth: 2 }, 24)).toEqual({ width: 48, rows: 48 });
  });

  it('o canto de trás fica no topo do losango', () => {
    expect(backCorner({ width: 1, depth: 2 }, 24)).toEqual({ x: 32, y: 24 });
  });

  it('a guia do piso fecha nas bordas da imagem', () => {
    const { floor, top } = footprintGuide({ width: 2, depth: 1 }, 10);
    const { width, rows } = spriteSize({ width: 2, depth: 1 }, 10);
    expect(Math.min(...floor.map((p) => p.x))).toBe(0);
    expect(Math.max(...floor.map((p) => p.x))).toBe(width);
    expect(Math.max(...floor.map((p) => p.y))).toBe(rows);
    expect(Math.min(...top.map((p) => p.y))).toBe(0);
  });
});

describe('desenho', () => {
  it('lápis fora da imagem não faz nada', () => {
    const sprite = createSprite('x', { width: 1, depth: 1 }, 0);
    expect(setPixel(sprite, -1, 0, 3)).toBe(false);
    expect(setPixel(sprite, 32, 0, 3)).toBe(false);
  });

  it('linha liga os dois pontos sem buracos', () => {
    const sprite = createSprite('x', { width: 1, depth: 1 }, 0);
    drawLine(sprite, { x: 0, y: 0 }, { x: 6, y: 3 }, 1);
    let count = 0;
    for (let i = 0; i < sprite.pixels.length; i++) if (sprite.pixels[i]) count++;
    expect(count).toBe(7);
    expect(getPixel(sprite, 0, 0)).toBe(1);
    expect(getPixel(sprite, 6, 3)).toBe(1);
  });

  it('balde pinta só a área ligada', () => {
    const sprite = createSprite('x', { width: 1, depth: 1 }, 0);
    // parede vertical na coluna 5
    drawLine(sprite, { x: 5, y: 0 }, { x: 5, y: 15 }, 2);
    floodFill(sprite, 0, 0, 3);
    expect(getPixel(sprite, 4, 10)).toBe(3);
    expect(getPixel(sprite, 5, 10)).toBe(2);
    expect(getPixel(sprite, 6, 10)).toBe(0);
  });

  it('mudar o tamanho mantém o desenho preso no canto de trás', () => {
    const sprite = createSprite('x', { width: 1, depth: 1 }, 8);
    const corner = backCorner(sprite.footprint, sprite.height);
    setPixel(sprite, corner.x, corner.y, 4);
    const bigger = resizeSprite(sprite, { width: 2, depth: 2 }, 20);
    const next = backCorner(bigger.footprint, bigger.height);
    expect(getPixel(bigger, next.x, next.y)).toBe(4);
  });
});

describe('arquivo do móvel', () => {
  it('ida e volta mantém tudo', () => {
    const sprite = createSprite('cama', { width: 1, depth: 2 }, 24);
    setPixel(sprite, 3, 4, 1);
    setPixel(sprite, 10, 30, 24);
    const file = spriteToFile(sprite);
    expect(file.rows).toHaveLength(48);
    expect(file.rows[4]![3]).toBe('0');
    expect(file.rows[30]![10]).toBe('n');
    const back = spriteFromFile(JSON.parse(JSON.stringify(file)));
    expect(back.name).toBe('cama');
    expect(back.pixels).toEqual(sprite.pixels);
  });

  it('recusa arquivo de outro tipo ou estragado', () => {
    expect(() => spriteFromFile({ hello: 1 })).toThrow('Não é um arquivo de móvel');
    const file = spriteToFile(createSprite('x', { width: 1, depth: 1 }, 0));
    expect(() => spriteFromFile({ ...file, rows: file.rows.slice(1) })).toThrow('linhas');
    const bad = [...file.rows];
    bad[0] = 'z' + bad[0]!.slice(1);
    expect(() => spriteFromFile({ ...file, rows: bad })).toThrow('Cor desconhecida');
  });

  it('lê o desenho de costas, que é opcional', () => {
    const front = createSprite('x', { width: 1, depth: 1 }, 0);
    setPixel(front, 16, 1, 3);
    const file = spriteToFile(front);
    expect(backSpriteFromFile(file)).toBeNull();
    const rows = spriteToFile(createSprite('x', { width: 1, depth: 1 }, 0)).rows;
    rows[2] = rows[2]!.slice(0, 16) + '4' + rows[2]!.slice(17);
    const back = backSpriteFromFile({ ...file, backRows: rows })!;
    expect(getPixel(back, 16, 2)).toBe(5);
    expect(getPixel(back, 16, 1)).toBe(0);
    expect(getPixel(spriteFromFile({ ...file, backRows: rows }), 16, 1)).toBe(3);
    expect(() => backSpriteFromFile({ ...file, backRows: rows.slice(1) })).toThrow('(costas)');
  });

  it('grava as costas só se tiverem desenho', () => {
    const front = createSprite('x', { width: 1, depth: 1 }, 0);
    const back = createSprite('x', { width: 1, depth: 1 }, 0);
    expect(isBlankSprite(back)).toBe(true);
    expect(spriteToFile(front, back).backRows).toBeUndefined();
    setPixel(back, 16, 2, 5);
    expect(isBlankSprite(back)).toBe(false);
    const file = spriteToFile(front, back);
    expect(getPixel(backSpriteFromFile(file)!, 16, 2)).toBe(5);
    const other = createSprite('x', { width: 2, depth: 1 }, 0);
    setPixel(other, 1, 8, 5);
    expect(() => spriteToFile(front, other)).toThrow('tamanho');
  });
});
