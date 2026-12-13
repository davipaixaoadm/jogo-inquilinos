/**
 * Avatar em pixel art (ver docs/ARQUITETURA.md, "Avatar"). A arte vem de
 * `tools/arte/avatar.py` (`avatar.json`): cada pose é um desenho de regiões do
 * corpo, sem cor, e o visual (`Look`) diz a pele, o cabelo e a roupa que cobre
 * cada região. Aqui o desenho vira uma imagem RGBA.
 */

export type AvatarBody = 'homem' | 'mulher';
/** Desenhos virados para a direita: de frente (para baixo) e de costas (para cima). */
export type AvatarView = 'frente' | 'costas';
export type AvatarPose = 'parado' | 'passo1' | 'passo2';
export type GarmentSlot = 'top' | 'bottom' | 'shoes';

/** Uma peça de roupa vestida: o modelo e a cor. */
export interface Worn {
  id: string;
  color: string;
}

/** O visual do avatar. As cores são ids das rampas de `avatar.json`. */
export interface Look {
  body: AvatarBody;
  skin: string;
  hair: string;
  hairColor: string;
  top: Worn;
  bottom: Worn;
  shoes: Worn;
}

/** Imagem já em cores, 1 px da arte = 1 px. */
export interface AvatarImage {
  width: number;
  rows: number;
  rgba: Uint8ClampedArray<ArrayBuffer>;
}

interface Offset {
  x: number;
  y: number;
}

interface PoseArt {
  head: Offset;
  rows: string[];
}

/** O arquivo da arte do avatar. */
export interface AvatarData {
  width: number;
  height: number;
  /** Ponto embaixo dos pés (vai no meio do tile), em px da arte. */
  feet: Offset;
  outline: string;
  eye: string;
  poses: Record<AvatarBody, Record<AvatarView, Record<AvatarPose, PoseArt>>>;
  /** Onde a camada do cabelo começa, a partir do canto da cabeça. */
  hairAt: Offset;
  /** Por estilo e vista: a camada da frente (por cima) e a de trás (embaixo do corpo). */
  hair: Record<string, Record<AvatarView, { front?: string[]; behind?: string[] }>>;
  garments: Record<string, { slot: GarmentSlot; regions: string }>;
  ramps: { pele: Ramps; cabelo: Ramps; roupa: Ramps };
}

/** Cores em 3 tons: claro, médio e escuro. */
type Ramps = Record<string, [string, string, string]>;

export const BODIES: readonly AvatarBody[] = ['homem', 'mulher'];
export const VIEWS: readonly AvatarView[] = ['frente', 'costas'];
export const POSES: readonly AvatarPose[] = ['parado', 'passo1', 'passo2'];
/** Regiões do corpo nos desenhos (ver `tools/arte/avatar.py`). */
const REGIONS = 'FNTUAHPLSK';
/** Regiões que são sempre pele (o resto é pele só sem roupa por cima). */
const SKIN_REGIONS = 'FNH';

const files = import.meta.glob<unknown>('./avatar.json', { eager: true, import: 'default' });

/** Lê o arquivo da arte e confere o que o jogo usa. Lança erro em português. */
export function readAvatarData(raw: unknown): AvatarData {
  const data = raw as Partial<AvatarData> & { format?: string; version?: number };
  if (data?.format !== 'inquilinos-avatar' || data.version !== 1) {
    throw new Error('Não é um arquivo de avatar deste jogo.');
  }
  const { width, height, poses, hair, garments } = data as AvatarData;
  for (const body of BODIES) {
    for (const view of VIEWS) {
      for (const pose of POSES) {
        const art = poses?.[body]?.[view]?.[pose];
        const where = `${body}/${view}/${pose}`;
        if (!art || art.rows.length !== height) throw new Error(`Pose sem desenho: ${where}.`);
        for (const row of art.rows) {
          if (row.length !== width) throw new Error(`Linha com tamanho errado em ${where}.`);
          for (const char of row) {
            if (!'.OE'.includes(char) && !REGIONS.includes(char.toUpperCase())) {
              throw new Error(`Região desconhecida "${char}" em ${where}.`);
            }
          }
        }
      }
    }
  }
  for (const [style, views] of Object.entries(hair ?? {})) {
    for (const view of VIEWS) {
      if (!views[view]) throw new Error(`Cabelo ${style} sem a vista ${view}.`);
    }
  }
  for (const [id, garment] of Object.entries(garments ?? {})) {
    if ([...garment.regions].some((r) => !REGIONS.includes(r))) {
      throw new Error(`Roupa ${id} cobre uma região desconhecida.`);
    }
  }
  return data as AvatarData;
}

