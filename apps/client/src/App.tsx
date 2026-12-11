import type { Stars } from '@inquilinos/shared';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { startGame, type Game } from './game/controller';
import { createPixiView } from './game/engines/pixi';
import { Sheet } from './ui/Sheet';

export function App() {
  const [fps, setFps] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let cancelled = false;
    let running: Game | null = null;

    startGame(stage, createPixiView, (stats) => setFps(stats.fps))
      .then((started) => {
        if (cancelled) {
          started.destroy();
          return;
        }
        running = started;
        setGame(started);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });

    return () => {
      cancelled = true;
      running?.destroy();
      setGame(null);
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

      {game ? (
        <GameControls game={game} />
      ) : (
        <footer className="bottombar">
          <p className="hint">Carregando…</p>
          <div className="actions">
            <a href="./editor.html">Editor de móveis</a>
          </div>
        </footer>
      )}
    </div>
  );
}

/** Barra de baixo: normal (móveis guardados, editor) ou mexendo num móvel. */
function GameControls({ game }: { game: Game }) {
  const state = useSyncExternalStore(game.subscribe, game.getState);
  const [storeOpen, setStoreOpen] = useState(false);
  const { selected, stored, message } = state;

  return (
    <>
      {message && (
        <p className="toast" role="status">
          {message}
        </p>
      )}

      {selected ? (
        <footer className="bottombar" aria-label={`Mexendo: ${selected.name}`}>
          <p className="hint">
            {selected.name} <StarRating stars={selected.stars} /> · arraste para mudar de lugar
          </p>
          <div className="actions">
            <button type="button" onClick={game.rotateSelected}>
              Girar
            </button>
            <button type="button" onClick={game.storeSelected}>
              Guardar
            </button>
            <button type="button" className="primary" onClick={game.deselect}>
              Pronto
            </button>
          </div>
        </footer>
      ) : (
        <footer className="bottombar">
          <p className="hint">Toque para andar · segure um móvel para mexer</p>
          <div className="actions">
            <button type="button" onClick={() => setStoreOpen(true)}>
              Móveis ({stored.length})
            </button>
            <a href="./editor.html">Editor de móveis</a>
          </div>
        </footer>
      )}

      {storeOpen && (
        <Sheet title="Móveis guardados" onClose={() => setStoreOpen(false)}>
          {stored.length === 0 ? (
            <p className="note">
              Nenhum móvel guardado. Para guardar, toque e segure um móvel da sala e use
              &quot;Guardar&quot;.
            </p>
          ) : (
            <ul className="stored-list">
              {stored.map((item) => (
                <li key={item.id}>
                  <span className="stored-name">
                    {item.name}
                    <StarRating stars={item.stars} />
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStoreOpen(false);
                      game.placeStored(item.id);
                    }}
                  >
                    Colocar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}
    </>
  );
}

/** Estrelas de qualidade: as que tem acesas, as que faltam apagadas. */
function StarRating({ stars }: { stars: Stars }) {
  return (
    <span className="stars" role="img" aria-label={`${stars} de 5 estrelas`}>
      {'★'.repeat(stars)}
      <span className="stars-off">{'★'.repeat(5 - stars)}</span>
    </span>
  );
}
