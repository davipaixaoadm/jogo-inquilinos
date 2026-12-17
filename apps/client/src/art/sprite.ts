import type { Footprint } from '@inquilinos/shared';
import { PALETTE, PALETTE_ID } from './palette';

export type { Footprint };

/**
 * Padrão de pixel art do jogo: cada tile tem 32×16 px (decidido na fase 1).
 * Um móvel ocupa `width` tiles no eixo x e `depth` no eixo y, e sobe `height` px.
 */
export const ART_TILE_WIDTH = 32;
export const ART_TILE_HEIGHT = 16;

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

/** Limites do arquivo do móvel: lados em tiles e altura em px. */
const MAX_FOOTPRINT = 4;
const MAX_HEIGHT = 96;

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

/** Cores da paleta já em RGB, para montar a imagem rápido. */
const PALETTE_RGB = PALETTE.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));

/** Imagem em cores da paleta: o móvel, ou o piso e as paredes montados. */
export type Bitmap = Pick<Sprite, 'width' | 'rows' | 'pixels'>;

/** Pixels em RGBA (como o ImageData do navegador), 1 px da arte = 1 px. */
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
   * Assento (opcionais): a parte de cada desenho que fica na frente do avatar
   * sentado, do mesmo tamanho. Vai por cima do avatar. De frente, o braço de
   * perto (o assento sem braço não tem); de costas, o encosto e o braço de perto.
   */
  frontCover?: string[];
  backCover?: string[];
  /**
   * Desenhos do movimento (opcional, gerados por código): a porta abrindo,
   * um por ângulo depois do de `rows` (a porta fechada), do mesmo tamanho.
   */
  frames?: string[][];
  /**
   * Cama (opcional, gerada por código): o desenho com o corpo do avatar
   * deitado marcado na coberta, de frente e de costas, do mesmo tamanho; a
   * parte dele que vai por cima da cabeça (a coberta e o que fica na frente);
   * e o centro da cabeça no travesseiro, em px da imagem.
   */
  lying?: {
    head: { x: number; y: number };
    backHead: { x: number; y: number };
    rows: string[];
    backRows: string[];
    cover: string[];
    backCover: string[];
  };
}

const SYMBOLS = '0123456789abcdefghijklmnopqrstuvwxyz';

/** Lê um arquivo de móvel (o desenho de frente). Lança erro em português se estiver inválido. */
export function spriteFromFile(data: unknown): Sprite {
  return readFile(data, (data as Partial<SpriteFile> | null)?.rows, '');
}

/** O desenho de costas do arquivo, ou null se ele não tiver. */
export function backSpriteFromFile(data: unknown): Sprite | null {
  const rows = (data as Partial<SpriteFile> | null)?.backRows;
  return rows === undefined ? null : readFile(data, rows, ' (costas)');
}

/** A parte do desenho de frente ou de costas que tampa o avatar sentado, ou null se não tiver. */
export function coverSpriteFromFile(data: unknown, view: 'front' | 'back'): Sprite | null {
  const file = data as Partial<SpriteFile> | null;
  const rows = view === 'front' ? file?.frontCover : file?.backCover;
  return rows === undefined
    ? null
    : readFile(data, rows, ` (assento, ${view === 'front' ? 'frente' : 'costas'})`);
}

/** Os desenhos do movimento (a porta abrindo), ou nenhum. */
export function frameSpritesFromFile(data: unknown): Sprite[] {
  const frames = (data as Partial<SpriteFile> | null)?.frames;
  if (frames === undefined) return [];
  if (!Array.isArray(frames)) throw new Error('Os desenhos do movimento precisam ser uma lista.');
  return frames.map((rows, i) => readFile(data, rows, ` (movimento ${i + 1})`));
}

/** Um desenho da cama com o avatar deitado: a cama, o que tampa a cabeça e o centro da cabeça. */
export interface LyingSprite {
  art: Sprite;
  cover: Sprite;
  head: { x: number; y: number };
}

/** A cama com o avatar deitado, de frente e de costas, ou null se o arquivo não tiver. */
export function lyingSpritesFromFile(
  data: unknown,
): { front: LyingSprite; back: LyingSprite } | null {
  const lying = (data as Partial<SpriteFile> | null)?.lying;
  if (lying === undefined) return null;
  const read = (view: 'front' | 'back'): LyingSprite => {
    const name = view === 'front' ? 'frente' : 'costas';
    const art = readFile(
      data,
      view === 'front' ? lying.rows : lying.backRows,
      ` (deitado, ${name})`,
    );
    const head = view === 'front' ? lying.head : lying.backHead;
    if (!head || !(head.x >= 0 && head.x <= art.width) || !(head.y >= 0 && head.y <= art.rows)) {
      throw new Error(`Cabeça fora do desenho (deitado, ${name}).`);
    }
    const cover = readFile(
      data,
      view === 'front' ? lying.cover : lying.backCover,
      ` (coberta, ${name})`,
    );
    return { art, cover, head: { x: head.x, y: head.y } };
  };
  return { front: read('front'), back: read('back') };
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
