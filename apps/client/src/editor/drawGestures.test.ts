import { describe, expect, it } from 'vitest';
import { DrawTracker } from './drawGestures';

function setup(hand = false) {
  const events: string[] = [];
  const tracker = new DrawTracker(
    {
      onStrokeStart: (p) => events.push(`start ${p.x},${p.y}`),
      onStrokeMove: (p) => events.push(`move ${p.x},${p.y}`),
      onStrokeEnd: () => events.push('end'),
      onStrokeCancel: () => events.push('cancel'),
      onPan: (dx, dy) => events.push(`pan ${dx},${dy}`),
      onZoom: (_c, f) => events.push(`zoom ${f.toFixed(2)}`),
    },
    () => hand,
  );
  return { tracker, events };
}

describe('DrawTracker', () => {
  it('um dedo desenha', () => {
    const { tracker, events } = setup();
    tracker.down(1, { x: 1, y: 1 });
    tracker.move(1, { x: 5, y: 1 });
    tracker.up(1);
    expect(events).toEqual(['start 1,1', 'move 5,1', 'end']);
  });

  it('segundo dedo desfaz o traço e vira pinça', () => {
    const { tracker, events } = setup();
    tracker.down(1, { x: 100, y: 100 });
    tracker.down(2, { x: 200, y: 100 });
    tracker.move(2, { x: 300, y: 100 });
    tracker.up(1);
    tracker.up(2);
    expect(events).toEqual(['start 100,100', 'cancel', 'pan 50,0', 'zoom 2.00']);
  });

  it('depois da pinça, o dedo que sobra arrasta e não desenha', () => {
    const { tracker, events } = setup();
    tracker.down(1, { x: 0, y: 0 });
    tracker.down(2, { x: 10, y: 0 });
    tracker.up(2);
    tracker.move(1, { x: 5, y: 5 });
    tracker.up(1);
    expect(events).toEqual(['start 0,0', 'cancel', 'pan 5,5']);
  });

  it('com a ferramenta Mão, um dedo arrasta', () => {
    const { tracker, events } = setup(true);
    tracker.down(1, { x: 0, y: 0 });
    tracker.move(1, { x: 3, y: 4 });
    tracker.up(1);
    expect(events).toEqual(['pan 3,4']);
  });

  it('o navegador cancelar o toque desfaz o traço', () => {
    const { tracker, events } = setup();
    tracker.down(1, { x: 0, y: 0 });
    tracker.cancel(1);
    expect(events).toEqual(['start 0,0', 'cancel']);
  });
});
