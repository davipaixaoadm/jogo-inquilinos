/**
 * Avatar em pixel art (ver docs/ARQUITETURA.md, "Avatar"). A arte vem de
 * `tools/arte/avatar.py` (`avatar.json`): cada pose é um desenho de regiões do
 * corpo, sem cor, e o visual (`Look`) diz a pele, o cabelo, a roupa que cobre
 * cada região e os acessórios. Aqui o desenho vira uma imagem RGBA.
 */

export type AvatarBody = 'homem' | 'mulher';
/** Desenhos virados para a direita: de frente (para baixo) e de costas (para cima). */
export type AvatarView = 'frente' | 'costas';
/** Parado, os 4 quadros do andar (contato e passagem) e sentado. */
export type AvatarPose = 'parado' | 'passo1' | 'meio1' | 'passo2' | 'meio2' | 'sentado';
/**
 * Uma parte do avatar, com o contorno dela: sentado de costas, as canelas (e os
 * sapatos) vão antes do assento e o corpo, depois. Deitado, só a cabeça
 * (`cabeca`, do pescoço para cima), dormindo: de olhos fechados, sem chapéu e
 * sem óculos.
 */
export type AvatarPart = 'corpo' | 'canelas' | 'cabeca';
/** Roupa (cima, baixo, pés) e acessórios. */
export type GarmentSlot =
  'top' | 'bottom' | 'shoes' | 'necklace' | 'watch' | 'earrings' | 'glasses' | 'hat';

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
  necklace: Worn;
  watch: Worn;
  earrings: Worn;
  glasses: Worn;
  hat: Worn;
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

/** Camadas de um cabelo numa vista: a da frente (por cima) e a de trás (embaixo do corpo). */
interface HairLayers {
  front?: string[];
  behind?: string[];
}

export interface HairStyle {
  name: string;
  views: Record<AvatarView, HairLayers>;
}

/**
 * Uma peça (roupa ou acessório): o nome, a parte do visual e as regiões que
 * cobre. O relógio cobre o ponto W do corpo (o pulso); o chapéu, os óculos e o
 * brinco são uma camada por cima do cabelo (`views`); o colar, uma camada por
 * corpo embaixo do cabelo (`bodies`).
 */
export interface Garment {
  name: string;
  slot: GarmentSlot;
  regions: string;
  /** Saia: fecha o vão entre as pernas e abre na barra. */
  skirt?: boolean;
  /** O cabelo só aparece desta linha da camada para baixo (o de cima fica dentro do chapéu). */
  hairFrom?: number;
  /**
   * A camada em cada vista, presa no mesmo canto do cabelo e pintada por cima
   * dele: C tom médio, c escuro, X claro e O contorno.
   */
  views?: Record<AvatarView, string[]>;
  /**
   * Camada por corpo e vista (o colar: o pescoço e o peito mudam de largura),
   * no mesmo canto, pintada antes do cabelo da frente (o cabelo longo cobre ela).
   */
  bodies?: Record<AvatarBody, Record<AvatarView, string[]>>;
}

/** Uma cor em 3 tons: claro, médio e escuro. */
export interface ColorRamp {
  name: string;
  tones: [string, string, string];
}

export type ColorKind = 'pele' | 'cabelo' | 'roupa';

/** O arquivo da arte do avatar. */
export interface AvatarData {
  width: number;
  height: number;
  /** Ponto embaixo dos pés (vai no meio do tile), em px da arte. */
  feet: Offset;
  /** Sentado: o ponto do quadril que fica no meio do assento, por vista. */
  hips: Record<AvatarView, Offset>;
  outline: string;
  eye: string;
  poses: Record<AvatarBody, Record<AvatarView, Record<AvatarPose, PoseArt>>>;
  /** Onde a camada do cabelo (e a dos acessórios) começa, a partir do canto da cabeça. */
  hairAt: Offset;
  hair: Record<string, HairStyle>;
  garments: Record<string, Garment>;
  /** Cores por tipo, na ordem da tela de visual. */
  ramps: Record<ColorKind, Record<string, ColorRamp>>;
}

