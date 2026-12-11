import type { Point } from './iso';

const TAP_MAX_DISTANCE = 10;
const TAP_MAX_DURATION_MS = 600;

export interface GestureHandlers {
  /** Toque curto com um dedo, sem arrastar. */
  onTap(point: Point): void;
  /** Arrastar (um dedo, ou o meio dos dois dedos na pinça). */
  onPan(dx: number, dy: number): void;
  /** Pinça ou roda do mouse: multiplica o zoom por `factor` em torno de `center`. */
  onZoom(center: Point, factor: number): void;
}

interface Tracked {
  start: Point;
  last: Point;
  startTime: number;
}

/**
 * Interpreta os ponteiros (dedos ou mouse) em toque, arrastar e pinça.
 * Não depende do DOM, para dar para testar. Pontos em px CSS do elemento.
 */
export class GestureTracker {
  private readonly pointers = new Map<number, Tracked>();
  /** Já virou arrastar ou pinça: soltar não conta como toque. */
  private gestureStarted = false;
  private pinch: { distance: number; center: Point } | null = null;

  constructor(private readonly handlers: GestureHandlers) {}

  down(id: number, point: Point, time: number): void {
    this.pointers.set(id, { start: point, last: point, startTime: time });
    if (this.pointers.size === 1) {
      this.gestureStarted = false;
    } else {
      this.gestureStarted = true;
      this.pinch = this.measurePinch();
    }
  }

  move(id: number, point: Point): void {
    const pointer = this.pointers.get(id);
    if (!pointer) return;

    if (this.pointers.size === 1) {
      if (!this.gestureStarted) {
        if (distance(point, pointer.start) <= TAP_MAX_DISTANCE) return;
        // Começa a arrastar a partir de onde o dedo encostou: o chão acompanha o dedo.
        this.gestureStarted = true;
        pointer.last = pointer.start;
      }
      this.handlers.onPan(point.x - pointer.last.x, point.y - pointer.last.y);
      pointer.last = point;
      return;
    }

    pointer.last = point;
    const next = this.measurePinch();
    if (!next || !this.pinch) return;
    // Primeiro leva o ponto entre os dedos junto com eles, depois dá zoom em volta dele.
    this.handlers.onPan(next.center.x - this.pinch.center.x, next.center.y - this.pinch.center.y);
    if (this.pinch.distance > 0) {
      this.handlers.onZoom(next.center, next.distance / this.pinch.distance);
    }
    this.pinch = next;
  }

  up(id: number, point: Point, time: number): void {
    const pointer = this.pointers.get(id);
    if (!pointer) return;
    this.pointers.delete(id);
    const isTap =
      !this.gestureStarted &&
      this.pointers.size === 0 &&
      distance(point, pointer.start) <= TAP_MAX_DISTANCE &&
      time - pointer.startTime <= TAP_MAX_DURATION_MS;
    if (isTap) this.handlers.onTap(point);
    this.afterRelease();
  }

  cancel(id: number): void {
    this.pointers.delete(id);
    this.afterRelease();
  }

  private afterRelease(): void {
    // Saiu um dedo da pinça: o que ficou continua arrastando, sem pulo.
    this.pinch = this.pointers.size >= 2 ? this.measurePinch() : null;
  }

  private measurePinch(): { distance: number; center: Point } | null {
    const [a, b] = this.pointers.values();
    if (!a || !b) return null;
    return {
      distance: distance(a.last, b.last),
      center: { x: (a.last.x + b.last.x) / 2, y: (a.last.y + b.last.y) / 2 },
    };
  }
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Liga o GestureTracker aos eventos de ponteiro e da roda do mouse do elemento. */
export function listenGestures(element: HTMLElement, handlers: GestureHandlers): () => void {
  const tracker = new GestureTracker(handlers);
  const local = (e: { clientX: number; clientY: number }): Point => {
    const rect = element.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Continua recebendo o movimento mesmo se o dedo sair do elemento.
    element.setPointerCapture?.(e.pointerId);
    tracker.down(e.pointerId, local(e), e.timeStamp);
  };
  const move = (e: PointerEvent) => tracker.move(e.pointerId, local(e));
  const up = (e: PointerEvent) => tracker.up(e.pointerId, local(e), e.timeStamp);
  const cancel = (e: PointerEvent) => tracker.cancel(e.pointerId);
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    handlers.onZoom(local(e), Math.exp(-e.deltaY * 0.0015));
  };
  // Safari no iPhone: evita o zoom da página por cima do jogo.
  const blockGesture = (e: Event) => e.preventDefault();

  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', cancel);
  element.addEventListener('wheel', wheel, { passive: false });
  element.addEventListener('gesturestart', blockGesture);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', move);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', cancel);
    element.removeEventListener('wheel', wheel);
    element.removeEventListener('gesturestart', blockGesture);
  };
}
