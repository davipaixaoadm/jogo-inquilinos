import { createRoom, edgeKind, FINISH_TYPES, KITNET, type Edge } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FLOOR,
  DEFAULT_WALL,
  surfaceArt,
  surfaceFromFile,
  surfaceNames,
  WALL_ART_HEIGHT,
  type SurfaceArt,
} from '../surfaces/art';
import {
  DOOR_GAP,
  DOORWAY_COLOR,
  floorSurface,
  hitsWall,
  LOW_WALL,
  roomSurfaces,
  SILL_COLOR,
  tileHash,
  variantIndex,
  WALL_TOP_COLOR,
  wallEndFrom,
  wallPiece,
  wallSurface,
  wallThickness,
} from './surfaces';

const room = createRoom(6, 8);

/** Textura de uma cor só, para saber de onde veio cada pixel. */
function plain(kind: 'floor' | 'wall', color: number, width = 32): SurfaceArt {
  const height = kind === 'floor' ? 16 : WALL_ART_HEIGHT;
  return {
    period: 1,
    name: `cor-${color}`,
    kind,
    width,
    height,
    variants: [new Uint8Array(width * height).fill(color)],
  };
}

const painted = (pixels: Uint8Array) => pixels.filter((c) => c !== 0).length;
const count = (pixels: Uint8Array, color: number) => pixels.filter((c) => c === color).length;

describe('piso montado', () => {
  it('cada tile ganha um losango de 256 px, sem buraco nem sobreposição', () => {
    const { bitmap, origin } = floorSurface(room, () => plain('floor', 3));
    expect(bitmap.width).toBe((6 + 8) * 16);
    expect(bitmap.rows).toBe((6 + 8) * 8);
    expect(painted(bitmap.pixels)).toBe(6 * 8 * 256);
    // A imagem começa na ponta esquerda do piso e no topo do tile (0, 0), em px de mundo.
    expect(origin).toEqual({ x: -8 * 32, y: -16 });
  });

  it('cada tile usa a textura dele', () => {
    const { bitmap, origin } = floorSurface(room, (t) =>
      plain('floor', t.x === 2 && t.y === 3 ? 7 : 3),
    );
    // Centro do tile (2, 3) na imagem: mundo ((2 - 3) × 32, (2 + 3) × 16), ÷ 2 na arte.
    const i = (-32 - origin.x) / 2;
    const j = (80 - origin.y) / 2;
    expect(bitmap.pixels[j * bitmap.width + i]).toBe(7);
    expect(painted(bitmap.pixels.map((c) => (c === 7 ? 1 : 0)))).toBe(256);
  });

  it('com período, cada tile usa a parte do desenho da posição dele no bloco', () => {
    // Bloco de 2 × 2 tiles: variações 1 a 4, da esquerda para a direita, de cima para baixo.
    const block: SurfaceArt = {
      ...plain('floor', 0),
      period: 2,
      variants: [1, 2, 3, 4].map((c) => new Uint8Array(32 * 16).fill(c)),
    };
    expect(variantIndex(block, 0, 0)).toBe(0);
    expect(variantIndex(block, 3, 0)).toBe(1);
    expect(variantIndex(block, 2, 5)).toBe(2);
    expect(variantIndex(block, -1, -1)).toBe(3);
    const { bitmap, origin } = floorSurface(room, () => block);
    // Centro do tile (3, 3): mundo ((3 - 3) × 32, (3 + 3) × 16).
    const i = (0 - origin.x) / 2;
    const j = (96 - origin.y) / 2;
    expect(bitmap.pixels[j * bitmap.width + i]).toBe(4);
  });

  it('a variação sai da posição: sempre a mesma no mesmo tile', () => {
    expect(tileHash(3, 4)).toBe(tileHash(3, 4));
    const spread = new Set(
      [...Array(48).keys()].map((n) => tileHash(n % 6, Math.floor(n / 6)) % 8),
    );
    expect(spread.size).toBeGreaterThan(5);
  });
});

