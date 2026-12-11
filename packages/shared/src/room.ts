/** Posição de um tile na grade da sala (inteiros, a partir de 0). */
export interface Tile {
  x: number;
  y: number;
}

/** Sala retangular. `width` cresce no eixo x e `depth` no eixo y. */
export interface Room {
  width: number;
  depth: number;
}

export function createRoom(width: number, depth: number): Room {
  if (!Number.isInteger(width) || !Number.isInteger(depth) || width < 1 || depth < 1) {
    throw new Error(`Sala inválida: ${width}×${depth}`);
  }
  return { width, depth };
}

/** O tile existe dentro da sala? O servidor usa a mesma regra para validar `move`. */
export function isInsideRoom(room: Room, tile: Tile): boolean {
  return (
    Number.isInteger(tile.x) &&
    Number.isInteger(tile.y) &&
    tile.x >= 0 &&
    tile.y >= 0 &&
    tile.x < room.width &&
    tile.y < room.depth
  );
}

export function sameTile(a: Tile, b: Tile): boolean {
  return a.x === b.x && a.y === b.y;
}
