import { distance, type PointerTarget } from '../game/gestures';
import type { Point } from '../game/iso';

export interface DrawHandlers {
  onStrokeStart(point: Point): void;
  onStrokeMove(point: Point): void;
  onStrokeEnd(): void;
  /** Um segundo dedo encostou durante o traço: o traço tem que ser desfeito. */
  onStrokeCancel(): void;
  onPan(dx: number, dy: number): void;
  onZoom(center: Point, factor: number): void;
}

/**
 * Gestos do editor: um dedo desenha (ou arrasta, com a ferramenta Mão),
 * dois dedos arrastam e fazem pinça. Não depende do DOM, para dar para testar.
 */
export class DrawTracker implements PointerTarget {
  private readonly pointers = new Map<number, Point>();
  private mode: 'idle' | 'stroke' | 'pan' | 'pinch' = 'idle';
  private pinch: { distance: number; center: Point } | null = null;

  constructor(
    private readonly handlers: DrawHandlers,
    /** Um dedo arrasta em vez de desenhar (ferramenta Mão). */
    private readonly oneFingerPans: () => boolean = () => false,
  ) {}

  down(id: number, point: Point): void {
    this.pointers.set(id, point);
    if (this.pointers.size === 1) {
      if (this.oneFingerPans()) {
        this.mode = 'pan';
      } else {
        this.mode = 'stroke';
        this.handlers.onStrokeStart(point);
      }
      return;
    }
    if (this.mode === 'stroke') this.handlers.onStrokeCancel();
    this.mode = 'pinch';
    this.pinch = this.measurePinch();
  }

  move(id: number, point: Point): void {
    const last = this.pointers.get(id);
    if (!last) return;
    this.pointers.set(id, point);

    if (this.mode === 'stroke') {
      this.handlers.onStrokeMove(point);
    } else if (this.mode === 'pan' || (this.mode === 'pinch' && this.pointers.size === 1)) {
      this.handlers.onPan(point.x - last.x, point.y - last.y);
    } else if (this.mode === 'pinch') {
      const next = this.measurePinch();
      if (!next || !this.pinch) return;
      this.handlers.onPan(next.center.x - this.pinch.center.x, next.center.y - this.pinch.center.y);
      if (this.pinch.distance > 0) {
        this.handlers.onZoom(next.center, next.distance / this.pinch.distance);
      }
      this.pinch = next;
    }
  }

  up(id: number): void {
    this.release(id, false);
  }

  cancel(id: number): void {
    this.release(id, true);
  }

  private release(id: number, cancelled: boolean): void {
    if (!this.pointers.delete(id)) return;
    if (this.mode === 'stroke') {
      if (cancelled) this.handlers.onStrokeCancel();
      else this.handlers.onStrokeEnd();
      this.mode = 'idle';
    }
    if (this.pointers.size === 0) this.mode = 'idle';
    this.pinch = this.pointers.size >= 2 ? this.measurePinch() : null;
  }

  private measurePinch(): { distance: number; center: Point } | null {
    const [a, b] = this.pointers.values();
    if (!a || !b) return null;
    return { distance: distance(a, b), center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  }
}
