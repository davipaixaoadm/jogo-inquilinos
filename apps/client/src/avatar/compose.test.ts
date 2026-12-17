import { describe, expect, it } from 'vitest';
import {
  AVATAR_ART,
  BODIES,
  composeAvatar,
  composeLyingHead,
  POSES,
  readAvatarData,
  SLOTS,
  VIEWS,
  type AvatarImage,
  type AvatarView,
  type Look,
} from './compose';
import { DEFAULT_LOOK, garmentsFor, isBare, sanitizeLook } from './look';
import { facingFor, WALK_FRAME_MS, walkPose } from './motion';

const hex = (image: AvatarImage, x: number, y: number) => {
  const i = (y * image.width + x) * 4;
  if (image.rgba[i + 3] === 0) return null;
  return '#' + [0, 1, 2].map((k) => image.rgba[i + k]!.toString(16).padStart(2, '0')).join('');
};
const { ramps } = AVATAR_ART;
const tones = (kind: 'pele' | 'cabelo' | 'roupa', id: string) => ramps[kind][id]!.tones;
/** O primeiro pixel da pose com a letra (a região). */
const find = (look: Look, char: string, view: 'frente' | 'costas' = 'frente') => {
  const rows = AVATAR_ART.poses[look.body][view].parado.rows;
  const y = rows.findIndex((row) => row.includes(char));
  return { x: rows[y]!.indexOf(char), y };
};

/** Onde fica na imagem o primeiro pixel da letra numa camada (presa no canto do cabelo). */
const layerAt = (rows: string[], char: string, view: AvatarView = 'frente') => {
  const { head } = AVATAR_ART.poses.homem[view].parado;
  const y = rows.findIndex((row) => row.includes(char));
  return {
    x: head.x + AVATAR_ART.hairAt.x + rows[y]!.indexOf(char),
    y: head.y + AVATAR_ART.hairAt.y + y,
  };
};

describe('arte do avatar', () => {
  it('tem todas as poses, dos dois corpos, nas duas vistas', () => {
    for (const body of BODIES) {
      for (const view of VIEWS) {
        for (const pose of POSES) {
          const image = composeAvatar({ ...DEFAULT_LOOK, body }, view, pose);
          expect(image.width).toBe(AVATAR_ART.width);
          expect(image.rows).toBe(AVATAR_ART.height);
        }
      }
    }
  });

  it('recusa arquivo estragado', () => {
    expect(() => readAvatarData({ format: 'outro' })).toThrow('Não é um arquivo de avatar');
    const rows = [...AVATAR_ART.poses.homem.frente.parado.rows];
    rows[5] = 'Z' + rows[5]!.slice(1);
    const broken = structuredClone(AVATAR_ART) as typeof AVATAR_ART & { format: string };
    broken.poses.homem.frente.parado.rows = rows;
    expect(() => readAvatarData({ ...broken, format: 'inquilinos-avatar', version: 1 })).toThrow(
      'Região desconhecida',
    );
    const hat = structuredClone(AVATAR_ART) as typeof AVATAR_ART & { format: string };
    hat.garments.bone!.views!.costas = ['..Z..'];
    expect(() => readAvatarData({ ...hat, format: 'inquilinos-avatar', version: 1 })).toThrow(
      'Peça bone com um tom desconhecido',
    );
  });
});

