import type { AvatarPose, AvatarView } from './compose';

/** Para onde o avatar olha: o desenho (de frente ou de costas) e se espelha para a esquerda. */
export interface Facing {
  view: AvatarView;
  mirrored: boolean;
}

/**
 * Para onde olha andando (dx, dy) tiles. Na tela, x anda para a direita e
 * para baixo, y para a esquerda e para baixo. Descendo na tela, de frente;
 * subindo, de costas. Indo para a esquerda, espelhado. Reto para baixo ou
 * para cima, fica espelhado ou não como estava.
 */
export function facingFor(dx: number, dy: number, previous: Facing): Facing {
  const right = dx - dy;
  const down = dx + dy;
  if (right === 0 && down === 0) return previous;
  return {
    view: down < 0 ? 'costas' : 'frente',
    mirrored: right === 0 ? previous.mirrored : right < 0,
  };
}

/** Tempo de cada desenho do passo. */
export const WALK_FRAME_MS = 130;
/**
 * O andar humano: contato (uma perna à frente, a outra atrás), passagem (a de
 * trás passa com o pé levantado), contato com as pernas trocadas e passagem.
 */
const WALK_CYCLE: readonly AvatarPose[] = ['passo1', 'meio1', 'passo2', 'meio2'];

/** O desenho do passo depois de `walkingMs` andando. */
export function walkPose(walkingMs: number): AvatarPose {
  return WALK_CYCLE[Math.floor(walkingMs / WALK_FRAME_MS) % WALK_CYCLE.length]!;
}