describe('paredes montadas', () => {
  it('cada trecho tem 16 colunas de 36 px, ao longo da parede toda', () => {
    const right = wallSurface(room, 0, () => plain('wall', 4));
    const left = wallSurface(room, 1, () => plain('wall', 4));
    expect(painted(right.bitmap.pixels)).toBe(6 * 16 * WALL_ART_HEIGHT);
    expect(painted(left.bitmap.pixels)).toBe(8 * 16 * WALL_ART_HEIGHT);
    expect(left.shade).toBe(true);
    expect(right.shade).toBe(false);
  });

  it('cada trecho usa a textura dele, contado do canto', () => {
    const wall = (edge: Edge) => plain('wall', edge.direction === 1 && edge.y === 2 ? 9 : 4);
    const left = wallSurface(room, 1, wall);
    expect(painted(left.bitmap.pixels.map((c) => (c === 9 ? 1 : 0)))).toBe(16 * WALL_ART_HEIGHT);
    const right = wallSurface(room, 0, wall);
    expect(right.bitmap.pixels.includes(9)).toBe(false);
  });

  it('no vão da entrada aparece o corredor escuro', () => {
    const left = wallSurface(KITNET, 1, () => plain('wall', 4));
    const hole = (DOOR_GAP.to - DOOR_GAP.from) * DOOR_GAP.height;
    expect(left.bitmap.pixels.filter((c) => c === DOORWAY_COLOR)).toHaveLength(hole);
    expect(painted(left.bitmap.pixels)).toBe(KITNET.depth * 16 * WALL_ART_HEIGHT);
    // A da direita não tem entrada.
    const right = wallSurface(KITNET, 0, () => plain('wall', 4));
    expect(right.bitmap.pixels.includes(DOORWAY_COLOR)).toBe(false);
  });

  it('a sala tem as duas paredes e o piso, nessa ordem', () => {
    const all = roomSurfaces(room, {
      floor: () => plain('floor', 3),
      wall: () => plain('wall', 4),
    });
    expect(all.map((s) => s.id)).toEqual([
      'parede-0',
      'parede-1',
      'paredes-topo',
      'paredes-lado',
      'piso',
    ]);
  });

  it('as de fora têm 1/4 de tile de espessura, para fora da casa', () => {
    const [top, side] = wallThickness(room, () => plain('wall', 4));
    expect(top.shade).toBe(false);
    expect(side.shade).toBe(true);
    // Topo: 4 px de fundo ao longo das duas, e o canto fechado (4 × 4).
    expect(count(top.bitmap.pixels, WALL_TOP_COLOR)).toBe((6 + 8) * 16 * 4 + 4 * 4);
    // Pontas na frente da casa: a da esquerda olha para +y (sem sombra), a da direita para +x.
    expect(count(top.bitmap.pixels, 4)).toBe(4 * WALL_ART_HEIGHT);
    expect(count(side.bitmap.pixels, 4)).toBe(4 * WALL_ART_HEIGHT);
  });

  it('na entrada, o batente e a soleira na espessura', () => {
    const [top, side] = wallThickness(KITNET, () => plain('wall', 4));
    // A entrada é na da esquerda: o batente olha para +y, sem sombra. Em cima,
    // atrás, a verga tampa um triângulo dele (4 × 4 / 2).
    expect(count(top.bitmap.pixels, 4)).toBe(4 * WALL_ART_HEIGHT + 4 * DOOR_GAP.height - 8);
    // Soleira: 10 × 4, menos o triângulo que o trecho depois do vão tampa (uns 8 px).
    expect(count(top.bitmap.pixels, SILL_COLOR)).toBe(33);
    expect(count(side.bitmap.pixels, 4)).toBe(4 * WALL_ART_HEIGHT);
  });
});

