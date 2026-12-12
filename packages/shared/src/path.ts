import { sameTile, type Tile } from './room';

/** O avatar pode pisar neste tile? (dentro da sala e sem nada bloqueando) */
export type IsWalkable = (tile: Tile) => boolean;

/** Dá para passar de um tile para o vizinho lado com lado? (sem parede entre eles) */
export type CanStep = (from: Tile, to: Tile) => boolean;

const DIAGONAL_COST = Math.SQRT2;

const NEIGHBORS: readonly { dx: number; dy: number }[] = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
  { dx: 1, dy: 1 },
  { dx: 1, dy: -1 },
  { dx: -1, dy: 1 },
  { dx: -1, dy: -1 },
];

/** Distância em 8 direções (diagonal custa √2), usada como estimativa do A*. */
function octile(a: Tile, b: Tile): number {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return Math.max(dx, dy) + (DIAGONAL_COST - 1) * Math.min(dx, dy);
}

const key = (t: Tile) => `${t.x},${t.y}`;

/**
 * Menor caminho na grade (A*), em 8 direções como no Habbo.
 * A diagonal só vale se os dois tiles do lado estiverem livres e os dois
 * caminhos em L passarem sem parede: o avatar não corta quina de móvel nem
 * de parede (nem o batente de um vão).
 * Devolve os tiles a percorrer, sem a origem e com o destino;
 * `[]` se já está no destino e `null` se não dá para chegar.
 *
 * A lista aberta é um array simples: basta para salas de até uns mil tiles.
 */
export function findPath(
  from: Tile,
  to: Tile,
  isWalkable: IsWalkable,
  canStep: CanStep = () => true,
): Tile[] | null {
  if (sameTile(from, to)) return [];
  if (!isWalkable(to)) return null;

  interface Node {
    tile: Tile;
    g: number;
    f: number;
    parent: Node | null;
  }

  const open: Node[] = [{ tile: from, g: 0, f: octile(from, to), parent: null }];
  const best = new Map<string, number>([[key(from), 0]]);
  const closed = new Set<string>();

  while (open.length > 0) {
    // Menor f; no empate, o mais perto do destino (caminhos mais retos).
    let index = 0;
    for (let i = 1; i < open.length; i++) {
      const a = open[i]!;
      const b = open[index]!;
      if (a.f < b.f - 1e-9 || (Math.abs(a.f - b.f) <= 1e-9 && a.f - a.g < b.f - b.g)) index = i;
    }
    const current = open.splice(index, 1)[0]!;
    const currentKey = key(current.tile);
    if (closed.has(currentKey)) continue;
    closed.add(currentKey);

    if (sameTile(current.tile, to)) {
      const path: Tile[] = [];
      for (let node: Node | null = current; node && node.parent; node = node.parent) {
        path.push(node.tile);
      }
      return path.reverse();
    }

    for (const { dx, dy } of NEIGHBORS) {
      const next = { x: current.tile.x + dx, y: current.tile.y + dy };
      const nextKey = key(next);
      if (closed.has(nextKey) || !isWalkable(next)) continue;
      const diagonal = dx !== 0 && dy !== 0;
      if (diagonal) {
        const sideX = { x: current.tile.x + dx, y: current.tile.y };
        const sideY = { x: current.tile.x, y: current.tile.y + dy };
        const clear =
          isWalkable(sideX) &&
          isWalkable(sideY) &&
          canStep(current.tile, sideX) &&
          canStep(sideX, next) &&
          canStep(current.tile, sideY) &&
          canStep(sideY, next);
        if (!clear) continue;
      } else if (!canStep(current.tile, next)) {
        continue;
      }
      const g = current.g + (diagonal ? DIAGONAL_COST : 1);
      if (g >= (best.get(nextKey) ?? Infinity) - 1e-9) continue;
      best.set(nextKey, g);
      open.push({ tile: next, g, f: g + octile(next, to), parent: current });
    }
  }
  return null;
}