export const BODIES: readonly AvatarBody[] = ['homem', 'mulher'];
export const VIEWS: readonly AvatarView[] = ['frente', 'costas'];
export const POSES: readonly AvatarPose[] = [
  'parado',
  'passo1',
  'meio1',
  'passo2',
  'meio2',
  'sentado',
];
/** As partes do visual, na ordem de pintar: a de depois ganha (o chapéu é a última camada). */
export const SLOTS: readonly GarmentSlot[] = [
  'top',
  'bottom',
  'shoes',
  'necklace',
  'watch',
  'earrings',
  'glasses',
  'hat',
];
/** Regiões do corpo nos desenhos (ver `tools/arte/avatar.py`), com os pontos dos acessórios. */
const REGIONS = 'FNTUAHPLSKW';
/** Regiões que são sempre pele (o resto é pele só sem roupa por cima). */
const SKIN_REGIONS = 'FNH';
/** Pontos dos acessórios (W, o pulso): sem o acessório, são a região de baixo. */
const SPOTS: Readonly<Record<string, string>> = { W: 'A' };
/** Os tons das camadas de acessório (claro, médio, escuro); O é o contorno. */
const LAYER_TONES = 'XCc';
/** As letras das canelas e dos sapatos nos desenhos: a parte `canelas`. */
const SHIN_LETTERS = 'sSkK';
/** O que sai para dormir (a parte `cabeca`). */
const ASLEEP_WITHOUT: readonly GarmentSlot[] = ['hat', 'glasses'];

const files = import.meta.glob<unknown>('./avatar.json', { eager: true, import: 'default' });

/** Lê o arquivo da arte e confere o que o jogo usa. Lança erro em português. */
export function readAvatarData(raw: unknown): AvatarData {
  const data = raw as Partial<AvatarData> & { format?: string; version?: number };
  if (data?.format !== 'inquilinos-avatar' || data.version !== 1) {
    throw new Error('Não é um arquivo de avatar deste jogo.');
  }
  const { width, height, poses, hips, hair, garments, ramps } = data as AvatarData;
  for (const view of VIEWS) {
    const point = hips?.[view];
    if (!point || !(point.y > 0 && point.y < height))
      throw new Error('Pose sentada sem o quadril.');
  }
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
  for (const [style, art] of Object.entries(hair ?? {})) {
    for (const view of VIEWS) {
      if (!art.views?.[view]) throw new Error(`Cabelo ${style} sem a vista ${view}.`);
    }
  }
  for (const [id, garment] of Object.entries(garments ?? {})) {
    if (!SLOTS.includes(garment.slot)) throw new Error(`Peça ${id} sem lugar no corpo.`);
    if ([...garment.regions].some((r) => !REGIONS.includes(r))) {
      throw new Error(`Peça ${id} cobre uma região desconhecida.`);
    }
    const layers = [
      ...(garment.views ? [garment.views] : []),
      ...(garment.bodies ? BODIES.map((body) => garment.bodies![body]) : []),
    ];
    for (const views of layers) {
      for (const view of VIEWS) {
        const rows = views?.[view];
        if (!Array.isArray(rows)) throw new Error(`Peça ${id} sem a vista ${view}.`);
        if (rows.some((row) => [...row].some((char) => !`.O${LAYER_TONES}`.includes(char)))) {
          throw new Error(`Peça ${id} com um tom desconhecido.`);
        }
      }
    }
  }
  for (const kind of ['pele', 'cabelo', 'roupa'] as const) {
    const colors = Object.values(ramps?.[kind] ?? {});
    if (colors.length === 0) throw new Error(`Sem cores de ${kind}.`);
    if (colors.some((color) => color.tones?.length !== 3)) {
      throw new Error(`Cor de ${kind} sem os 3 tons.`);
    }
  }
  return data as AvatarData;
}

export const AVATAR_ART = readAvatarData(files['./avatar.json']);

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Os 3 tons da cor, ou da primeira do tipo se o id não existe. */
const tonesOf = (data: AvatarData, kind: ColorKind, id: string): readonly string[] =>
  (data.ramps[kind][id] ?? Object.values(data.ramps[kind])[0]!).tones;