describe('trecho de parede de dentro', () => {
  const edge: Edge = { x: 2, y: 3, direction: 0 };
  const art = plain('wall', 4);

  it('alta tem 16 colunas de 36 px; baixa, de 6 px; com o topo de 1/8 de tile', () => {
    const high = wallPiece(edge, art, WALL_ART_HEIGHT, false, WALL_ART_HEIGHT);
    expect(count(high.bitmap.pixels, 4)).toBe(16 * WALL_ART_HEIGHT);
    expect(count(high.bitmap.pixels, WALL_TOP_COLOR)).toBe(16 * 2);
    expect(painted(high.shaded.pixels)).toBe(0);
    const low = wallPiece(edge, art, LOW_WALL, false, LOW_WALL);
    expect(count(low.bitmap.pixels, 4)).toBe(16 * LOW_WALL);
    // Na direção 1 a frente fica na sombra; o topo, não.
    const left = wallPiece({ ...edge, direction: 1 }, art, WALL_ART_HEIGHT, false, WALL_ART_HEIGHT);
    expect(count(left.shaded.pixels, 4)).toBe(16 * WALL_ART_HEIGHT);
    expect(count(left.bitmap.pixels, WALL_TOP_COLOR)).toBe(16 * 2);
  });

  it('a ponta aparece acima da parede que encosta nela', () => {
    const end = (from: number, direction: 0 | 1 = 0) =>
      wallPiece({ ...edge, direction }, art, WALL_ART_HEIGHT, false, from);
    // Direção 0: a ponta olha para +x, na sombra.
    expect(count(end(0).shaded.pixels, 4)).toBe(2 * WALL_ART_HEIGHT);
    expect(count(end(LOW_WALL).shaded.pixels, 4)).toBe(2 * (WALL_ART_HEIGHT - LOW_WALL));
    expect(count(end(WALL_ART_HEIGHT).shaded.pixels, 4)).toBe(0);
    // Direção 1: olha para +y, sem sombra.
    expect(count(end(0, 1).bitmap.pixels, 4)).toBe(2 * WALL_ART_HEIGHT);
  });

  it('o vão é um buraco no meio, do chão até a altura da porta, com o batente', () => {
    const hole = (DOOR_GAP.to - DOOR_GAP.from) * DOOR_GAP.height;
    const high = wallPiece(edge, art, WALL_ART_HEIGHT, true, WALL_ART_HEIGHT);
    expect(count(high.bitmap.pixels, 4)).toBe(16 * WALL_ART_HEIGHT - hole);
    expect(count(high.bitmap.pixels, WALL_TOP_COLOR)).toBe(16 * 2); // a verga tem topo
    // O batente, menos o triângulo que a verga tampa em cima, atrás (2 × 2 / 2).
    expect(count(high.shaded.pixels, 4)).toBe(2 * DOOR_GAP.height - 2);
    // Baixa: o vão corta o topo, e o batente só tem a altura dela.
    const low = wallPiece(edge, art, LOW_WALL, true, LOW_WALL);
    expect(count(low.bitmap.pixels, WALL_TOP_COLOR)).toBe((16 - 10) * 2);
    expect(count(low.shaded.pixels, 4)).toBe(2 * LOW_WALL);
  });

  it('na borda de trás do tile, igual à parede de fora no mesmo lugar', () => {
    const texture = surfaceArt(DEFAULT_WALL);
    const outer = wallSurface(room, 0, () => texture);
    const at = { x: 2, y: 0, direction: 0 } as const;
    const piece = wallPiece(at, texture, WALL_ART_HEIGHT, false, WALL_ART_HEIGHT);
    // A frente é onde o mesmo trecho com a textura lisa tem a cor dela.
    const front = wallPiece(at, art, WALL_ART_HEIGHT, false, WALL_ART_HEIGHT).bitmap.pixels;
    const dx = (piece.origin.x - outer.origin.x) / 2;
    const dy = (piece.origin.y - outer.origin.y) / 2;
    let compared = 0;
    for (let j = 0; j < piece.bitmap.rows; j++) {
      for (let i = 0; i < piece.bitmap.width; i++) {
        const k = j * piece.bitmap.width + i;
        if (front[k] !== 4) continue;
        expect(outer.bitmap.pixels[(j + dy) * outer.bitmap.width + i + dx]).toBe(
          piece.bitmap.pixels[k],
        );
        compared++;
      }
    }
    expect(compared).toBe(16 * WALL_ART_HEIGHT);
    // Contorno em px de mundo: o canto do começo, a borda de trás do topo
    // (1/8 de tile para trás: 4 px para a direita e 2 para cima), a borda da
    // frente do topo e o canto do fim.
    expect(piece.outline).toEqual([
      [
        { x: 64, y: 16 },
        { x: 64, y: 16 - 72 },
        { x: 68, y: 14 - 72 },
        { x: 100, y: 30 - 72 },
      ],
      [
        { x: 64, y: 16 - 72 },
        { x: 96, y: 32 - 72 },
        { x: 96, y: 32 },
      ],
    ]);
  });

  it('a ponta fica tampada pela parede que continua ou que encosta de frente', () => {
    const full = (e: Edge) => {
      const kind = edgeKind(KITNET, e);
      return kind === 'wall' || kind === 'opening' ? WALL_ART_HEIGHT : 0;
    };
    // O fim da parede do quarto com a sala encosta de frente no vão da porta do
    // quarto, e a do quarto com o banheiro continua nele.
    expect(wallEndFrom({ x: 3, y: 4, direction: 0 }, full)).toBe(WALL_ART_HEIGHT);
    expect(wallEndFrom({ x: 4, y: 2, direction: 1 }, full)).toBe(WALL_ART_HEIGHT);
    // A da área de serviço com a cozinha acaba na frente da casa, e a da cozinha
    // com o corredor acaba solta na sala: ponta inteira.
    expect(wallEndFrom({ x: 9, y: 2, direction: 0 }, full)).toBe(0);
    expect(wallEndFrom({ x: 6, y: 4, direction: 1 }, full)).toBe(0);
    // No meio da parede, a seguinte tampa; se ela está baixa, a ponta aparece acima dela.
    expect(wallEndFrom({ x: 7, y: 2, direction: 0 }, full)).toBe(WALL_ART_HEIGHT);
    const lowNext = (e: Edge) => (e.x === 8 && e.y === 2 ? LOW_WALL : full(e));
    expect(wallEndFrom({ x: 7, y: 2, direction: 0 }, lowNext)).toBe(LOW_WALL);
  });
});

