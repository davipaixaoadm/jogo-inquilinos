import { ART_TILE_HEIGHT, ART_TILE_WIDTH, readRows } from '../art/sprite';
import { PALETTE_ID } from '../art/palette';

/**
 * Texturas de piso e parede, geradas por código em `tools/arte/superficies.py`
 * (um arquivo por tipo, com o mesmo nome). Não são móveis: o jogo monta o
 * piso e as paredes da sala com elas (`game/surfaces.ts`).
 *
 * - Piso: o retângulo de um tile (32×16), em algumas variações.
 * - Parede: uma faixa de `WALL_ART_HEIGHT` px de altura, medida ao longo da
 *   parede (sem a inclinação do isométrico), com largura múltipla de 16 (um
 *   trecho de parede por tile). Linha 0 é o topo.
 */
export type SurfaceKind = 'floor' | 'wall';

export interface SurfaceArt {
  name: string;
  kind: SurfaceKind;
  width: number;
  height: number;
  /** Cores da paleta, linha por linha (`width` × `height`), uma por variação. */
  variants: Uint8Array[];
  /**
   * Piso com desenho que passa de um tile para o outro: as variações são um
   * bloco de `period` × `period` tiles, e cada tile usa a da posição dele no
   * bloco. Sem período (1), a variação é sorteada pela posição.
   */
  period: number;
}

/** Altura da parede na arte (px), a mesma dos itens de parede. */
export const WALL_ART_HEIGHT = 36;
/** Largura de um trecho de parede (1 tile) na faixa da textura. */
export const WALL_SEGMENT = ART_TILE_WIDTH / 2;

interface SurfaceFile {
  format: 'inquilinos-superficie';
  version: 1;
  name: string;
  kind: SurfaceKind;
  palette: string;
  width: number;
  height: number;
  period?: number;
  variants: unknown[][];
}

/** Lê um arquivo de piso ou parede. Lança erro em português se estiver inválido. */
export function surfaceFromFile(data: unknown): SurfaceArt {
  const file = data as Partial<SurfaceFile> | null;
  if (!file || file.format !== 'inquilinos-superficie' || file.version !== 1) {
    throw new Error('Não é um arquivo de piso ou parede deste jogo.');
  }
  if (file.palette !== PALETTE_ID) throw new Error(`Paleta desconhecida: ${file.palette}.`);
  const { kind, width, height } = file;
  const name = String(file.name);
  if (kind === 'floor') {
    if (width !== ART_TILE_WIDTH || height !== ART_TILE_HEIGHT) {
      throw new Error(`O piso ${name} precisa ter ${ART_TILE_WIDTH}×${ART_TILE_HEIGHT} px.`);
    }
  } else if (kind === 'wall') {
    if (!Number.isInteger(width) || width! < WALL_SEGMENT || width! % WALL_SEGMENT !== 0) {
      throw new Error(`A parede ${name} precisa ter largura múltipla de ${WALL_SEGMENT} px.`);
    }
    if (height !== WALL_ART_HEIGHT) {
      throw new Error(`A parede ${name} precisa ter ${WALL_ART_HEIGHT} px de altura.`);
    }
  } else {
    throw new Error(`Tipo desconhecido: ${String(kind)}.`);
  }
  if (!Array.isArray(file.variants) || file.variants.length === 0) {
    throw new Error(`${name} não tem desenho.`);
  }
  const period = file.period ?? 1;
  if (!Number.isInteger(period) || period < 1 || (period > 1 && kind !== 'floor')) {
    throw new Error(`Período inválido em ${name}.`);
  }
  if (period > 1 && file.variants.length !== period * period) {
    throw new Error(
      `${name} precisa de ${period * period} variações (bloco de ${period}×${period}).`,
    );
  }
  const variants = file.variants.map((rows, i) => {
    if (!Array.isArray(rows) || rows.length !== height) {
      throw new Error(`Número de linhas errado em ${name}.`);
    }
    const pixels = readRows(rows, width!, ` (${name}, variação ${i + 1})`);
    if (pixels.includes(0)) throw new Error(`${name} tem pixel vazio: piso e parede são cheios.`);
    return pixels;
  });
  return { name, kind, width: width!, height: height!, variants, period };
}

const files = import.meta.glob<unknown>('./*.json', { eager: true, import: 'default' });

const SURFACES = new Map<string, SurfaceArt>(
  Object.entries(files).map(([path, data]) => [
    path.slice(2, -'.json'.length),
    surfaceFromFile(data),
  ]),
);

/** Nomes que têm textura. */
export function surfaceNames(): string[] {
  return [...SURFACES.keys()];
}

/** Textura pelo nome; lança erro se não existir. */
export function surfaceArt(name: string): SurfaceArt {
  const art = SURFACES.get(name);
  if (!art) throw new Error(`Piso ou parede sem textura: ${name}.`);
  return art;
}

/** O piso e a parede de toda sala nova (e de onde a reforma tirou o que tinha). */
export const DEFAULT_FLOOR = 'piso-cimento';
export const DEFAULT_WALL = 'parede-reboco';
