import { describe, expect, it } from 'vitest';
import { backCorner, backSpriteFromFile, getPixel, spriteFromFile, spriteSize } from './sprite';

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
});

/** Linhas em branco de um móvel 1×1 sem altura (32×16). */
const blankRows = () => Array.from({ length: 16 }, () => '.'.repeat(32));
/** Troca o caractere da coluna `x` da linha `y`. */
const paint = (rows: string[], x: number, y: number, char: string) => {
  rows[y] = rows[y]!.slice(0, x) + char + rows[y]!.slice(x + 1);
  return rows;
};
const file = (rows: string[], extra: object = {}) => ({
  format: 'inquilinos-movel',
  version: 1,
  name: 'x',
  footprint: { width: 1, depth: 1 },
  height: 0,
  palette: 'provisoria',
  rows,
  ...extra,
});

describe('arquivo do móvel', () => {
  it('lê o nome, o tamanho e as cores', () => {
    const sprite = spriteFromFile(file(paint(blankRows(), 3, 4, '0')));
    expect(sprite.name).toBe('x');
    expect(sprite.width).toBe(32);
    expect(getPixel(sprite, 3, 4)).toBe(1);
    expect(getPixel(sprite, 4, 4)).toBe(0);
  });

  it('recusa arquivo de outro tipo ou estragado', () => {
    expect(() => spriteFromFile({ hello: 1 })).toThrow('Não é um arquivo de móvel');
    expect(() => spriteFromFile(file(blankRows().slice(1)))).toThrow('linhas');
    expect(() => spriteFromFile(file(paint(blankRows(), 0, 0, 'z')))).toThrow('Cor desconhecida');
    expect(() => spriteFromFile(file(blankRows(), { height: 500 }))).toThrow('Altura');
    expect(() => spriteFromFile(file(blankRows(), { palette: 'outra' }))).toThrow('Paleta');
  });

  it('lê o desenho de costas, que é opcional', () => {
    const front = paint(blankRows(), 16, 1, '2');
    expect(backSpriteFromFile(file(front))).toBeNull();
    const back = paint(blankRows(), 16, 2, '4');
    const sprite = backSpriteFromFile(file(front, { backRows: back }))!;
    expect(getPixel(sprite, 16, 2)).toBe(5);
    expect(getPixel(sprite, 16, 1)).toBe(0);
    expect(getPixel(spriteFromFile(file(front, { backRows: back })), 16, 1)).toBe(3);
    expect(() => backSpriteFromFile(file(front, { backRows: back.slice(1) }))).toThrow('(costas)');
  });
});
