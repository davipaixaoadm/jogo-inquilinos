import {
  AVATAR_ART,
  BODIES,
  SLOTS,
  type AvatarBody,
  type AvatarData,
  type GarmentSlot,
  type Look,
  type Worn,
} from './compose';

/** Visual do começo (e do que não vale num visual salvo). */
export const DEFAULT_LOOK: Look = {
  body: 'homem',
  skin: 'tom3',
  hair: 'curto',
  hairColor: 'castanho',
  top: { id: 'camiseta', color: 'azul' },
  bottom: { id: 'calca', color: 'jeans' },
  shoes: { id: 'tenis', color: 'branco' },
  necklace: { id: 'sem-colar', color: 'amarelo' },
  watch: { id: 'sem-relogio', color: 'preto' },
  earrings: { id: 'sem-brinco', color: 'amarelo' },
  glasses: { id: 'sem-oculos', color: 'preto' },
  hat: { id: 'sem-chapeu', color: 'vermelho' },
};

/** Os ids de um mapa da arte, na ordem do arquivo. */
export const idsOf = (map: Readonly<Record<string, unknown>>): string[] => Object.keys(map);

/** As peças de uma parte do corpo, na ordem do arquivo. */
export const garmentsFor = (slot: GarmentSlot, data: AvatarData = AVATAR_ART): string[] =>
  idsOf(data.garments).filter((id) => data.garments[id]!.slot === slot);

/** A peça não tem cor para escolher: não cobre nada nem tem desenho (descalço, sem chapéu). */
export const isBare = (id: string, data: AvatarData = AVATAR_ART): boolean => {
  const garment = data.garments[id];
  return !garment?.regions && !garment?.views && !garment?.bodies;
};

/**
 * Confere um visual (salvo no navegador, por exemplo): o que não existe na arte
 * volta ao do começo, campo por campo.
 */
export function sanitizeLook(raw: unknown, data: AvatarData = AVATAR_ART): Look {
  const look = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<
    Record<keyof Look, unknown>
  >;
  const pick = (value: unknown, valid: Readonly<Record<string, unknown>>, fallback: string) =>
    typeof value === 'string' && Object.hasOwn(valid, value) ? value : fallback;
  /** A peça tem de ser daquela parte (o visual salvo antes dos acessórios fica sem eles). */
  const worn = (slot: GarmentSlot): Worn => {
    const value = (look[slot] ?? {}) as Partial<Record<keyof Worn, unknown>>;
    const fallback = DEFAULT_LOOK[slot];
    const id = typeof value.id === 'string' ? value.id : '';
    return {
      id: data.garments[id]?.slot === slot ? id : fallback.id,
      color: pick(value.color, data.ramps.roupa, fallback.color),
    };
  };
  const body = BODIES.includes(look.body as AvatarBody)
    ? (look.body as AvatarBody)
    : DEFAULT_LOOK.body;
  return {
    body,
    skin: pick(look.skin, data.ramps.pele, DEFAULT_LOOK.skin),
    hair: pick(look.hair, data.hair, DEFAULT_LOOK.hair),
    hairColor: pick(look.hairColor, data.ramps.cabelo, DEFAULT_LOOK.hairColor),
    ...(Object.fromEntries(SLOTS.map((slot) => [slot, worn(slot)])) as Record<GarmentSlot, Worn>),
  };
}
