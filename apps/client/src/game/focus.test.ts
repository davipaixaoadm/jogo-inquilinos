import {
  edgeKey,
  isOuterEdge,
  KITNET,
  wallEdges,
  type AreaKind,
  type Edge,
} from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import {
  coversTiles,
  overlapDepth,
  paintedBounds,
  paintedPolygon,
  rectPolygon,
  roomZones,
  shadePolygons,
  tileColumn,
  wallFace,
  wallsCovering,
  zoneTiles,
} from './focus';

const inner = wallEdges(KITNET).filter((e) => !isOuterEdge(e));
const keys = (edges: Edge[]) => edges.map(edgeKey).sort();
const zones = roomZones(KITNET);
const zone = (area: AreaKind) => zones.get(area)!;

describe('cômodos entre paredes', () => {
  it('a sala e a cozinha americana, sem parede no meio, são um cômodo só', () => {
    expect(zone('sala')).toBe(zone('cozinha'));
    expect([...zone('sala')].sort()).toEqual(['cozinha', 'sala']);
    expect([...zone('quarto')]).toEqual(['quarto']);
    expect(zone('banheiro')).not.toBe(zone('servico'));
    expect(zoneTiles(KITNET, zone('cozinha'))).toHaveLength(38 + 12);
  });

  it('a parede do meio do cômodo (cozinha com o corredor) não tampa ele', () => {
    const low = keys(wallsCovering(KITNET, zone('cozinha'), inner));
    expect(low).toContain('6,3,1');
    expect(low).toContain('6,4,1');
    // As do fundo da cozinha ficam altas, para ver quadros e portas.
    expect(low).not.toContain('7,2,0');
    expect(low).not.toContain('6,2,1');
  });
});

describe('o que cobre o cômodo em foco', () => {
  it('mede quanto dois polígonos convexos se cruzam', () => {
    const square = (x: number, y: number, size: number) =>
      rectPolygon({ x, y, width: size, height: size, mirrored: false });
    expect(overlapDepth(square(0, 0, 10), square(6, 0, 10))).toBe(4);
    expect(overlapDepth(square(0, 0, 10), square(10, 0, 10))).toBe(0);
    expect(overlapDepth(square(0, 0, 10), square(20, 20, 5))).toBeLessThan(0);
  });

  it('no banheiro, baixa também a parede da área com a cozinha que tampa ele na tela', () => {
    const low = keys(wallsCovering(KITNET, zone('banheiro'), inner));
    // As que encostam no banheiro pela frente: corredor (4,3), (5,3) e área/cozinha (6, 0..2).
    for (const key of ['4,3,0', '5,3,0', '6,0,1', '6,1,1', '6,2,1']) expect(low).toContain(key);
    // A da área com a cozinha, nos dois trechos da ponta, fica na frente do banheiro.
    expect(low).toContain('6,2,0');
    expect(low).toContain('7,2,0');
    // A do fim dela já passou do banheiro na tela.
    expect(low).not.toContain('8,2,0');
    // A do quarto com a sala fica do outro lado.
    expect(low).not.toContain('0,4,0');
  });

  it('uma lasca na ponta do losango não conta', () => {
    // A parede da cozinha com o corredor encosta só na ponta da frente de (3,2), no quarto.
    expect(
      coversTiles(
        { minX: 5.5, maxX: 5.5, minY: 3.5, maxY: 4.5 },
        wallFace({ x: 6, y: 4, direction: 1 }),
        [{ x: 3, y: 2 }],
      ),
    ).toBe(false);
    expect(keys(wallsCovering(KITNET, zone('quarto'), inner))).not.toContain('6,4,1');
  });

  it('o que fica atrás do cômodo não cobre, mesmo cruzando na tela', () => {
    // A parede do quarto com o banheiro está atrás do corredor.
    const face = wallFace({ x: 4, y: 2, direction: 1 });
    expect(overlapDepth(face, tileColumn({ x: 4, y: 3 }))).toBeGreaterThan(0);
    expect(
      coversTiles({ minX: 3.5, maxX: 3.5, minY: 1.5, maxY: 2.5 }, face, [{ x: 4, y: 3 }]),
    ).toBe(false);
  });

  it('a sombra cobre o piso de cada tile escurecido e as paredes de fora atrás dele', () => {
    const quarto = zoneTiles(KITNET, zone('quarto'));
    expect(quarto).toHaveLength(16);
    const dim = (t: { x: number; y: number }) => t.x === 0 && t.y === 0;
    // O canto: piso, a parede de cada lado com o topo dela, e o topo do canto.
    expect(shadePolygons(KITNET, dim)).toHaveLength(1 + 2 + 2 + 1);
    expect(shadePolygons(KITNET, () => false)).toEqual([]);
  });
});

describe('a parte pintada do móvel', () => {
  it('fica só com os pixels pintados, também espelhada', () => {
    // 4 × 2, pintado só nas colunas 1 e 2 da linha de baixo.
    const art = { width: 4, rows: 2, pixels: new Uint8Array([0, 0, 0, 0, 0, 5, 5, 0]) };
    expect(paintedBounds(art)).toEqual({ x0: 1, y0: 1, x1: 3, y1: 2 });
    const rect = { x: 10, y: 20, width: 8, height: 4, mirrored: false };
    expect(paintedPolygon(art, rect)[0]).toEqual({ x: 12, y: 22 });
    // Espelhada: a coluna 1 vira a 2 (de 0 a 3, contando da direita).
    const left = { x: 10, y: 20, width: 8, height: 4, mirrored: true };
    expect(paintedPolygon(art, left)[0]).toEqual({ x: 12, y: 22 });
    const blank = { width: 2, rows: 1, pixels: new Uint8Array(2) };
    expect(paintedPolygon(blank, rect)).toEqual([]);
  });
});
