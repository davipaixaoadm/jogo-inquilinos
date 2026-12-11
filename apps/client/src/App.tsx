import { useEffect, useRef, useState } from 'react';
import { startGame } from './game/controller';
import type { CreateView } from './game/engines/types';

/** Os dois motores em teste na fase 0. Cada um vira um arquivo separado no build. */
const ENGINES = {
  phaser: {
    label: 'Phaser',
    load: (): Promise<CreateView> =>
      import('./game/engines/phaser').then((m) => m.createPhaserView),
  },
  pixi: {
    label: 'PixiJS',
    load: (): Promise<CreateView> => import('./game/engines/pixi').then((m) => m.createPixiView),
  },
} as const;

type EngineId = keyof typeof ENGINES;

function engineFromUrl(): EngineId {
  const value = new URLSearchParams(window.location.search).get('motor');
  return value === 'pixi' ? 'pixi' : 'phaser';
}

export function App() {
  const [engine, setEngine] = useState<EngineId>(engineFromUrl);
  const [fps, setFps] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let cancelled = false;
    let stop: (() => void) | null = null;

    ENGINES[engine]
      .load()
      .then((createView) => startGame(stage, createView, (stats) => setFps(stats.fps)))
      .then((stopGame) => {
        if (cancelled) stopGame();
        else stop = stopGame;
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });

    return () => {
      cancelled = true;
      stop?.();
    };
  }, [engine]);

  const choose = (id: EngineId) => {
    if (id === engine) return;
    setFps(null);
    setError(null);
    setEngine(id);
    // Guarda a escolha no link (?motor=pixi). Alguns iframes não deixam mudar a URL.
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('motor', id);
      window.history.replaceState(null, '', url);
    } catch {
      // sem problema: a troca de motor continua funcionando
    }
  };

  return (
    <div className="app">
      <header className="topbar">
        <span className="title">Protótipo · fase 0</span>
        <span className="fps">{fps === null ? '…' : `${fps} fps`}</span>
      </header>

      <div className="stage" ref={stageRef} key={engine} />

      {error && <p className="error">Erro ao iniciar: {error}</p>}

      <footer className="bottombar">
        <p className="hint">Toque no piso para andar</p>
        <div className="switch" role="group" aria-label="Motor da cena">
          {(Object.keys(ENGINES) as EngineId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={id === engine ? 'active' : undefined}
              aria-pressed={id === engine}
              onClick={() => choose(id)}
            >
              {ENGINES[id].label}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}
