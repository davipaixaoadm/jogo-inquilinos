import { formatMoney, sellPrice } from '@inquilinos/shared';
import { useEffect, useState } from 'react';
import type { InventoryItem } from '../game/controller';
import { FilterBar } from './FilterBar';
import { NO_FILTERS, matchesFilters } from './filters';
import { ItemCard } from './ItemCard';
import { Sheet } from './Sheet';

/** Tempo para confirmar a venda antes do botão voltar ao normal. */
const CONFIRM_MS = 4000;

/** Inventário: os móveis do jogador, na sala ou guardados. Colocar e vender. */
export function InventorySheet({
  money,
  inventory,
  onPlace,
  onSell,
  onOpenShop,
  onClose,
}: {
  money: number;
  inventory: readonly InventoryItem[];
  onPlace: (id: string) => void;
  onSell: (id: string) => void;
  onOpenShop: () => void;
  onClose: () => void;
}) {
  const [filters, setFilters] = useState(NO_FILTERS);
  /** Item que espera o segundo toque para vender. */
  const [confirming, setConfirming] = useState<string | null>(null);
  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(null), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [confirming]);

  const shown = inventory.filter((item) =>
    matchesFilters(item.type, filters, item.placed ? 'sala' : 'guardado'),
  );

  return (
    <Sheet title="Inventário" subtitle={`Seu dinheiro: ${formatMoney(money)}`} onClose={onClose}>
      {inventory.length === 0 ? (
        <div className="empty">
          <p className="note">Você não tem nenhum móvel. Compre na loja.</p>
          <button type="button" className="primary" onClick={onOpenShop}>
            Abrir a loja
          </button>
        </div>
      ) : (
        <>
          <FilterBar
            types={inventory.map((item) => item.type)}
            filters={filters}
            onChange={setFilters}
            shown={shown.length}
            withPlacement
          />
          {shown.length === 0 ? (
            <p className="note">Nenhum móvel com essa busca.</p>
          ) : (
            <ul className="item-list">
              {shown.map((item) => {
                const value = sellPrice(item.paid);
                return (
                  <ItemCard
                    key={item.id}
                    type={item.type}
                    note={
                      <>
                        <span className={item.placed ? 'tag in-room' : 'tag'}>
                          {item.placed ? 'Na sala' : 'Guardado'}
                        </span>{' '}
                        Pagou {formatMoney(item.paid)}
                      </>
                    }
                  >
                    {confirming === item.id ? (
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          setConfirming(null);
                          onSell(item.id);
                        }}
                      >
                        Confirmar: + {formatMoney(value)}
                      </button>
                    ) : (
                      <button type="button" onClick={() => setConfirming(item.id)}>
                        Vender {formatMoney(value)}
                      </button>
                    )}
                    {!item.placed && (
                      <button type="button" className="primary" onClick={() => onPlace(item.id)}>
                        Colocar
                      </button>
                    )}
                  </ItemCard>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Sheet>
  );
}
