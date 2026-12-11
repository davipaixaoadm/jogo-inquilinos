import { describe, expect, it } from 'vitest';
import { GestureTracker, type GestureHandlers } from './gestures';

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
