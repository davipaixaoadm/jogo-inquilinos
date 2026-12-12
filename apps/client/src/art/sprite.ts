import type { Footprint } from '@inquilinos/shared';
import { PALETTE, PALETTE_ID } from './palette';

export type { Footprint };

/**
 * Padrão de pixel art do jogo: cada tile tem 32×16 px (decidido na fase 1).
 * Um móvel ocupa `width` tiles no eixo x e `depth` no eixo y, e sobe `height` px.
 */
export const ART_TILE_WIDTH = 32;
export const ART_TILE_HEIGHT = 16;

interface Point {
  x: number;
  y: number;
}

export interface Sprite {
  name: string;
  footprint: Footprint;
  /** Altura do móvel acima do piso, em px. */
  height: number;
  width: number;
  /** Linhas × colunas, em px. */
  rows: number;
  /** Índice da paleta de cada pixel (0 = transparente), linha por linha. */
  pixels: Uint8Array;
}

export const MAX_FOOTPRINT = 4;
export const MAX_HEIGHT = 96;

/** Tamanho da imagem: o losango do piso mais a altura do móvel. */
export function spriteSize(footprint: Footprint, height: number): { width: number; rows: number } {
  const span = footprint.width + footprint.depth;
  return { width: (span * ART_TILE_WIDTH) / 2, rows: (span * ART_TILE_HEIGHT) / 2 + height };
}

/**
 * Canto de trás do piso do móvel (topo do losango), em px da imagem.
 * É o ponto que o jogo encaixa no canto de trás do tile do móvel.
 */
export function backCorner(footprint: Footprint, height: number): { x: number; y: number } {
  return { x: (footprint.depth * ART_TILE_WIDTH) / 2, y: height };
}

export function createSprite(name: string, footprint: Footprint, height: number): Sprite {
  const { width, rows } = spriteSize(footprint, height);
  return { name, footprint, height, width, rows, pixels: new Uint8Array(width * rows) };
}

export function getPixel(sprite: Sprite, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= sprite.width || y >= sprite.rows) return 0;
  return sprite.pixels[y * sprite.width + x]!;
}

/** Devolve se mudou alguma coisa. */
export function setPixel(sprite: Sprite, x: number, y: number, color: number): boolean {
  if (x < 0 || y < 0 || x >= sprite.width || y >= sprite.rows) return false;
  const i = y * sprite.width + x;
  if (sprite.pixels[i] === color) return false;
  sprite.pixels[i] = color;
  return true;
}

/** Pinta uma linha reta (Bresenham), para o traço não falhar quando o dedo anda rápido. */
export function drawLine(
  sprite: Sprite,
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: number,
): boolean {
  let { x, y } = from;
  const dx = Math.abs(to.x - x);
  const dy = -Math.abs(to.y - y);
  const sx = x < to.x ? 1 : -1;
  const sy = y < to.y ? 1 : -1;
  let err = dx + dy;
  let changed = false;
  for (;;) {
    changed = setPixel(sprite, x, y, color) || changed;
    if (x === to.x && y === to.y) return changed;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/** Balde: pinta a área da mesma cor ligada ao pixel (4 vizinhos). */
export function floodFill(sprite: Sprite, x: number, y: number, color: number): boolean {
  if (x < 0 || y < 0 || x >= sprite.width || y >= sprite.rows) return false;
  const target = getPixel(sprite, x, y);
  if (target === color) return false;
  const stack = [y * sprite.width + x];
  while (stack.length > 0) {
    const i = stack.pop()!;
    if (sprite.pixels[i] !== target) continue;
    sprite.pixels[i] = color;
    const px = i % sprite.width;
    if (px > 0) stack.push(i - 1);
    if (px < sprite.width - 1) stack.push(i + 1);
    if (i >= sprite.width) stack.push(i - sprite.width);
    if (i < sprite.pixels.length - sprite.width) stack.push(i + sprite.width);
  }
  return true;
}

/**
 * Muda o tamanho do móvel mantendo o desenho preso no canto de trás do piso.
 * O que sair da nova imagem se perde.
 */
export function resizeSprite(sprite: Sprite, footprint: Footprint, height: number): Sprite {
  const next = createSprite(sprite.name, footprint, height);
  const from = backCorner(sprite.footprint, sprite.height);
  const to = backCorner(footprint, height);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  for (let y = 0; y < sprite.rows; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const color = getPixel(sprite, x, y);
      if (color !== 0) setPixel(next, x + dx, y + dy, color);
    }
  }
  return next;
}

/** Cores da paleta já em RGB, para montar a imagem rápido. */
const PALETTE_RGB = PALETTE.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));

