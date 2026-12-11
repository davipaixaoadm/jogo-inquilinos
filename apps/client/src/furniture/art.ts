import { furnitureType } from '@inquilinos/shared';
import { spriteFromFile, type Sprite } from '../art/sprite';

/**
 * Arte dos móveis: um arquivo (formato do editor) por item do catálogo, com o
 * mesmo id (`cama-3.json` é a arte de `cama-3`). Entra no build do jogo.
 * As camas são geradas por código em `tools/arte`.
 */
const files = import.meta.glob<unknown>('./*.json', { eager: true, import: 'default' });

const ART = new Map<string, Sprite>(
  Object.entries(files).map(([path, data]) => [
    path.slice(2, -'.json'.length),
    spriteFromFile(data),
  ]),
);

/** Ids que têm arte. */
export function furnitureArtIds(): string[] {
  return [...ART.keys()];
}

/** Arte do tipo de móvel, conferindo se os tiles batem com o catálogo. */
export function furnitureArt(typeId: string): Sprite {
  const art = ART.get(typeId);
  if (!art) throw new Error(`Móvel sem arte: ${typeId}`);
  const { footprint } = furnitureType(typeId);
  if (art.footprint.width !== footprint.width || art.footprint.depth !== footprint.depth) {
    throw new Error(`A arte de ${typeId} não ocupa os mesmos tiles do catálogo.`);
  }
  return art;
}