export const AVATAR_ART = readAvatarData(files['./avatar.json']);

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * O avatar com o visual, na vista e na pose, virado para a direita (o motor
 * espelha). Na ordem: o cabelo de trás, o corpo (cada região na cor da roupa
 * que cobre ela, ou da pele), o tom claro na beirada esquerda da camisa, o
 * cabelo da frente e, por fim, o contorno em volta.
 */
export function composeAvatar(
  look: Look,
  view: AvatarView,
  pose: AvatarPose,
  data: AvatarData = AVATAR_ART,
): AvatarImage {
  const { width, height, ramps } = data;
  const art = data.poses[look.body][view][pose];
  /** Cor de cada pixel (3 tons, ou o contorno e o olho) e o tom. */
  const ramp: (readonly string[] | null)[] = new Array(width * height).fill(null);
  const tone = new Uint8Array(width * height).fill(1);
  const skin = ramps.pele[look.skin] ?? Object.values(ramps.pele)[0]!;
  const cover = new Map<string, readonly string[]>();
  for (const worn of [look.top, look.bottom, look.shoes]) {
    const garment = data.garments[worn.id];
    const color = ramps.roupa[worn.color];
    if (!garment || !color) continue;
    for (const region of garment.regions)
      if (!SKIN_REGIONS.includes(region)) cover.set(region, color);
  }
  const outline = [data.outline];
  const eye = [data.eye];

  const hairColor = ramps.cabelo[look.hairColor] ?? Object.values(ramps.cabelo)[0]!;
  const paintHair = (layer: 'front' | 'behind') => {
    const rows = data.hair[look.hair]?.[view]?.[layer];
    if (!rows) return;
    const ox = art.head.x + data.hairAt.x;
    const oy = art.head.y + data.hairAt.y;
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const char = row[x]!;
        const X = ox + x;
        const Y = oy + y;
        if (char === '.' || X < 0 || Y < 0 || X >= width || Y >= height) continue;
        ramp[Y * width + X] = hairColor;
        tone[Y * width + X] = char === 'R' ? 1 : 2;
      }
    });
  };

  paintHair('behind');
  art.rows.forEach((row, y) => {
    for (let x = 0; x < width; x++) {
      const char = row[x]!;
      if (char === '.') continue;
      const i = y * width + x;
      if (char === 'O') ramp[i] = outline;
      else if (char === 'E') ramp[i] = eye;
      else {
        const region = char.toUpperCase();
        ramp[i] = cover.get(region) ?? skin;
        tone[i] = char === region ? 1 : 2;
      }
    }
  });
  // Luz pela esquerda: o tom claro na beirada esquerda da camisa.
  const shirt = cover.get('T');
  if (shirt) {
    for (let i = 0; i < ramp.length; i++) {
      if (ramp[i] === shirt && tone[i] === 1 && (i % width === 0 || ramp[i - 1] !== shirt)) {
        tone[i] = 0;
      }
    }
  }
  paintHair('front');

  const rgba = new Uint8ClampedArray(width * height * 4);
  const line = rgbOf(data.outline);
  // O contorno de dentro (O) não ganha contorno em volta.
  const solid = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    const colors = ramp[y * width + x];
    return colors !== null && colors !== outline;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const colors = ramp[i];
      let rgb: number[] | null = null;
      if (colors) rgb = rgbOf(colors.length === 1 ? colors[0]! : colors[tone[i]!]!);
      else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
        rgb = line;
      }
      if (rgb) rgba.set([rgb[0]!, rgb[1]!, rgb[2]!, 255], i * 4);
    }
  }
  return { width, rows: height, rgba };
}
