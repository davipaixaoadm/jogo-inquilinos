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
  /** Quantas posições o Girar tem: 4 se o móvel tem desenho de costas, senão 2. */
  directions: 2 | 4;
}

/**
 * Direção do móvel, girando 90° por vez (ver docs/GDD.md):
 * 0 é de frente, como foi desenhado; 1 é de frente girado (o desenho espelhado,
 * troca os eixos x e y); 2 é de costas (o desenho de costas); 3 é de costas
 * girado (o desenho de costas espelhado, troca os eixos).
 */
export type Direction = 0 | 1 | 2 | 3;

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

type Level = readonly [stars: Stars, name: string];

/** Os 5 níveis de uma categoria, do pior para o melhor. O id é `<categoria>-<estrelas>`. */
function category(id: string, footprint: Footprint, levels: readonly Level[]): FurnitureType[] {
  return levels.map(([stars, name]) => ({
    id: `${id}-${stars}`,
    name,
    category: id,
    stars,
    footprint,
    directions: 4,
  }));
}

/** Catálogo de móveis. Cada um tem a arte em `apps/client/src/furniture/<id>.json`. */
export const FURNITURE_TYPES: Readonly<Record<string, FurnitureType>> = Object.fromEntries(
  [
    ...category('cama', { width: 1, depth: 2 }, [
      [1, 'Colchão de solteiro velho'],
      [2, 'Cama de solteiro simples'],
      [3, 'Cama de solteiro'],
      [4, 'Cama box de solteiro'],
      [5, 'Cama box de solteiro de couro'],
    ]),
    ...category('geladeira', { width: 1, depth: 1 }, [
      [1, 'Frigobar velho'],
      [2, 'Geladeira simples'],
      [3, 'Geladeira duplex'],
      [4, 'Geladeira inverse inox'],
      [5, 'Geladeira side by side'],
    ]),
    ...category('fogao', { width: 1, depth: 1 }, [
      [1, 'Fogareiro de 2 bocas'],
      [2, 'Fogão simples'],
      [3, 'Fogão com tampa de vidro'],
      [4, 'Fogão inox de 5 bocas'],
      [5, 'Fogão de indução'],
    ]),
  ].map((type) => [type.id, type]),
);

export function furnitureType(id: string): FurnitureType {
  const type = FURNITURE_TYPES[id];
  if (!type) throw new Error(`Móvel desconhecido: ${id}`);
  return type;
}

/** Tiles ocupados na direção dada: as direções 1 e 3 trocam os eixos. */
export function rotatedFootprint(footprint: Footprint, direction: Direction): Footprint {
  return direction % 2 === 0 ? footprint : { width: footprint.depth, depth: footprint.width };
}

/** A direção vale para o tipo? (2 e 3 só para quem tem desenho de costas.) */
export function isDirection(type: FurnitureType, value: unknown): value is Direction {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < type.directions;
}

/** As outras direções do tipo, na ordem do Girar (90° por vez) a partir da atual. */
export function nextDirections(type: FurnitureType, direction: Direction): Direction[] {
  const next: Direction[] = [];
  for (let step = 1; step < type.directions; step++) {
    next.push(((direction + step) % type.directions) as Direction);
  }
  return next;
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