/**
 * O avatar com o visual, na vista e na pose, virado para a direita (o motor
 * espelha). Na ordem: o cabelo de trás, o corpo (cada região na cor da peça
 * que cobre ela, ou da pele), a saia, o tom claro na beirada esquerda da parte
 * de cima, o colar, o cabelo da frente, as camadas da cabeça (o chapéu por
 * último) e, por fim, o contorno em volta. Com `part`, só aquela parte (pela
 * letra do desenho em cada pixel), com o contorno dela.
 */
export function composeAvatar(
  look: Look,
  view: AvatarView,
  pose: AvatarPose,
  part?: AvatarPart,
  data: AvatarData = AVATAR_ART,
): AvatarImage {
  return outlined(paintAvatar(look, view, pose, part, data), rgbOf(data.outline));
}

/** O avatar pintado, ainda sem o contorno de fora: a cor de cada pixel (null: vazio). */
interface Painted {
  width: number;
  rows: number;
  rgb: (readonly number[] | null)[];
  /** O pixel é contorno de dentro (O): não ganha contorno em volta. */
  inner: boolean[];
}

/** Tudo de `composeAvatar` menos o contorno de fora. */
function paintAvatar(
  look: Look,
  view: AvatarView,
  pose: AvatarPose,
  part: AvatarPart | undefined,
  data: AvatarData,
): Painted {
  const { width, height } = data;
  const art = data.poses[look.body][view][pose];
  const size = width * height;
  const asleep = part === 'cabeca';
  /** A peça vestida na parte do visual, ou nenhuma. */
  const garmentOf = (slot: GarmentSlot): Garment | undefined =>
    asleep && ASLEEP_WITHOUT.includes(slot) ? undefined : data.garments[look[slot].id];
  /** Os tons de cada pixel (ou só o contorno, ou o olho), o tom e a peça que pintou. */
  const ramp: (readonly string[] | null)[] = new Array(size).fill(null);
  const tone = new Uint8Array(size).fill(1);
  const owner: (GarmentSlot | null)[] = new Array(size).fill(null);
  const skin = tonesOf(data, 'pele', look.skin);
  const cover = new Map<string, GarmentSlot>();
  const colors = new Map<GarmentSlot, readonly string[]>();
  for (const slot of SLOTS) {
    const garment = garmentOf(slot);
    if (!garment) continue;
    colors.set(slot, tonesOf(data, 'roupa', look[slot].color));
    for (const region of garment.regions)
      if (!SKIN_REGIONS.includes(region)) cover.set(region, slot);
  }
  const outline = [data.outline];
  const eye = [data.eye];
  const paint = (i: number, colors: readonly string[], t: number, slot: GarmentSlot | null) => {
    ramp[i] = colors;
    tone[i] = t;
    owner[i] = slot;
  };

  // O cabelo e o chapéu são camadas presas no mesmo canto da cabeça.
  const ox = art.head.x + data.hairAt.x;
  const oy = art.head.y + data.hairAt.y;
  /** Pinta os pixels de uma camada, da linha `from` para baixo. */
  const paintLayer = (
    rows: readonly string[],
    from: number,
    at: (i: number, char: string) => void,
  ) =>
    rows.forEach((row, y) => {
      if (y < from) return;
      for (let x = 0; x < row.length; x++) {
        const X = ox + x;
        const Y = oy + y;
        if (row[x] !== '.' && X >= 0 && Y >= 0 && X < width && Y < height)
          at(Y * width + X, row[x]!);
      }
    });
  /** As camadas dos acessórios vestidos, na ordem de pintar: as do corpo e as da cabeça. */
  const layersOf = (rowsOf: (garment: Garment) => string[] | undefined) =>
    SLOTS.flatMap((slot) => {
      const garment = garmentOf(slot);
      const rows = (garment && rowsOf(garment)) ?? [];
      return rows.length > 0 ? [{ garment: garment!, rows, color: colors.get(slot)! }] : [];
    });
  const bodyLayers = layersOf((garment) => garment.bodies?.[look.body][view]);
  const layers = layersOf((garment) => garment.views?.[view]);
  const paintLayers = (list: typeof layers) => {
    for (const { rows, color } of list) {
      paintLayer(rows, 0, (i, char) =>
        char === 'O'
          ? paint(i, outline, 1, null)
          : paint(i, color, LAYER_TONES.indexOf(char), null),
      );
    }
  };
  // Com chapéu, o cabelo de cima fica dentro dele (o coque e o black não furam).
  const hairFrom = Math.max(0, ...layers.map(({ garment }) => garment.hairFrom ?? 0));
  const hairColor = tonesOf(data, 'cabelo', look.hairColor);
  const paintHair = (layer: 'front' | 'behind') => {
    const rows = data.hair[look.hair]?.views[view]?.[layer];
    if (rows) {
      paintLayer(rows, hairFrom, (i, char) => paint(i, hairColor, char === 'R' ? 1 : 2, null));
    }
  };

  paintHair('behind');
  art.rows.forEach((row, y) => {
    for (let x = 0; x < width; x++) {
      const char = row[x]!;
      if (char === '.') continue;
      const i = y * width + x;
      if (char === 'O') paint(i, outline, 1, null);
      else if (char === 'E' && asleep) {
        // Olho fechado: um traço de 2 px no tom escuro da pele.
        paint(i, skin, 2, null);
        if (x > 0 && row[x - 1] !== 'O') paint(i - 1, skin, 2, null);
      } else if (char === 'E') paint(i, eye, 1, null);
      else {
        const region = char.toUpperCase();
        const slot = cover.get(region) ?? cover.get(SPOTS[region] ?? '') ?? null;
        paint(i, slot ? colors.get(slot)! : skin, char === region ? 1 : 2, slot);
      }
    }
  });
  for (const slot of SLOTS) {
    if (garmentOf(slot)?.skirt) paintSkirt(slot);
  }
  // Luz pela esquerda: o tom claro na beirada esquerda da parte de cima.
  for (let i = 0; i < size; i++) {
    if (owner[i] === 'top' && tone[i] === 1 && (i % width === 0 || owner[i - 1] !== 'top')) {
      tone[i] = 0;
    }
  }
  paintLayers(bodyLayers);
  paintHair('front');
  paintLayers(layers);
  if (asleep) {
    ramp.fill(null, neckRow(art) * width);
  } else if (part) {
    for (let i = 0; i < size; i++) {
      const shin = SHIN_LETTERS.includes(art.rows[Math.floor(i / width)]![i % width]!);
      if (shin !== (part === 'canelas')) ramp[i] = null;
    }
  }

  /** Saia: fecha o vão entre as pernas, abre 1 px nas duas últimas linhas, barra escura. */
  function paintSkirt(slot: GarmentSlot) {
    const color = colors.get(slot)!;
    const spans: { y: number; from: number; to: number }[] = [];
    for (let y = 0; y < height; y++) {
      let from = -1;
      let to = -1;
      for (let x = 0; x < width; x++) {
        if (owner[y * width + x] !== slot) continue;
        if (from < 0) from = x;
        to = x;
      }
      if (from < 0) continue;
      spans.push({ y, from, to });
      for (let x = from; x <= to; x++) {
        const i = y * width + x;
        if (ramp[i] === null || ramp[i] === outline) paint(i, color, 1, slot);
      }
    }
    const hem = spans.slice(-2);
    hem.forEach(({ y, from, to }, k) => {
      for (const [x, t] of [
        [from - 1, 1],
        [to + 1, 2],
      ] as const) {
        if (x >= 0 && x < width && ramp[y * width + x] === null)
          paint(y * width + x, color, t, slot);
      }
      if (k === hem.length - 1) {
        for (let x = 0; x < width; x++) if (owner[y * width + x] === slot) tone[y * width + x] = 2;
      }
    });
  }

  return {
    width,
    rows: height,
    rgb: ramp.map((colors, i) =>
      colors ? rgbOf(colors.length === 1 ? colors[0]! : colors[tone[i]!]!) : null,
    ),
    inner: ramp.map((colors) => colors === outline),
  };
}