describe('visual do avatar', () => {
  const look: Look = {
    ...DEFAULT_LOOK,
    hair: 'careca',
    top: { id: 'camiseta', color: 'vermelho' },
    bottom: { id: 'calca', color: 'azul' },
    shoes: { id: 'tenis', color: 'branco' },
  };
  const image = composeAvatar(look, 'frente', 'parado');

  it('pinta cada região com a roupa que cobre ela, e o resto com a pele', () => {
    const torso = find(look, 'T');
    expect(tones('roupa', 'vermelho')).toContain(hex(image, torso.x, torso.y));
    const thigh = find(look, 'L');
    expect(tones('roupa', 'azul')).toContain(hex(image, thigh.x, thigh.y));
    const foot = find(look, 'K');
    expect(tones('roupa', 'branco')).toContain(hex(image, foot.x, foot.y));
    // Camiseta: o antebraço e a mão ficam de fora.
    const forearm = find(look, 'A');
    expect(hex(image, forearm.x, forearm.y)).toBe(tones('pele', 'tom3')[1]);
    const face = find(look, 'F');
    expect(hex(image, face.x + 2, face.y + 2)).toBe(tones('pele', 'tom3')[1]);
  });

  it('o olho e o contorno ficam escuros, e o contorno fecha o desenho', () => {
    const eye = find(look, 'E');
    expect(hex(image, eye.x, eye.y)).toBe(AVATAR_ART.eye);
    const face = find(look, 'F');
    expect(hex(image, face.x, face.y - 1)).toBe(AVATAR_ART.outline);
    expect(hex(image, 0, 0)).toBeNull();
  });

  it('a beirada esquerda da camisa fica mais clara', () => {
    const rows = AVATAR_ART.poses.homem.frente.parado.rows;
    const y = rows.findIndex((row) => row.includes('T'));
    expect(hex(image, rows[y]!.indexOf('U'), y)).toBe(tones('roupa', 'vermelho')[0]);
  });

  it('a luz fica só na parte de cima, mesmo com a calça da mesma cor', () => {
    const same = composeAvatar(
      { ...look, bottom: { id: 'calca', color: 'vermelho' } },
      'frente',
      'parado',
    );
    const thigh = find(look, 'L');
    expect(hex(same, thigh.x, thigh.y)).toBe(tones('roupa', 'vermelho')[1]);
  });

  it('a manga longa cobre o antebraço; a regata deixa o braço de fora', () => {
    const forearm = find(look, 'A');
    const long = composeAvatar(
      { ...look, top: { id: 'manga-longa', color: 'verde' } },
      'frente',
      'parado',
    );
    expect(tones('roupa', 'verde')).toContain(hex(long, forearm.x, forearm.y));
    const arm = find(look, 'U');
    const tank = composeAvatar(
      { ...look, top: { id: 'regata', color: 'verde' } },
      'frente',
      'parado',
    );
    expect(tones('pele', 'tom3')).toContain(hex(tank, arm.x, arm.y));
  });

  it('descalço deixa o pé com a pele; a bota cobre a canela', () => {
    const foot = find(look, 'K');
    const bare = composeAvatar(
      { ...look, shoes: { id: 'descalco', color: 'preto' } },
      'frente',
      'parado',
    );
    expect(tones('pele', 'tom3')).toContain(hex(bare, foot.x, foot.y));
    const shin = find(look, 'S');
    const boot = composeAvatar(
      { ...look, shoes: { id: 'bota', color: 'preto' } },
      'frente',
      'parado',
    );
    expect(tones('roupa', 'preto')).toContain(hex(boot, shin.x, shin.y));
  });

  it('a saia fecha o vão entre as pernas e abre na barra', () => {
    const rows = AVATAR_ART.poses.mulher.frente.passo1.rows;
    const skirt = composeAvatar(
      { ...look, body: 'mulher', bottom: { id: 'saia', color: 'amarelo' } },
      'frente',
      'passo1',
    );
    const yellow = tones('roupa', 'amarelo');
    const last = rows.map((row) => /[Ll]/.test(row)).lastIndexOf(true);
    const from = rows[last]!.search(/[Ll]/);
    const to = Math.max(rows[last]!.lastIndexOf('L'), rows[last]!.lastIndexOf('l'));
    // Entre as pernas e 1 px para fora de cada lado, tudo saia.
    for (let x = from - 1; x <= to + 1; x++) expect(yellow).toContain(hex(skirt, x, last));
    // Embaixo da saia, a canela com a pele.
    const shin = rows[last + 1]!.search(/[Ss]/);
    expect(tones('pele', 'tom3')).toContain(hex(skirt, shin, last + 1));
  });

  it('o cabelo vai por cima da cabeça', () => {
    const face = find(look, 'F');
    const hair = composeAvatar({ ...look, hair: 'curto', hairColor: 'preto' }, 'frente', 'parado');
    expect(tones('cabelo', 'preto')).toContain(hex(hair, face.x, face.y));
    const back = find(look, 'F', 'costas');
    const behind = composeAvatar({ ...look, hair: 'curto' }, 'costas', 'parado');
    expect(tones('cabelo', 'castanho')).toContain(hex(behind, back.x + 1, back.y + 2));
  });

  it('o chapéu vai por cima do cabelo, e o cabelo de cima fica dentro dele', () => {
    const top = find(look, 'F');
    const hair: Look = { ...look, hair: 'coque', hairColor: 'preto' };
    const cap = composeAvatar({ ...hair, hat: { id: 'bone', color: 'azul' } }, 'frente', 'parado');
    expect(tones('roupa', 'azul')).toContain(hex(cap, top.x, top.y));
    // O coque sobe 3 px acima da cabeça: sem chapéu aparece, com o boné some.
    const bun = { x: top.x + 1, y: top.y - 3 };
    const bare = composeAvatar(hair, 'frente', 'parado');
    expect(tones('cabelo', 'preto')).toContain(hex(bare, bun.x, bun.y));
    expect(tones('cabelo', 'preto')).not.toContain(hex(cap, bun.x, bun.y));
    // O cabelo de baixo continua saindo por baixo do chapéu (atrás da cabeça).
    const nape = find(look, 'f');
    expect(tones('cabelo', 'preto')).toContain(hex(cap, nape.x - 1, nape.y - 1));
  });

  it('o relógio fica no pulso do braço de perto e anda com ele; sem ele, é o antebraço', () => {
    for (const view of VIEWS) {
      for (const pose of POSES) {
        const rows = AVATAR_ART.poses[look.body][view][pose].rows;
        const y = rows.findIndex((row) => row.includes('W'));
        const x = rows[y]!.indexOf('W');
        // O pulso fica logo acima da mão de perto.
        expect(rows[y + 1]![x]).toMatch(/[Hh]/);
        const watch = composeAvatar(
          { ...look, watch: { id: 'relogio', color: 'verde' } },
          view,
          pose,
        );
        expect(tones('roupa', 'verde')).toContain(hex(watch, x, y));
        expect(tones('pele', look.skin)).toContain(hex(composeAvatar(look, view, pose), x, y));
        const sleeve = { ...look, top: { id: 'manga-longa', color: 'roxo' } };
        expect(tones('roupa', 'roxo')).toContain(hex(composeAvatar(sleeve, view, pose), x, y));
      }
    }
  });

  it('o colar fica no peito, saindo do pescoço; sem ele, é a camisa', () => {
    const art = AVATAR_ART.garments['colar-pingente']!.bodies!.homem;
    const pendant = layerAt(art.frente, 'X');
    const necklace = { ...look, necklace: { id: 'colar-pingente', color: 'amarelo' } };
    expect(hex(composeAvatar(necklace, 'frente', 'parado'), pendant.x, pendant.y)).toBe(
      tones('roupa', 'amarelo')[0],
    );
    expect(tones('roupa', 'vermelho')).toContain(
      hex(composeAvatar(look, 'frente', 'parado'), pendant.x, pendant.y),
    );
    // A corrente começa no pescoço.
    const chain = layerAt(art.frente, 'C');
    expect(AVATAR_ART.poses.homem.frente.parado.rows[chain.y]![chain.x]).toMatch(/[Nn]/);
  });

  it('de costas, o cabelo longo cobre o colar', () => {
    const nape = layerAt(AVATAR_ART.garments.corrente!.bodies!.homem.costas, 'C', 'costas');
    const necklace = { ...look, necklace: { id: 'corrente', color: 'amarelo' } };
    const bald = composeAvatar(necklace, 'costas', 'parado');
    expect(tones('roupa', 'amarelo')).toContain(hex(bald, nape.x, nape.y));
    const long = composeAvatar({ ...necklace, hair: 'longo' }, 'costas', 'parado');
    expect(tones('cabelo', necklace.hairColor)).toContain(hex(long, nape.x, nape.y));
  });

  it('óculos e brinco são camadas na cabeça, na cor escolhida', () => {
    const glasses = layerAt(AVATAR_ART.garments.oculos!.views!.frente, 'C');
    const withGlasses = composeAvatar(
      { ...look, glasses: { id: 'oculos', color: 'azul' } },
      'frente',
      'parado',
    );
    expect(hex(withGlasses, glasses.x, glasses.y)).toBe(tones('roupa', 'azul')[1]);
    const stud = layerAt(AVATAR_ART.garments.brinco!.views!.frente, 'X');
    const withStud = composeAvatar(
      { ...look, earrings: { id: 'brinco', color: 'amarelo' } },
      'frente',
      'parado',
    );
    expect(hex(withStud, stud.x, stud.y)).toBe(tones('roupa', 'amarelo')[0]);
    expect(tones('pele', look.skin)).toContain(
      hex(composeAvatar(look, 'frente', 'parado'), stud.x, stud.y),
    );
  });
});

