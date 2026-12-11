import type { Tile } from './room';

/**
 * Caminho provisório para a fase 0: sala sem obstáculos.
 * Anda na diagonal enquanto dá e depois em linha reta, como no Habbo.
 * Devolve os tiles a percorrer, sem a origem e com o destino.
 * Na fase 1 entra um pathfinding de verdade (com móveis bloqueando).
 */
export function simplePath(from: Tile, to: Tile): Tile[] {
  const path: Tile[] = [];
  let { x, y } = from;
  while (x !== to.x || y !== to.y) {
    x += Math.sign(to.x - x);
    y += Math.sign(to.y - y);
    path.push({ x, y });
  }
  return path;
}
