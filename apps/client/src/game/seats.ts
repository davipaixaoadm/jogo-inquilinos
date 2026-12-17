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
import type { DepthBox } from './depth';
import { tileToWorld, type Point } from './iso';

/**
 * Sentar (ver docs/GDD.md, "Avatar"): tocar numa cadeira ou num sofá leva o
 * avatar até o assento, e ele senta virado para a frente do móvel.
 */

/** O avatar sentado (ou indo sentar): o móvel, o tile dele e a direção do móvel. */
export interface SeatSpot {
  id: string;
  tile: Tile;
  direction: Direction;
}

/** Dá para sentar neste móvel (cadeira e sofá no chão). */
export function isSeat(item: PlacedFurniture): boolean {
  return item.on === undefined && furnitureType(item.type).seat;
}

/**
 * Para onde o assento olha, em tiles: o encosto fica atrás e a frente aponta
 * para +y na direção 0 (como foi desenhado), +x na 1, −y na 2 e −x na 3.
 */
export function seatFacing(direction: Direction): Tile {
  return [
    { x: 0, y: 1 },
    { x: 1, y: 0 },
    { x: 0, y: -1 },
    { x: -1, y: 0 },
  ][direction]!;
}

/** Por onde o avatar entra no assento, em ordem de preferência: a frente, os lados e por trás. */
function entries(seat: Tile, direction: Direction): Tile[][] {
  const { x: fx, y: fy } = seatFacing(direction);
  const at = (dx: number, dy: number) => ({ x: seat.x + dx, y: seat.y + dy });
  return [[at(fx, fy)], [at(fy, fx), at(-fy, -fx)], [at(-fx, -fy)]];
}

/**
 * Caminho para sentar no tile `seat`: entra pela frente; com a frente ocupada
 * (a cadeira encostada na mesa), pelo lado mais perto; por último, por trás.
 * Devolve os tiles a percorrer com o do assento no fim, `[]` se já está nele
 * e null se não dá para chegar.
 */
export function pathToSeat(
  from: Tile,
  seat: Tile,
  direction: Direction,
  isWalkable: IsWalkable,
  canStep: CanStep,
): Tile[] | null {
  if (sameTile(from, seat)) return [];
  for (const group of entries(seat, direction)) {
    let best: Tile[] | null = null;
    for (const entry of group) {
      if (!isWalkable(entry) || !canStep(entry, seat)) continue;
      const path = findPath(from, entry, isWalkable, canStep);
      if (path && (!best || path.length < best.length)) best = path;
    }
    if (best) return [...best, seat];
  }
  return null;
}

/** Para onde o avatar levanta: o primeiro tile livre na mesma ordem (a frente primeiro). */
export function seatExit(
  seat: Tile,
  direction: Direction,
  isWalkable: IsWalkable,
  canStep: CanStep,
): Tile | null {
  for (const group of entries(seat, direction)) {
    const exit = group.find((tile) => isWalkable(tile) && canStep(seat, tile));
    if (exit) return exit;
  }
  return null;
}

/**
 * O tile do assento mais perto do toque (o sofá tem 2 lugares): compara com o
 * ponto do assento de cada tile, `lift` px de mundo acima do piso.
 */
export function seatTileNear(item: PlacedFurniture, world: Point, lift: number): Tile {
  const distance = (tile: Tile) => {
    const center = tileToWorld(tile);
    return (center.x - world.x) ** 2 + (center.y - lift - world.y) ** 2;
  };
  return occupiedTiles(item).reduce((a, b) => (distance(b) < distance(a) ? b : a));
}

/**
 * Caixa do avatar sentado, para a ordem de desenho: a borda do tile do
 * assento que fica do lado da câmera, no eixo para onde ele olha. Assim ele
 * fica sempre na frente do móvel em que senta, e o jogo desenha de novo por
 * cima dele o que fica na frente (`SEAT_COVER_ID`: o braço de perto; de
 * costas, o encosto). O que está na frente do assento (a mesa) continua na
 * frente do avatar, e o que está do outro lado, atrás.
 */
export function seatedBox(tile: Tile, direction: Direction): DepthBox {
  const side = seatFacing(direction).x !== 0;
  return {
    minX: side ? tile.x + 0.5 : tile.x - 0.5,
    maxX: tile.x + 0.5,
    minY: side ? tile.y - 0.5 : tile.y + 0.5,
    maxY: tile.y + 0.5,
  };
}

/**
 * De costas para a câmera (direções 2 e 3): o encosto tampa as costas, e as
 * canelas ficam do outro lado do assento (desenhadas antes dele).
 */
export function facesAway(direction: Direction): boolean {
  return direction >= 2;
}

/**
 * Id, na ordem de desenho, do pedaço do assento que fica na frente do avatar
 * sentado (o braço de perto; de costas, o encosto), desenhado logo depois dele.
 */
export const SEAT_COVER_ID = 'avatar-encosto';