describe('sentado de costas', () => {
  const saia: Look = { ...DEFAULT_LOOK, body: 'mulher', bottom: { id: 'saia', color: 'preto' } };

  it('separa corpo e canelas pela letra do desenho', () => {
    for (const look of [DEFAULT_LOOK, saia]) {
      const rows = AVATAR_ART.poses[look.body].costas.sentado.rows;
      const image = composeAvatar(look, 'costas', 'sentado');
      const body = composeAvatar(look, 'costas', 'sentado', 'corpo');
      const legs = composeAvatar(look, 'costas', 'sentado', 'canelas');
      for (let y = 0; y < image.rows; y++) {
        for (let x = 0; x < image.width; x++) {
          const char = rows[y]![x]!;
          if (char === '.') continue;
          const shin = 'sSkK'.includes(char);
          expect(hex(shin ? legs : body, x, y)).toBe(hex(image, x, y));
          // A outra parte tem, no máximo, o contorno ali.
          expect([null, AVATAR_ART.outline]).toContain(hex(shin ? body : legs, x, y));
        }
      }
    }
  });

  it('cada parte fecha com o contorno dela', () => {
    for (const look of [DEFAULT_LOOK, saia]) {
      for (const part of ['corpo', 'canelas'] as const) {
        const image = composeAvatar(look, 'costas', 'sentado', part);
        let solid = 0;
        for (let y = 0; y < image.rows; y++) {
          for (let x = 0; x < image.width; x++) {
            const color = hex(image, x, y);
            if (color === null || color === AVATAR_ART.outline) continue;
            solid++;
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ] as const) {
              const X = x + dx;
              const Y = y + dy;
              if (X >= 0 && Y >= 0 && X < image.width && Y < image.rows)
                expect(hex(image, X, Y), `${part} ${x},${y}`).not.toBeNull();
            }
          }
        }
        expect(solid).toBeGreaterThan(10);
      }
    }
  });

  it('o quadril tampa o assento em 2 linhas, da largura da cintura', () => {
    const body = composeAvatar(DEFAULT_LOOK, 'costas', 'sentado', 'corpo');
    const { y: hip } = AVATAR_ART.hips.costas;
    const solid = (y: number) => {
      const xs: number[] = [];
      for (let x = 0; x < body.width; x++) {
        const color = hex(body, x, y);
        if (color !== null && color !== AVATAR_ART.outline) xs.push(x);
      }
      return xs;
    };
    const waist = solid(hip - 1);
    for (const y of [hip, hip + 1]) {
      const xs = solid(y);
      expect(xs.length, `linha ${y}`).toBeGreaterThanOrEqual(4);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(Math.min(...waist));
      expect(Math.max(...xs)).toBeLessThanOrEqual(Math.max(...waist));
    }
    expect(solid(hip + 2)).toEqual([]);
  });
});