/** A imagem com o contorno de fora: o vazio encostado (lado com lado) num pixel pintado. */
function outlined({ width, rows, rgb, inner }: Painted, line: readonly number[]): AvatarImage {
  const rgba = new Uint8ClampedArray(width * rows * 4);
  // O contorno de dentro (O) não ganha contorno em volta.
  const solid = (x: number, y: number) =>
    x >= 0 &&
    y >= 0 &&
    x < width &&
    y < rows &&
    rgb[y * width + x] !== null &&
    !inner[y * width + x];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      let color = rgb[i];
      if (!color && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) {
        color = line;
      }
      if (color) rgba.set([color[0]!, color[1]!, color[2]!, 255], i * 4);
    }
  }
  return { width, rows, rgba };
}

/** A primeira linha do pescoço no desenho: a cabeça é o que fica acima dela. */
function neckRow(art: PoseArt): number {
  const row = art.rows.findIndex((r) => r.includes('n') || r.includes('N'));
  if (row < 0) throw new Error('Desenho sem o pescoço.');
  return row;
}

/** Ponto em px da imagem. */
export type AvatarPoint = Offset;

/**
 * A cabeça deitada no travesseiro, no mesmo ângulo do corpo na cama: a parte
 * `cabeca` do desenho de frente girada até o eixo dela (do queixo ao topo)
 * seguir a diagonal da cama na tela (2 px para o lado e 1 px para cima). De
 * frente, o topo da cabeça vai para cima e para a direita, onde fica a
 * cabeceira (63,4° no sentido horário); de costas, para baixo e para a
 * esquerda (o mesmo giro mais 180°). Gira sem o contorno de fora, pixel a
 * pixel (o mais perto), e o contorno vem depois, fechado. O `center` é o meio
 * da cabeça na imagem: vai no ponto da cabeça da cama.
 */
