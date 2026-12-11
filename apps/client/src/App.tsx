import { useEffect, useRef, useState } from 'react';
import { startGame } from './game/controller';
import { createPixiView } from './game/engines/pixi';

export function App() {
  const [fps, setFps] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let cancelled = false;
    let stop: (() => void) | null = null;

    startGame(stage, createPixiView, (stats) => setFps(stats.fps))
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
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <span className="title">Protótipo · fase 1</span>
        <span className="fps">{fps === null ? '…' : `${fps} fps`}</span>
      </header>

      <div className="stage" ref={stageRef} />

      {error && <p className="error">Erro ao iniciar: {error}</p>}

      <footer className="bottombar">
        <p className="hint">Toque para andar · arraste ou use a pinça</p>
        <a className="editor-link" href="./editor.html">
          Editor de móveis
        </a>
      </footer>
    </div>
  );
}