describe('deitado', () => {
  const dressed: Look = {
    ...DEFAULT_LOOK,
    hat: { id: 'bone', color: 'azul' },
    glasses: { id: 'oculos-escuros', color: 'preto' },
  };
  const neck = AVATAR_ART.poses.homem.frente.parado.rows.findIndex((row) => /[nN]/.test(row));

  it('a cabeça é só do pescoço para cima, de olhos fechados', () => {
    const head = composeAvatar(DEFAULT_LOOK, 'frente', 'parado', 'cabeca');
    const whole = composeAvatar(DEFAULT_LOOK, 'frente', 'parado');
    const eye = find(DEFAULT_LOOK, 'E');
    for (let y = 0; y < head.rows; y++) {
      for (let x = 0; x < head.width; x++) {
        // Abaixo do pescoço, nada; na linha dele, só o contorno do queixo.
        if (y > neck) expect(hex(head, x, y), `${x},${y}`).toBeNull();
        else if (y === neck) expect([null, AVATAR_ART.outline]).toContain(hex(head, x, y));
        else if (y !== eye.y) expect(hex(head, x, y), `${x},${y}`).toBe(hex(whole, x, y));
      }
    }
    // Os olhos viram um traço no tom escuro da pele.
    const skin = tones('pele', DEFAULT_LOOK.skin);
    expect(hex(head, eye.x, eye.y)).toBe(skin[2]);
    expect(hex(head, eye.x - 1, eye.y)).toBe(skin[2]);
    expect(hex(whole, eye.x, eye.y)).toBe(AVATAR_ART.eye);
  });

  it('dorme sem chapéu e sem óculos', () => {
    const plain = composeAvatar(DEFAULT_LOOK, 'frente', 'parado', 'cabeca');
    const head = composeAvatar(dressed, 'frente', 'parado', 'cabeca');
    expect(head.rgba).toEqual(plain.rgba);
    expect(composeAvatar(dressed, 'frente', 'parado').rgba).not.toEqual(
      composeAvatar(DEFAULT_LOOK, 'frente', 'parado').rgba,
    );
  });

  it('a cabeça deita no ângulo da cama: o topo para a cabeceira, na diagonal de 2 por 1', () => {
    const hair = tones('cabelo', DEFAULT_LOOK.hairColor);
    const skin = tones('pele', DEFAULT_LOOK.skin);
    /** Do meio do rosto (pele) ao meio do cabelo. */
    const towardHair = (image: AvatarImage) => {
      const middle = (colors: readonly string[]) => {
        const at: [number, number][] = [];
        for (let y = 0; y < image.rows; y++)
          for (let x = 0; x < image.width; x++)
            if (colors.includes(hex(image, x, y)!)) at.push([x, y]);
        return at.reduce(([a, b], [x, y]) => [a + x / at.length, b + y / at.length], [0, 0]);
      };
      const [hx, hy] = middle(hair);
      const [sx, sy] = middle(skin);
      return [hx - sx, hy - sy] as const;
    };
    const [ux, uy] = towardHair(composeAvatar(DEFAULT_LOOK, 'frente', 'parado', 'cabeca'));
    for (const back of [false, true]) {
      const { image, center } = composeLyingHead(DEFAULT_LOOK, back);
      // O meio da cabeça fica dentro da imagem.
      expect(center.x).toBeGreaterThan(2);
      expect(center.x).toBeLessThan(image.width - 2);
      expect(center.y).toBeGreaterThan(2);
      expect(center.y).toBeLessThan(image.rows - 2);
      // Girada de modo que o "para cima" da cabeça em pé vira (2, −1) de
      // frente e (−2, 1) de costas: o cabelo vai junto.
      const sign = back ? -1 : 1;
      const [cos, sin] = [sign / Math.sqrt(5), (2 * sign) / Math.sqrt(5)];
      const expected = Math.atan2(ux * sin + uy * cos, ux * cos - uy * sin);
      const [dx, dy] = towardHair(image);
      const off = Math.abs(
        Math.atan2(
          Math.sin(Math.atan2(dy, dx) - expected),
          Math.cos(Math.atan2(dy, dx) - expected),
        ),
      );
      expect(off).toBeLessThan((12 * Math.PI) / 180);
      expect(Math.sign(dx)).toBe(sign);
    }
  });

  it('de costas é a mesma cabeça girada 180°, e o contorno fecha em volta', () => {
    const front = composeLyingHead(DEFAULT_LOOK, false);
    const back = composeLyingHead(DEFAULT_LOOK, true);
    const { width, rows } = front.image;
    expect([back.image.width, back.image.rows]).toEqual([width, rows]);
    expect(back.center).toEqual({ x: width - front.center.x, y: rows - front.center.y });
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < width; x++) {
        expect(hex(back.image, x, y)).toBe(hex(front.image, width - 1 - x, rows - 1 - y));
        const color = hex(front.image, x, y);
        if (color === null || color === AVATAR_ART.outline) continue;
        for (const [X, Y] of [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ] as const) {
          expect(X >= 0 && Y >= 0 && X < width && Y < rows, `${x},${y}`).toBe(true);
          expect(hex(front.image, X, Y), `${x},${y}`).not.toBeNull();
        }
      }
    }
  });
});

