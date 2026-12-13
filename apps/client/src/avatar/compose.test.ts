import { describe, expect, it } from 'vitest';
import {
  AVATAR_ART,
  BODIES,
  composeAvatar,
  POSES,
  readAvatarData,
  VIEWS,
  type AvatarImage,
  type Look,
} from './compose';
import { DEFAULT_LOOK } from './look';
import { facingFor, WALK_FRAME_MS, walkPose } from './motion';

const hex = (image: AvatarImage, x: number, y: number) => {
  const i = (y * image.width + x) * 4;
  if (image.rgba[i + 3] === 0) return null;
  return '#' + [0, 1, 2].map((k) => image.rgba[i + k]!.toString(16).padStart(2, '0')).join('');
};
const { ramps } = AVATAR_ART;
/** O primeiro pixel da pose com a letra (a região). */
const find = (look: Look, char: string, view: 'frente' | 'costas' = 'frente') => {
  const rows = AVATAR_ART.poses[look.body][view].parado.rows;
  const y = rows.findIndex((row) => row.includes(char));
  return { x: rows[y]!.indexOf(char), y };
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
    expect(ramps.roupa.vermelho).toContain(hex(image, torso.x, torso.y));
    const thigh = find(look, 'L');
    expect(ramps.roupa.azul).toContain(hex(image, thigh.x, thigh.y));
    const foot = find(look, 'K');
    expect(ramps.roupa.branco).toContain(hex(image, foot.x, foot.y));
    // Camiseta: o antebraço e a mão ficam de fora.
    const forearm = find(look, 'A');
    expect(hex(image, forearm.x, forearm.y)).toBe(ramps.pele.media![1]);
    const face = find(look, 'F');
    expect(hex(image, face.x + 2, face.y + 2)).toBe(ramps.pele.media![1]);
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
    expect(hex(image, rows[y]!.indexOf('U'), y)).toBe(ramps.roupa.vermelho![0]);
  });

  it('o cabelo vai por cima da cabeça', () => {
    const face = find(look, 'F');
    const hair = composeAvatar({ ...look, hair: 'curto', hairColor: 'preto' }, 'frente', 'parado');
    expect(ramps.cabelo.preto).toContain(hex(hair, face.x, face.y));
    const back = find(look, 'F', 'costas');
    const behind = composeAvatar({ ...look, hair: 'curto' }, 'costas', 'parado');
    expect(ramps.cabelo.castanho).toContain(hex(behind, back.x + 1, back.y + 2));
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

  it('o passo alterna as pernas, passando pelo parado', () => {
    const poses = [0, 1, 2, 3, 4].map((i) => walkPose(i * WALK_FRAME_MS));
    expect(poses).toEqual(['passo1', 'parado', 'passo2', 'parado', 'passo1']);
  });
});