/** Pixels em RGBA (como o ImageData do navegador), 1 px da arte = 1 px. */
/** Imagem em cores da paleta: o móvel, ou o piso e as paredes montados. */
export type Bitmap = Pick<Sprite, 'width' | 'rows' | 'pixels'>;

export function spriteRgba(sprite: Bitmap): Uint8ClampedArray<ArrayBuffer> {
  const data = new Uint8ClampedArray(sprite.pixels.length * 4);
  for (let i = 0; i < sprite.pixels.length; i++) {
    const color = sprite.pixels[i]!;
    if (color === 0) continue;
    const [r, g, b] = PALETTE_RGB[color - 1]!;
    data.set([r!, g!, b!, 255], i * 4);
  }
  return data;
}

export function cloneSprite(sprite: Sprite): Sprite {
  return { ...sprite, footprint: { ...sprite.footprint }, pixels: sprite.pixels.slice() };
}

/**
 * Linhas-guia do piso e da "caixa" do móvel, em px da imagem:
 * losango do piso, losango do topo e as três arestas verticais visíveis.
 */
export function footprintGuide(
  footprint: Footprint,
  height: number,
): { floor: Point[]; top: Point[]; edges: [Point, Point][] } {
  const t = backCorner(footprint, height);
  const hw = ART_TILE_WIDTH / 2;
  const hh = ART_TILE_HEIGHT / 2;
  const floor = [
    t,
    { x: t.x + footprint.width * hw, y: t.y + footprint.width * hh },
    {
      x: t.x + (footprint.width - footprint.depth) * hw,
      y: t.y + (footprint.width + footprint.depth) * hh,
    },
    { x: t.x - footprint.depth * hw, y: t.y + footprint.depth * hh },
  ];
  const top = floor.map((p) => ({ x: p.x, y: p.y - height }));
  const edges: [Point, Point][] = [1, 2, 3].map((i) => [floor[i]!, top[i]!]);
  return { floor, top, edges };
}

/** Arquivo do móvel: JSON legível, uma linha de texto por linha de pixels. */
export interface SpriteFile {
  format: 'inquilinos-movel';
  version: 1;
  name: string;
  footprint: Footprint;
  height: number;
  palette: string;
  /** `.` é transparente; `0`–`9` e `a`–`z` são as cores 1 a 36 da paleta. */
  rows: string[];
  /** Desenho de costas (opcional), do mesmo tamanho: o móvel girado 180°. */
  backRows?: string[];
  /**
   * Desenhos do movimento (opcional, gerados por código): a porta abrindo,
   * um por ângulo depois do de `rows` (a porta fechada), do mesmo tamanho.
   */
  frames?: string[][];
}

const SYMBOLS = '0123456789abcdefghijklmnopqrstuvwxyz';

/** O desenho não tem nenhum pixel pintado. */
export function isBlankSprite(sprite: Sprite): boolean {
  return sprite.pixels.every((color) => color === 0);
}

/**
 * Arquivo do móvel. `back` é o desenho de costas (do mesmo tamanho): só entra
 * no arquivo se tiver algo pintado.
 */
