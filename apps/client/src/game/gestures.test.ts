import { afterEach, describe, expect, it, vi } from 'vitest';
import { GestureTracker, LONG_PRESS_MS, type GestureHandlers } from './gestures';
import type { Point } from './iso';

function setup() {
  const events: string[] = [];
  let panX = 0;
  let panY = 0;
  let zoom = 1;
  const handlers: GestureHandlers = {
    onTap: (p) => events.push(`tap ${p.x},${p.y}`),
    onPan: (dx, dy) => {
      panX += dx;
      panY += dy;
    },
    onZoom: (_center, factor) => {
      zoom *= factor;
    },
  };
  const tracker = new GestureTracker(handlers);
  return { tracker, events, pan: () => ({ x: panX, y: panY }), zoom: () => zoom };
}

describe('GestureTracker', () => {
  it('toque curto parado vira tap', () => {
    const { tracker, events, pan } = setup();
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.move(1, { x: 53, y: 52 });
    tracker.up(1, { x: 53, y: 52 }, 150);
    expect(events).toEqual(['tap 53,52']);
    expect(pan()).toEqual({ x: 0, y: 0 });
  });

  it('toque longo não vira tap', () => {
    const { tracker, events } = setup();
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.up(1, { x: 50, y: 50 }, 900);
    expect(events).toEqual([]);
  });

  it('arrastar move tudo o que o dedo andou, sem tap', () => {
    const { tracker, events, pan } = setup();
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.move(1, { x: 55, y: 50 }); // ainda dentro da tolerância do tap
    tracker.move(1, { x: 80, y: 60 });
    tracker.move(1, { x: 100, y: 70 });
    tracker.up(1, { x: 100, y: 70 }, 300);
    expect(events).toEqual([]);
    expect(pan()).toEqual({ x: 50, y: 20 });
  });

  it('pinça abrindo os dedos dá zoom e não vira tap', () => {
    const { tracker, events, zoom } = setup();
    tracker.down(1, { x: 100, y: 100 }, 0);
    tracker.down(2, { x: 200, y: 100 }, 10);
    tracker.move(2, { x: 300, y: 100 });
    tracker.move(1, { x: 0, y: 100 });
    tracker.up(1, { x: 0, y: 100 }, 200);
    tracker.up(2, { x: 300, y: 100 }, 210);
    expect(zoom()).toBeCloseTo(3); // de 100 px para 300 px entre os dedos
    expect(events).toEqual([]);
  });

  it('pinça arrastando os dois dedos juntos move a câmera', () => {
    const { tracker, pan, zoom } = setup();
    tracker.down(1, { x: 100, y: 100 }, 0);
    tracker.down(2, { x: 200, y: 100 }, 0);
    tracker.move(1, { x: 100, y: 150 });
    tracker.move(2, { x: 200, y: 150 });
    expect(pan()).toEqual({ x: 0, y: 50 });
    expect(zoom()).toBeCloseTo(1);
  });

  it('soltar um dedo da pinça continua arrastando com o outro, sem pulo', () => {
    const { tracker, events, pan } = setup();
    tracker.down(1, { x: 100, y: 100 }, 0);
    tracker.down(2, { x: 200, y: 100 }, 0);
    tracker.up(2, { x: 200, y: 100 }, 100);
    tracker.move(1, { x: 120, y: 100 });
    tracker.up(1, { x: 120, y: 100 }, 200);
    expect(pan()).toEqual({ x: 20, y: 0 });
    expect(events).toEqual([]);
  });

  it('ignora movimento de ponteiro que não encostou (mouse passando por cima)', () => {
    const { tracker, pan } = setup();
    tracker.move(7, { x: 10, y: 10 });
    expect(pan()).toEqual({ x: 0, y: 0 });
  });
});

/** Gestos com objeto: `grab` diz se o ponto pega um objeto. */
function setupDrag(grab: { press?: boolean | 'paint'; long?: boolean }) {
  const events: string[] = [];
  let panX = 0;
  const handlers: GestureHandlers = {
    onTap: (p) => events.push(`tap ${p.x},${p.y}`),
    onPan: (dx) => {
      panX += dx;
    },
    onZoom: () => events.push('zoom'),
    onPress: (p: Point) => {
      events.push(`press ${p.x},${p.y}`);
      return grab.press ?? false;
    },
    onLongPress: (p: Point) => {
      events.push(`long ${p.x},${p.y}`);
      return grab.long ?? false;
    },
    onDrag: (p) => events.push(`drag ${p.x},${p.y}`),
    onDragEnd: (p) => events.push(p ? `end ${p.x},${p.y}` : 'end cancelado'),
  };
  return { tracker: new GestureTracker(handlers), events, pan: () => panX };
}

