import type { Point } from './iso';

const MAX_DISTANCE = 10;
const MAX_DURATION_MS = 600;

/**
 * Detecta um toque curto (sem arrastar e com um dedo só) no elemento.
 * Chama `onTap` com o ponto em px CSS relativo ao elemento.
 * Fica separado do motor para a câmera (arrastar e pinça) entrar na fase 1.
 */
export function listenTaps(element: HTMLElement, onTap: (point: Point) => void): () => void {
  const pointers = new Map<number, { x: number; y: number; time: number }>();
  let multiTouch = false;

  const down = (e: PointerEvent) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, time: e.timeStamp });
    if (pointers.size > 1) multiTouch = true;
  };

  const up = (e: PointerEvent) => {
    const start = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    const wasMultiTouch = multiTouch;
    if (pointers.size === 0) multiTouch = false;
    if (!start || wasMultiTouch) return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (moved > MAX_DISTANCE || e.timeStamp - start.time > MAX_DURATION_MS) return;
    const rect = element.getBoundingClientRect();
    onTap({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const cancel = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) multiTouch = false;
  };

  element.addEventListener('pointerdown', down);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', cancel);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', cancel);
  };
}
