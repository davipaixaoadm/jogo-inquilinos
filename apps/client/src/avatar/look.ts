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
  hat: { id: 'nenhum', color: 'vermelho' },
};

/** Os ids de um mapa da arte, na ordem do arquivo. */
export const idsOf = (map: Readonly<Record<string, unknown>>): string[] => Object.keys(map);

/** As peças de uma parte do corpo, na ordem do arquivo. */
export const garmentsFor = (slot: GarmentSlot, data: AvatarData = AVATAR_ART): string[] =>
  idsOf(data.garments).filter((id) => data.garments[id]!.slot === slot);

/** A peça não tem cor para escolher (descalço). */
export const isBare = (id: string, data: AvatarData = AVATAR_ART): boolean =>
  !data.garments[id]?.regions;

/** Sem chapéu: o chapéu não tem desenho, nem cor para escolher. */
export const isHatless = (id: string, data: AvatarData = AVATAR_ART): boolean =>
  !data.hats[id]?.views.frente.length;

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
  /** A peça vestida, se o id passa no teste; a cor é sempre uma da roupa. */
  const wornOf = (raw: unknown, valid: (id: string) => boolean, fallback: Worn): Worn => {
    const value = (raw ?? {}) as Partial<Record<keyof Worn, unknown>>;
    const id = typeof value.id === 'string' ? value.id : '';
    return {
      id: valid(id) ? id : fallback.id,
      color: pick(value.color, data.ramps.roupa, fallback.color),
    };
  };
  const worn = (slot: GarmentSlot): Worn =>
    wornOf(look[slot], (id) => data.garments[id]?.slot === slot, DEFAULT_LOOK[slot]);
  const body = BODIES.includes(look.body as AvatarBody)
    ? (look.body as AvatarBody)
    : DEFAULT_LOOK.body;
  return {
    body,
    skin: pick(look.skin, data.ramps.pele, DEFAULT_LOOK.skin),
    hair: pick(look.hair, data.hair, DEFAULT_LOOK.hair),
    hairColor: pick(look.hairColor, data.ramps.cabelo, DEFAULT_LOOK.hairColor),
    ...(Object.fromEntries(SLOTS.map((slot) => [slot, worn(slot)])) as Record<GarmentSlot, Worn>),
    // Visual salvo antes dos chapéus: fica sem chapéu.
    hat: wornOf(look.hat, (id) => Object.hasOwn(data.hats, id), DEFAULT_LOOK.hat),
  };
}