describe('GestureTracker com objetos', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('toque longo parado pega o objeto e o dedo passa a arrastar ele', () => {
    vi.useFakeTimers();
    const { tracker, events, pan } = setupDrag({ long: true });
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.move(1, { x: 52, y: 50 });
    vi.advanceTimersByTime(LONG_PRESS_MS);
    tracker.move(1, { x: 90, y: 60 });
    tracker.up(1, { x: 90, y: 60 }, 1000);
    expect(events).toEqual(['press 50,50', 'long 52,50', 'drag 90,60', 'end 90,60']);
    expect(pan()).toBe(0);
  });

  it('toque longo fora de objeto não muda nada: arrastar depois move a câmera', () => {
    vi.useFakeTimers();
    const { tracker, events, pan } = setupDrag({ long: false });
    tracker.down(1, { x: 50, y: 50 }, 0);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    tracker.move(1, { x: 80, y: 50 });
    tracker.up(1, { x: 80, y: 50 }, 1000);
    expect(events).toEqual(['press 50,50', 'long 50,50']);
    expect(pan()).toBe(30);
  });

  it('arrastar antes do tempo cancela o toque longo', () => {
    vi.useFakeTimers();
    const { tracker, events, pan } = setupDrag({ long: true });
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.move(1, { x: 80, y: 50 });
    vi.advanceTimersByTime(LONG_PRESS_MS * 2);
    tracker.up(1, { x: 80, y: 50 }, 1000);
    expect(events).toEqual(['press 50,50']);
    expect(pan()).toBe(30);
  });

  it('segundo dedo antes do tempo vira pinça, sem toque longo', () => {
    vi.useFakeTimers();
    const { tracker, events } = setupDrag({ long: true });
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.down(2, { x: 150, y: 50 }, 100);
    vi.advanceTimersByTime(LONG_PRESS_MS * 2);
    expect(events).toEqual(['press 50,50']);
  });

  it('encostar no objeto selecionado já arrasta, e outros dedos são ignorados', () => {
    const { tracker, events, pan } = setupDrag({ press: true });
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.move(1, { x: 55, y: 50 });
    tracker.down(2, { x: 150, y: 50 }, 50);
    tracker.move(2, { x: 190, y: 50 });
    tracker.up(2, { x: 190, y: 50 }, 80);
    tracker.up(1, { x: 55, y: 50 }, 100);
    expect(events).toEqual(['press 50,50', 'drag 55,50', 'end 55,50']);
    expect(pan()).toBe(0);
  });

  it('cancelar o ponteiro avisa que o arrastar foi interrompido', () => {
    const { tracker, events } = setupDrag({ press: true });
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.cancel(1);
    expect(events).toEqual(['press 50,50', 'end cancelado']);
  });

  it('pincelada: um dedo pinta, e um segundo dedo desfaz o traço e vira pinça', () => {
    const { tracker, events, pan } = setupDrag({ press: 'paint' });
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.move(1, { x: 60, y: 50 });
    tracker.down(2, { x: 150, y: 50 }, 50);
    tracker.move(2, { x: 170, y: 50 });
    tracker.up(2, { x: 170, y: 50 }, 80);
    tracker.move(1, { x: 70, y: 50 });
    tracker.up(1, { x: 70, y: 50 }, 100);
    expect(events).toEqual(['press 50,50', 'drag 60,50', 'end cancelado', 'zoom']);
    // O meio dos dedos andou 10 px na pinça, e o dedo que ficou mais 10 px.
    expect(pan()).toBe(20);
  });

  it('pincelada curta (só tocar) termina normalmente, sem virar toque', () => {
    const { tracker, events } = setupDrag({ press: 'paint' });
    tracker.down(1, { x: 50, y: 50 }, 0);
    tracker.up(1, { x: 50, y: 50 }, 40);
    expect(events).toEqual(['press 50,50', 'end 50,50']);
  });
});
