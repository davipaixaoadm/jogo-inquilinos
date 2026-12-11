/**
 * Paleta fixa: toda arte do jogo usa só estas cores, para os móveis combinarem.
 * Provisória: a gente ajusta junto. Mudar uma cor muda em todos os móveis;
 * tirar ou reordenar cores exige migrar os arquivos (ver `PALETTE_ID`).
 */
export const PALETTE_ID = 'provisoria';

export const PALETTE: readonly string[] = [
  // neutros (contorno, cinzas, branco)
  '#1a1c2c',
  '#3b3f52',
  '#5d6378',
  '#8b93a8',
  '#c2c8d6',
  '#f4f4f4',
  // madeira
  '#4a2f23',
  '#6e4532',
  '#94623f',
  '#b98552',
  '#dcae73',
  // vermelhos
  '#6d1f2a',
  '#a8323a',
  '#d95b4f',
  '#f29e86',
  // verdes
  '#2f5e3a',
  '#4f8a4a',
  '#8cc46a',
  // azuis
  '#24406e',
  '#3d6fb6',
  '#7fb0e8',
  // amarelos e pele
  '#e8b84a',
  '#f7e09a',
  '#f2c5a0',
  // cimento (piso padrão): junta, base e claro
  '#5f5a53',
  '#7d776e',
  '#958f84',
  // reboco (parede padrão): claro, base e mancha
  '#dcd3c2',
  '#c9bea9',
  '#a99b84',
  // tijolo
  '#7d3525',
  '#a04b31',
  '#c06843',
];

/** Cor `index` da paleta (1 = primeira). 0 é transparente. */
export function paletteColor(index: number): string | null {
  return index === 0 ? null : (PALETTE[index - 1] ?? null);
}
