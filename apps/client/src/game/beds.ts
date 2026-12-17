import {
  findPath,
  furnitureType,
  occupiedTiles,
  sameTile,
  type CanStep,
  type Direction,
  type IsWalkable,
  type PlacedFurniture,
  type Tile,
} from '@inquilinos/shared';
import { seatFacing } from './seats';

/**
 * Deitar (ver docs/GDD.md, "Avatar"): tocar na cama leva o avatar até ela, e
 * ele deita com a cabeça no travesseiro (o tile da cabeceira) e o corpo
 * embaixo da coberta. Entra pelo lado: o da cabeceira, o dos pés ou, por
 * último, pela ponta dos pés; nunca por cima da cabeceira.
 */

/** Dá para deitar neste móvel (a cama, no chão). */
export function isBed(item: PlacedFurniture): boolean {
  return item.on === undefined && furnitureType(item.type).bed;
}

/**
 * Os tiles da cama: o da cabeceira (onde fica a cabeça) e o dos pés. A cama
 * aponta da cabeceira para os pés como o assento aponta para a frente
 * (`seatFacing`): +y na direção 0, +x na 1, −y na 2 e −x na 3.
 */
export function bedTiles(item: PlacedFurniture): { head: Tile; foot: Tile } {
  const { x: fx, y: fy } = seatFacing(item.direction);
  const tiles = occupiedTiles(item);
  const head = tiles.find((t) => tiles.some((o) => sameTile(o, { x: t.x + fx, y: t.y + fy })));
  if (!head) throw new Error(`Cama sem cabeceira: ${item.id}`);
  return { head, foot: { x: head.x + fx, y: head.y + fy } };
}

/** Um jeito de entrar: o tile do piso de onde sai e os tiles da cama até a cabeceira. */
interface Route {
  entry: Tile;
  inside: Tile[];
}

/**
 * Por onde o avatar entra na cama, em ordem de preferência: um lado da
 * cabeceira, um lado dos pés (passa pelo tile dos pés) e a ponta dos pés.
 */
function routes(head: Tile, direction: Direction): Route[][] {
  const { x: fx, y: fy } = seatFacing(direction);
  const foot = { x: head.x + fx, y: head.y + fy };
  const at = (tile: Tile, dx: number, dy: number) => ({ x: tile.x + dx, y: tile.y + dy });
  return [
    [
      { entry: at(head, fy, fx), inside: [head] },
      { entry: at(head, -fy, -fx), inside: [head] },
    ],
    [
      { entry: at(foot, fy, fx), inside: [foot, head] },
      { entry: at(foot, -fy, -fx), inside: [foot, head] },
    ],
    [{ entry: at(foot, fx, fy), inside: [foot, head] }],
  ];
}

/** Dá para usar a rota: o tile do piso está livre e não tem parede no caminho. */
const open = ({ entry, inside }: Route, isWalkable: IsWalkable, canStep: CanStep) =>
  isWalkable(entry) && [entry, ...inside].every((t, i, all) => i === 0 || canStep(all[i - 1]!, t));

/**
 * Caminho para deitar na cama com a cabeceira em `head`: anda até o lado da
 * cabeceira (o mais perto); com os dois ocupados, até um lado dos pés e passa
 * por eles; por último, pela ponta dos pés. Devolve os tiles a percorrer com
 * o da cabeceira no fim, `[]` se já está deitado e null se não dá para chegar.
 */
export function pathToBed(
  from: Tile,
  head: Tile,
  direction: Direction,
  isWalkable: IsWalkable,
  canStep: CanStep,
): Tile[] | null {
  if (sameTile(from, head)) return [];
  for (const group of routes(head, direction)) {
    let best: Tile[] | null = null;
    for (const route of group) {
      if (!open(route, isWalkable, canStep)) continue;
      const path = findPath(from, route.entry, isWalkable, canStep);
      if (path && (!best || path.length + route.inside.length < best.length)) {
        best = [...path, ...route.inside];
      }
    }
    if (best) return best;
  }
  return null;
}

/**
 * Para onde o avatar levanta: o caminho de volta da primeira rota livre, na
 * mesma ordem (o lado da cabeceira primeiro), da cama até o piso. Null: está
 * preso (tudo em volta ocupado).
 */
export function bedExit(
  head: Tile,
  direction: Direction,
  isWalkable: IsWalkable,
  canStep: CanStep,
): Tile[] | null {
  for (const group of routes(head, direction)) {
    const route = group.find((r) => open(r, isWalkable, canStep));
    if (route) return [...route.inside.slice(0, -1).reverse(), route.entry];
  }
  return null;
}

/**
 * Caminho de quem está deitado até `to`: sai da cama pela rota que dá o
 * caminho mais curto (pode descer pelos pés) e anda até lá. Null: não chega.
 */
export function pathFromBed(
  head: Tile,
  direction: Direction,
  to: Tile,
  isWalkable: IsWalkable,
  canStep: CanStep,
): Tile[] | null {
  let best: Tile[] | null = null;
  for (const route of routes(head, direction).flat()) {
    if (!open(route, isWalkable, canStep)) continue;
    const rest = findPath(route.entry, to, isWalkable, canStep);
    if (!rest) continue;
    const path = [...route.inside.slice(0, -1).reverse(), route.entry, ...rest];
    if (!best || path.length < best.length) best = path;
  }
  return best;
}