export function composeLyingHead(
  look: Look,
  back: boolean,
  data: AvatarData = AVATAR_ART,
): { image: AvatarImage; center: AvatarPoint } {
  const upright = paintAvatar(look, 'frente', 'parado', 'cabeca', data);
  const art = data.poses[look.body].frente.parado;
  // O meio da cabeça em pé: a cabeça tem 9 linhas a partir do canto dela.
  const cx = upright.width / 2;
  const cy = art.head.y + 4.5;
  // Giro no sentido horário (y para baixo): o "para cima" vira (2, −1)/√5.
  const sign = back ? -1 : 1;
  const cos = sign / Math.sqrt(5);
  const sin = (2 * sign) / Math.sqrt(5);
  // Imagem quadrada em volta do meio, com folga para o contorno (a cabeça vai até o pescoço).
  const reach = Math.ceil(
    Math.hypot(Math.max(cx, upright.width - cx), Math.max(cy, neckRow(art) - cy)),
  );
  const side = 2 * reach + 3;
  const mid = reach + 1.5;
  const rgb: (readonly number[] | null)[] = new Array(side * side).fill(null);
  const inner: boolean[] = new Array(side * side).fill(false);
  for (let Y = 0; Y < side; Y++) {
    for (let X = 0; X < side; X++) {
      // O pixel de origem: o centro do pixel girado de volta.
      const dx = X + 0.5 - mid;
      const dy = Y + 0.5 - mid;
      const x = Math.floor(cx + dx * cos + dy * sin);
      const y = Math.floor(cy - dx * sin + dy * cos);
      if (x < 0 || y < 0 || x >= upright.width || y >= upright.rows) continue;
      rgb[Y * side + X] = upright.rgb[y * upright.width + x]!;
      inner[Y * side + X] = upright.inner[y * upright.width + x]!;
    }
  }
  const image = outlined({ width: side, rows: side, rgb, inner }, rgbOf(data.outline));
  return cropped(image, { x: mid, y: mid });
}

/** Corta a imagem até o que está pintado, levando junto o ponto. */
function cropped(
  image: AvatarImage,
  point: AvatarPoint,
): { image: AvatarImage; center: AvatarPoint } {
  const { width, rows, rgba } = image;
  let [minX, minY, maxX, maxY] = [width, rows, -1, -1];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] === 0) continue;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxX < 0) return { image, center: point };
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const from = ((minY + y) * width + minX) * 4;
    out.set(rgba.subarray(from, from + w * 4), y * w * 4);
  }
  return {
    image: { width: w, rows: h, rgba: out },
    center: { x: point.x - minX, y: point.y - minY },
  };
}
