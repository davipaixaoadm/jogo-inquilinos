import type { Tile } from './room';

/** Tiles que o móvel ocupa: `width` no eixo x e `depth` no eixo y. */
export interface Footprint {
  width: number;
  depth: number;
}

/** Qualidade do móvel, de 1 (pior) a 5 estrelas (ver docs/GDD.md). */
export type Stars = 1 | 2 | 3 | 4 | 5;

/**
 * Item do catálogo. Cada nível de qualidade é um item próprio, com a própria
 * arte (no cliente, com o mesmo id), e mais tarde preço e bônus de aluguel.
 */
export interface FurnitureType {
  id: string;
  name: string;
  /** Que móvel é (cama, geladeira...): os níveis da mesma categoria têm o mesmo uso. */
  category: string;
  stars: Stars;
  /** Tiles ocupados na direção 0 (como foi desenhado). */
  footprint: Footprint;
}

/**
 * Direção do móvel: 0 é como foi desenhado; 1 é girado 90°, mostrado
 * espelhado (troca os eixos x e y). Só 2 direções por enquanto (ver docs/GDD.md).
 */
export type Direction = 0 | 1;

/** Móvel colocado numa sala. É isto que vai para o banco (fase 3). */
export interface PlacedFurniture {
  /** Id deste móvel na sala. */
  id: string;
  /** Id do tipo no catálogo. */
  type: string;
  /** Tile de trás do móvel (menor x e menor y que ele ocupa). */
  x: number;
  y: number;
  direction: Direction;
}

const SINGLE_BED: Footprint = { width: 1, depth: 2 };

/** Catálogo de móveis. Cada um tem a arte em `apps/client/src/furniture/<id>.json`. */
export const FURNITURE_TYPES: Readonly<Record<string, FurnitureType>> = Object.fromEntries(
  (
    [
      ['cama-1', 'Colchão de solteiro velho', 1],
      ['cama-2', 'Cama de solteiro simples', 2],
      ['cama-3', 'Cama de solteiro', 3],
      ['cama-4', 'Cama box de solteiro', 4],
      ['cama-5', 'Cama box de solteiro de couro', 5],
    ] as const
  ).map(([id, name, stars]) => [id, { id, name, category: 'cama', stars, footprint: SINGLE_BED }]),
);

export function furnitureType(id: string): FurnitureType {
  const type = FURNITURE_TYPES[id];
  if (!type) throw new Error(`Móvel desconhecido: ${id}`);
  return type;
}

/** Tiles ocupados na direção dada: girar troca os eixos. */
export function rotatedFootprint(footprint: Footprint, direction: Direction): Footprint {
  return direction === 0 ? footprint : { width: footprint.depth, depth: footprint.width };
}

/** Footprint do móvel colocado, já girado. */
export function placedFootprint(placed: PlacedFurniture): Footprint {
  return rotatedFootprint(furnitureType(placed.type).footprint, placed.direction);
}

/** Todos os tiles que o móvel colocado ocupa. */
export function occupiedTiles(placed: PlacedFurniture): Tile[] {
  const { width, depth } = placedFootprint(placed);
  const tiles: Tile[] = [];
  for (let dy = 0; dy < depth; dy++) {
    for (let dx = 0; dx < width; dx++) tiles.push({ x: placed.x + dx, y: placed.y + dy });
  }
  return tiles;
}