export function spriteToFile(sprite: Sprite, back: Sprite | null = null): SpriteFile {
  const file: SpriteFile = {
    format: 'inquilinos-movel',
    version: 1,
    name: sprite.name,
    footprint: { ...sprite.footprint },
    height: sprite.height,
    palette: PALETTE_ID,
    rows: toRows(sprite),
  };
  if (back && !isBlankSprite(back)) {
    if (back.width !== sprite.width || back.rows !== sprite.rows) {
      throw new Error('O desenho de costas precisa ter o tamanho da frente.');
    }
    file.backRows = toRows(back);
  }
  return file;
}

function toRows(sprite: Sprite): string[] {
  const rows: string[] = [];
  for (let y = 0; y < sprite.rows; y++) {
    let row = '';
    for (let x = 0; x < sprite.width; x++) {
      const color = getPixel(sprite, x, y);
      row += color === 0 ? '.' : SYMBOLS[color - 1];
    }
    rows.push(row);
  }
  return rows;
}

/** Lê um arquivo de móvel (o desenho de frente). Lança erro em português se estiver inválido. */
export function spriteFromFile(data: unknown): Sprite {
  return readFile(data, (data as Partial<SpriteFile> | null)?.rows, '');
}

/** O desenho de costas do arquivo, ou null se ele não tiver. */
export function backSpriteFromFile(data: unknown): Sprite | null {
  const rows = (data as Partial<SpriteFile> | null)?.backRows;
  return rows === undefined ? null : readFile(data, rows, ' (costas)');
}

/** Os desenhos do movimento (a porta abrindo), ou nenhum. */
export function frameSpritesFromFile(data: unknown): Sprite[] {
  const frames = (data as Partial<SpriteFile> | null)?.frames;
  if (frames === undefined) return [];
  if (!Array.isArray(frames)) throw new Error('Os desenhos do movimento precisam ser uma lista.');
  return frames.map((rows, i) => readFile(data, rows, ` (movimento ${i + 1})`));
}

function readFile(data: unknown, rows: unknown, where: string): Sprite {
  const file = data as Partial<SpriteFile> | null;
  if (!file || file.format !== 'inquilinos-movel' || file.version !== 1) {
    throw new Error('Não é um arquivo de móvel deste jogo.');
  }
  const { footprint, height } = file;
  const validSide = (n: unknown) =>
    Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_FOOTPRINT;
  if (!footprint || !validSide(footprint.width) || !validSide(footprint.depth)) {
    throw new Error('Tamanho em tiles inválido.');
  }
  if (!Number.isInteger(height) || height! < 0 || height! > MAX_HEIGHT) {
    throw new Error('Altura inválida.');
  }
  if (file.palette !== PALETTE_ID) throw new Error(`Paleta desconhecida: ${file.palette}.`);
  const sprite = createSprite(String(file.name ?? 'movel'), footprint, height!);
  if (!Array.isArray(rows) || rows.length !== sprite.rows) {
    throw new Error(`Número de linhas não bate com o tamanho${where}.`);
  }
  sprite.pixels.set(readRows(rows, sprite.width, where));
  return sprite;
}

/**
 * Lê linhas de símbolos da paleta (`.` transparente, `0`–`9` e `a`–`z` as
 * cores 1 a 36), todas com `width` caracteres. Lança erro em português.
 */
export function readRows(rows: readonly unknown[], width: number, where = ''): Uint8Array {
  const pixels = new Uint8Array(rows.length * width);
  rows.forEach((row, y) => {
    if (typeof row !== 'string' || row.length !== width) {
      throw new Error(`Linha ${y + 1} com tamanho errado${where}.`);
    }
    for (let x = 0; x < row.length; x++) {
      const char = row[x]!;
      if (char === '.') continue;
      const color = SYMBOLS.indexOf(char) + 1;
      if (color === 0 || color > PALETTE.length) {
        throw new Error(`Cor desconhecida "${char}" na linha ${y + 1}${where}.`);
      }
      pixels[y * width + x] = color;
    }
  });
  return pixels;
}