describe('visual salvo', () => {
  it('fica igual quando tudo existe na arte', () => {
    const look: Look = {
      body: 'mulher',
      skin: 'tom5',
      hair: 'black',
      hairColor: 'rosa',
      top: { id: 'regata', color: 'roxo' },
      bottom: { id: 'saia', color: 'preto' },
      shoes: { id: 'bota', color: 'marrom' },
      necklace: { id: 'colar-pingente', color: 'amarelo' },
      watch: { id: 'relogio', color: 'preto' },
      earrings: { id: 'argola', color: 'branco' },
      glasses: { id: 'oculos-escuros', color: 'vermelho' },
      hat: { id: 'gorro', color: 'verde' },
    };
    expect(sanitizeLook(look)).toEqual(look);
  });

  it('visual salvo antes dos acessórios fica sem eles', () => {
    const { body, skin, hairColor, top, bottom, shoes } = DEFAULT_LOOK;
    const old = { body, skin, hair: 'longo', hairColor, top, bottom, shoes };
    expect(sanitizeLook(old)).toEqual({ ...DEFAULT_LOOK, hair: 'longo' });
    // O primeiro chapéu "nenhum" virou "sem-chapeu"; a cor fica.
    expect(sanitizeLook({ ...old, hat: { id: 'nenhum', color: 'azul' } }).hat).toEqual({
      id: DEFAULT_LOOK.hat.id,
      color: 'azul',
    });
  });

  it('o que não existe (ou está no lugar errado) volta ao do começo', () => {
    expect(sanitizeLook(null)).toEqual(DEFAULT_LOOK);
    expect(sanitizeLook('estragado')).toEqual(DEFAULT_LOOK);
    const fixed = sanitizeLook({
      body: 'robô',
      skin: 'verde',
      hair: 'black',
      hairColor: 42,
      top: { id: 'calca', color: 'azul' },
      bottom: { id: 'saia', color: 'furta-cor' },
    });
    expect(fixed).toEqual({
      ...DEFAULT_LOOK,
      hair: 'black',
      top: { id: DEFAULT_LOOK.top.id, color: 'azul' },
      bottom: { id: 'saia', color: DEFAULT_LOOK.bottom.color },
    });
  });

  it('cada parte do visual tem peças, e todas as peças compõem', () => {
    for (const slot of SLOTS) {
      const ids = garmentsFor(slot);
      expect(ids).toContain(DEFAULT_LOOK[slot].id);
      expect(ids.length).toBeGreaterThan(1);
      // Só "Nenhum" (e descalço) fica sem cor para escolher.
      expect(ids.filter((id) => isBare(id))).toEqual(
        ids.filter((id) => AVATAR_ART.garments[id]!.name === 'Nenhum' || id === 'descalco'),
      );
      for (const id of ids) {
        for (const view of VIEWS) {
          expect(() =>
            composeAvatar({ ...DEFAULT_LOOK, [slot]: { id, color: 'azul' } }, view, 'passo2'),
          ).not.toThrow();
        }
      }
    }
  });
});