describe('toque na parede', () => {
  // Pé da parede da direita no meio do trecho i, em px de mundo: o trecho vai
  // de x = 32i a 32(i + 1), e o pé desce 16 px por trecho a partir do canto.
  const foot = (i: number) => ({ x: (i + 0.5) * 32, y: (i + 0.5 - 1) * 16 });
  const right = (i: number): Edge => ({ x: i, y: 0, direction: 0 });

  it('acerta o trecho pelo ponto, e nada fora dele', () => {
    const at = (dy: number) => ({ x: foot(2).x, y: foot(2).y + dy });
    expect(hitsWall(right(2), WALL_ART_HEIGHT, at(-10))).toBe(true);
    expect(hitsWall(right(2), WALL_ART_HEIGHT, at(-70))).toBe(true);
    expect(hitsWall(right(3), WALL_ART_HEIGHT, at(-10))).toBe(false);
    // Acima do topo (72 px de mundo) e embaixo do pé (no piso).
    expect(hitsWall(right(2), WALL_ART_HEIGHT, at(-80))).toBe(false);
    expect(hitsWall(right(2), WALL_ART_HEIGHT, at(20))).toBe(false);
    // Baixa: só os 12 px de baixo.
    expect(hitsWall(right(2), LOW_WALL, at(-10))).toBe(true);
    expect(hitsWall(right(2), LOW_WALL, at(-20))).toBe(false);
    // A da esquerda é o espelho.
    expect(
      hitsWall({ x: 0, y: 7, direction: 1 }, WALL_ART_HEIGHT, { x: -foot(7).x, y: foot(7).y - 30 }),
    ).toBe(true);
  });

  it('no vão, o toque passa', () => {
    const middle = { x: foot(2).x, y: foot(2).y - 20 };
    expect(hitsWall(right(2), WALL_ART_HEIGHT, middle, true)).toBe(false);
    // Acima da porta ainda é parede.
    expect(hitsWall(right(2), WALL_ART_HEIGHT, { ...middle, y: foot(2).y - 66 }, true)).toBe(true);
  });
});

describe('texturas', () => {
  it('o piso de cimento e a parede de reboco existem e são cheios', () => {
    expect(surfaceNames()).toEqual(expect.arrayContaining([DEFAULT_FLOOR, DEFAULT_WALL]));
    expect(surfaceArt(DEFAULT_FLOOR).kind).toBe('floor');
    expect(surfaceArt(DEFAULT_WALL).kind).toBe('wall');
    for (const name of surfaceNames()) {
      expect(surfaceArt(name).variants.every((v) => !v.includes(0))).toBe(true);
    }
  });

  it('cada piso e cada parede da reforma tem a textura dele', () => {
    const types = Object.values(FINISH_TYPES);
    expect(types).toHaveLength(20);
    for (const { id, kind } of types) {
      expect(surfaceArt(id).kind).toBe(kind === 'piso' ? 'floor' : 'wall');
    }
  });

  it('recusa arquivo com tamanho errado ou pixel vazio', () => {
    const file = {
      format: 'inquilinos-superficie',
      version: 1,
      name: 'teste',
      kind: 'floor',
      palette: 'provisoria',
      width: 32,
      height: 16,
      variants: [Array(16).fill('0'.repeat(32))],
    };
    expect(surfaceFromFile(file).variants).toHaveLength(1);
    expect(() => surfaceFromFile({ ...file, width: 30 })).toThrow('32×16');
    expect(() => surfaceFromFile({ ...file, variants: [Array(16).fill('.'.repeat(32))] })).toThrow(
      'vazio',
    );
    expect(() => surfaceFromFile({ ...file, kind: 'wall', height: 16 })).toThrow('36 px');
    expect(() => surfaceFromFile({ ...file, period: 2 })).toThrow('4 variações');
  });
});
