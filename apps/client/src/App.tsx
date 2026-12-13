import { formatMoney } from '@inquilinos/shared';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { startGame, type Game } from './game/controller';
import { createPixiView } from './game/engines/pixi';
import { AvatarSheet } from './ui/AvatarSheet';
import { InventorySheet } from './ui/InventorySheet';
import { RenovationBar } from './ui/RenovationBar';
import { ShopSheet } from './ui/ShopSheet';
import { StarRating } from './ui/StarRating';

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
        {game ? <Money game={game} /> : <span className="money">…</span>}
        <span className="fps">{fps === null ? '…' : `${fps} fps`}</span>
      </header>

      <div className="stage" ref={stageRef} />

      {error && <p className="error">Erro ao iniciar: {error}</p>}

      {game ? (
        <GameControls game={game} />
      ) : (
        <footer className="bottombar">
          <p className="hint">Carregando…</p>
        </footer>
      )}
    </div>
  );
}

/** Dinheiro do jogador, no alto da tela. */
function Money({ game }: { game: Game }) {
  const { money } = useSyncExternalStore(game.subscribe, game.getState);
  return (
    <span className="money" aria-label="Seu dinheiro">
      {formatMoney(money)}
    </span>
  );
}

/** Barra de baixo: normal (loja, inventário, reforma, visual), mexendo num móvel ou na reforma. */
function GameControls({ game }: { game: Game }) {
  const state = useSyncExternalStore(game.subscribe, game.getState);
  const [sheet, setSheet] = useState<'loja' | 'inventario' | 'visual' | null>(null);
  const { selected, inventory, money, message, renovation, look } = state;

  return (
    <>
      {message && (
        <p className="toast" role="status">
          {message}
        </p>
      )}

      {renovation ? (
        <RenovationBar game={game} renovation={renovation} money={money} />
      ) : selected ? (
        <footer className="bottombar" aria-label={`Mexendo: ${selected.type.name}`}>
          <p className="hint">
            <StarRating stars={selected.type.stars} /> {selected.type.name} ·{' '}
            {selected.type.description}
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
            <button type="button" onClick={() => setSheet('loja')}>
              Loja
            </button>
            <button
              type="button"
              aria-label={`Inventário (${inventory.length})`}
              onClick={() => setSheet('inventario')}
            >
              Inventário
              {inventory.length > 0 && <span className="badge">{inventory.length}</span>}
            </button>
            <button type="button" onClick={game.startRenovation}>
              Reforma
            </button>
            <button type="button" onClick={() => setSheet('visual')}>
              Visual
            </button>
          </div>
        </footer>
      )}

      {sheet === 'loja' && (
        <ShopSheet
          money={money}
          inventory={inventory}
          onBuy={game.buy}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'inventario' && (
        <InventorySheet
          money={money}
          inventory={inventory}
          onSell={game.sell}
          onOpenShop={() => setSheet('loja')}
          onClose={() => setSheet(null)}
          onPlace={(id) => {
            setSheet(null);
            game.placeStored(id);
          }}
        />
      )}
      {sheet === 'visual' && (
        <AvatarSheet look={look} onChange={game.setLook} onClose={() => setSheet(null)} />
      )}
    </>
  );
}
