import { simplePath, type Tile } from '@inquilinos/shared';
import type { Point } from './iso';

/**
 * Movimento do avatar tile a tile, estilo Habbo.
 * Um passo (reto ou diagonal) leva sempre o mesmo tempo.
 * Se um novo destino chega no meio de um passo, o passo termina e o
 * caminho novo parte do tile seguinte.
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

  /** Tile onde o avatar vai parar. */
  get destination(): Tile {
    return this.queue.at(-1) ?? this.to ?? this.from;
  }

  walkTo(destination: Tile): void {
    this.queue = simplePath(this.to ?? this.from, destination);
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
