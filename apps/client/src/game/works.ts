import { isInnerEdge, type Edge, type Room } from '@inquilinos/shared';
import { tileToWorld, worldToTilePosition, type Point } from './iso';

/**
 * Obra na reforma (levantar e derrubar parede de dentro): o dedo passa pelas
 * linhas entre os tiles. Ver docs/GDD.md.
 */

/** Até quanto (em tiles) longe do dedo a linha entre os tiles pega. */
export const EDGE_REACH = 0.3;

/**
 * A borda de dentro mais perto do ponto de mundo (a linha entre dois tiles),
 * ou null se nenhuma fica perto.
 */
export function edgeNear(room: Room, world: Point, reach = EDGE_REACH): Edge | null {
  const { x, y } = worldToTilePosition(world);
  // As linhas ficam em x = k − 0,5 (borda de direção 1 do tile k) e em y = k − 0,5 (direção 0).
  const kx = Math.round(x + 0.5);
  const ky = Math.round(y + 0.5);
  const candidates: [number, Edge][] = [
    [Math.abs(x + 0.5 - kx), { x: kx, y: Math.round(y), direction: 1 }],
    [Math.abs(y + 0.5 - ky), { x: Math.round(x), y: ky, direction: 0 }],
  ];
  candidates.sort((a, b) => a[0] - b[0]);
  for (const [distance, edge] of candidates) {
    if (distance <= reach && isInnerEdge(room, edge)) return edge;
  }
  return null;
}

/** As linhas entre os tiles de dentro da casa, de ponta a ponta: onde dá para levantar parede. */
export function edgeGuides(room: Room): Point[][] {
  const lines: Point[][] = [];
  for (let k = 1; k < room.width; k++) {
    lines.push([
      tileToWorld({ x: k - 0.5, y: -0.5 }),
      tileToWorld({ x: k - 0.5, y: room.depth - 0.5 }),
    ]);
  }
  for (let k = 1; k < room.depth; k++) {
    lines.push([
      tileToWorld({ x: -0.5, y: k - 0.5 }),
      tileToWorld({ x: room.width - 0.5, y: k - 0.5 }),
    ]);
  }
  return lines;
}