describe('para onde o avatar olha', () => {
  const start = { view: 'frente', mirrored: false } as const;

  it('andando em x olha para baixo e para a direita; em y, para a esquerda', () => {
    expect(facingFor(1, 0, start)).toEqual({ view: 'frente', mirrored: false });
    expect(facingFor(0, 1, start)).toEqual({ view: 'frente', mirrored: true });
    expect(facingFor(-1, 0, start)).toEqual({ view: 'costas', mirrored: true });
    expect(facingFor(0, -1, start)).toEqual({ view: 'costas', mirrored: false });
  });

  it('na diagonal reta para cima ou para baixo, mantém o lado', () => {
    const left = { view: 'costas', mirrored: true } as const;
    expect(facingFor(1, 1, left)).toEqual({ view: 'frente', mirrored: true });
    expect(facingFor(-1, -1, start)).toEqual({ view: 'costas', mirrored: false });
    expect(facingFor(1, -1, left)).toEqual({ view: 'frente', mirrored: false });
    expect(facingFor(0, 0, left)).toBe(left);
  });

  it('o andar alterna as pernas: contato, passagem, o outro contato, a outra passagem', () => {
    const poses = [0, 1, 2, 3, 4].map((i) => walkPose(i * WALK_FRAME_MS));
    expect(poses).toEqual(['passo1', 'meio1', 'passo2', 'meio2', 'passo1']);
  });

  it('os 4 quadros do andar são diferentes, e no contato o corpo desce 1 px', () => {
    for (const view of VIEWS) {
      const legs = POSES.map((pose) => AVATAR_ART.poses.homem[view][pose].rows.join());
      expect(new Set(legs).size).toBe(POSES.length);
      const head = (pose: 'parado' | 'passo1' | 'meio1') =>
        AVATAR_ART.poses.homem[view][pose].head.y;
      expect(head('passo1')).toBe(head('parado') + 1);
      expect(head('meio1')).toBe(head('parado'));
    }
  });
});
