import type { Point } from './iso';

const TAP_MAX_DISTANCE = 10;
const TAP_MAX_DURATION_MS = 600;
export const LONG_PRESS_MS = 450;

export interface GestureHandlers {
  /** Toque curto com um dedo, sem arrastar. */
  onTap(point: Point): void;
  /** Arrastar (um dedo, ou o meio dos dois dedos na pinça). */
  onPan(dx: number, dy: number): void;
  /** Pinça ou roda do mouse: multiplica o zoom por `factor` em torno de `center`. */
  onZoom(center: Point, factor: number): void;
  /**
   * Um dedo encostou. Devolve true para arrastar um objeto (o móvel selecionado)
   * em vez da câmera: o movimento vai para `onDrag`, e os outros dedos são ignorados.
   * Devolve 'paint' para pintar (a reforma): também vai para `onDrag`, mas um segundo
   * dedo desfaz o traço (`onDragEnd(null)`) e vira pinça.
   */
  onPress?(point: Point): boolean | 'paint';
  /** Um dedo ficou parado por `LONG_PRESS_MS`. Devolve true para passar a arrastar um objeto. */
  onLongPress?(point: Point): boolean;
  onDrag?(point: Point): void;
  /** Soltou o objeto. `null` se o arrastar foi interrompido (o navegador cancelou). */
  onDragEnd?(point: Point | null): void;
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
export class GestureTracker implements PointerTarget {
  private readonly pointers = new Map<number, Tracked>();
  /** Já virou arrastar ou pinça: soltar não conta como toque. */
  private gestureStarted = false;
  private pinch: { distance: number; center: Point } | null = null;
  /** Dedo que está arrastando um objeto. Os outros dedos são ignorados até soltar. */
  private dragId: number | null = null;
  /** O arrastar é uma pincelada: um segundo dedo cancela e vira pinça. */
  private paintDrag = false;
  private longPressTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly handlers: GestureHandlers) {}

  down(id: number, point: Point, time: number): void {
    this.pointers.set(id, { start: point, last: point, startTime: time });
    if (this.dragId !== null) {
      if (!this.paintDrag) return;
      // Segundo dedo na pincelada: desfaz o traço e passa a mover a câmera.
      this.dragId = null;
      this.paintDrag = false;
      this.handlers.onDragEnd?.(null);
    }
    if (this.pointers.size === 1) {
      this.gestureStarted = false;
      const press = this.handlers.onPress?.(point) ?? false;
      if (press) {
        this.startDrag(id);
        this.paintDrag = press === 'paint';
        return;
      }
      if (this.handlers.onLongPress) {
        this.longPressTimer = setTimeout(() => this.longPress(id), LONG_PRESS_MS);
      }
    } else {
      this.clearLongPress();
      this.gestureStarted = true;
      this.pinch = this.measurePinch();
    }
  }

  move(id: number, point: Point): void {
    const pointer = this.pointers.get(id);
    if (!pointer) return;

    if (this.dragId !== null) {
      pointer.last = point;
      if (id === this.dragId) this.handlers.onDrag?.(point);
      return;
    }

    if (this.pointers.size === 1) {
      if (!this.gestureStarted) {
        pointer.last = point;
        if (distance(point, pointer.start) <= TAP_MAX_DISTANCE) return;
        // Começa a arrastar a partir de onde o dedo encostou: o chão acompanha o dedo.
        this.clearLongPress();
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
    this.clearLongPress();
    if (id === this.dragId) {
      this.dragId = null;
      this.paintDrag = false;
      this.handlers.onDragEnd?.(point);
      this.afterRelease();
      return;
    }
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
    this.clearLongPress();
    if (id === this.dragId) {
      this.dragId = null;
      this.paintDrag = false;
      this.handlers.onDragEnd?.(null);
    }
    this.afterRelease();
  }

  /** Para o temporizador do toque longo (ao desmontar). */
  dispose(): void {
    this.clearLongPress();
  }

  private longPress(id: number): void {
    this.longPressTimer = null;
    const pointer = this.pointers.get(id);
    if (!pointer || this.pointers.size !== 1 || this.gestureStarted) return;
    if (this.handlers.onLongPress?.(pointer.last)) this.startDrag(id);
  }

  private startDrag(id: number): void {
    this.dragId = id;
    // Soltar depois não conta como toque.
    this.gestureStarted = true;
  }

  private clearLongPress(): void {
    if (this.longPressTimer === null) return;
    clearTimeout(this.longPressTimer);
    this.longPressTimer = null;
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

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Quem recebe os ponteiros já em px CSS do elemento. */
export interface PointerTarget {
  down(id: number, point: Point, time: number): void;
  move(id: number, point: Point): void;
  up(id: number, point: Point, time: number): void;
  cancel(id: number): void;
}

/**
 * Liga um PointerTarget aos eventos de ponteiro do elemento, e a roda do mouse a `onWheelZoom`.
 * Usado pelo jogo e pelo editor de móveis.
 */
export function bindPointerEvents(
  element: HTMLElement,
  target: PointerTarget,
  onWheelZoom: (center: Point, factor: number) => void,
): () => void {
  const local = (e: { clientX: number; clientY: number }): Point => {
    const rect = element.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Continua recebendo o movimento mesmo se o dedo sair do elemento.
    element.setPointerCapture?.(e.pointerId);
    target.down(e.pointerId, local(e), e.timeStamp);
  };
  const move = (e: PointerEvent) => target.move(e.pointerId, local(e));
  const up = (e: PointerEvent) => target.up(e.pointerId, local(e), e.timeStamp);
  const cancel = (e: PointerEvent) => target.cancel(e.pointerId);
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    onWheelZoom(local(e), Math.exp(-e.deltaY * 0.0015));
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

/**
 * Gestos do jogo: toque anda, um dedo arrasta a câmera, dois dedos fazem pinça,
 * toque longo pega um móvel.
 */
export function listenGestures(element: HTMLElement, handlers: GestureHandlers): () => void {
  const tracker = new GestureTracker(handlers);
  const unbind = bindPointerEvents(element, tracker, handlers.onZoom);
  return () => {
    unbind();
    tracker.dispose();
  };
}
