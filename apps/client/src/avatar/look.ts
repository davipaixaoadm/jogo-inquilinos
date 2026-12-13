import type { Look } from './compose';

/** Visual do começo, até a tela de visual existir. */
export const DEFAULT_LOOK: Look = {
  body: 'homem',
  skin: 'media',
  hair: 'curto',
  hairColor: 'castanho',
  top: { id: 'camiseta', color: 'azul' },
  bottom: { id: 'calca', color: 'jeans' },
  shoes: { id: 'tenis', color: 'branco' },
};
