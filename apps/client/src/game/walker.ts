import type { Tile } from '@inquilinos/shared';
import type { Point } from './iso';

/**
 * Movimento do avatar tile a tile, estilo Habbo.
 * Um passo (reto ou diagonal) leva sempre o mesmo tempo.
 * Se um caminho novo chega no meio de um passo, o passo termina e o
 * caminho novo parte do tile seguinte (`pathStart`).
 */
export class Walker {
  private from: Tile;
  private to: Tile | null = null;
  private queue: Tile[] = [];
  private progress = 0;

  constructor(
    start: Tile,
    private readonly tilesPerSecond = 3,
  ) {
    this.from = { ...start };
  }

  /** Posição em coordenadas de tile, com frações durante o passo. */
  get position(): Point {
    if (!this.to) return { ...this.from };
    return {
      x: this.from.x + (this.to.x - this.from.x) * this.progress,
      y: this.from.y + (this.to.y - this.from.y) * this.progress,
    };
  }

  get isWalking(): boolean {
    return this.to !== null;
  }

  /** Direção do passo atual em tiles (do tile de onde saiu para o próximo), ou null parado. */
  get heading(): Tile | null {
    return this.to ? { x: this.to.x - this.from.x, y: this.to.y - this.from.y } : null;
  }

  /** Tile onde o avatar vai parar. */
  get destination(): Tile {
    return this.queue.at(-1) ?? this.to ?? this.from;
  }

  /** Tile de onde um caminho novo tem que partir: o próximo, se estiver no meio de um passo. */
  get pathStart(): Tile {
    return this.to ?? this.from;
  }

  /**
   * Os tiles do passo atual e do próximo, em ordem: de onde saiu, para onde
   * vai e o seguinte (parado, só o tile onde está). As portas olham isto.
   */
  get nextSteps(): Tile[] {
    return [this.from, ...(this.to ? [this.to] : []), ...this.queue.slice(0, this.to ? 1 : 0)];
  }

  /** Segue um caminho que começa em `pathStart` (sem incluí-lo), como o de `findPath`. */
  follow(path: Tile[]): void {
    this.queue = [...path];
    if (!this.to) this.nextStep();
  }

  update(dtMs: number): void {
    let remaining = (Math.max(dtMs, 0) / 1000) * this.tilesPerSecond;
    while (remaining > 0 && this.to) {
      const left = 1 - this.progress;
      if (remaining < left) {
        this.progress += remaining;
        return;
      }
      remaining -= left;
      this.from = this.to;
      this.nextStep();
    }
  }

  private nextStep(): void {
    this.to = this.queue.shift() ?? null;
    this.progress = 0;
  }
}
