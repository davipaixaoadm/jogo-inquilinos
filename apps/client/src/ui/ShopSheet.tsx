import { FURNITURE_TYPES, formatMoney, searchRank } from '@inquilinos/shared';
import { useState } from 'react';
import type { InventoryItem } from '../game/controller';
import { FilterBar } from './FilterBar';
import { NO_FILTERS, matchesFilters } from './filters';
import { ItemCard } from './ItemCard';
import { Sheet } from './Sheet';

const CATALOG = Object.values(FURNITURE_TYPES);

/** Loja: o catálogo inteiro, com preço e botão de comprar. */
export function ShopSheet({
  money,
  inventory,
  onBuy,
  onClose,
}: {
  money: number;
  inventory: readonly InventoryItem[];
  onBuy: (typeId: string) => void;
  onClose: () => void;
}) {
  const [filters, setFilters] = useState(NO_FILTERS);
  // Quem tem a busca no nome vem primeiro ("porta" mostra as portas antes dos guarda-roupas).
  const shown = CATALOG.filter((type) => matchesFilters(type, filters)).sort(
    (a, b) => searchRank(a, filters.query) - searchRank(b, filters.query),
  );
  const owned = (typeId: string) => inventory.filter((item) => item.type.id === typeId).length;

  return (
    <Sheet title="Loja" subtitle={`Seu dinheiro: ${formatMoney(money)}`} onClose={onClose}>
      <FilterBar types={CATALOG} filters={filters} onChange={setFilters} shown={shown.length} />
      {shown.length === 0 ? (
        <p className="note">Nenhum item com essa busca.</p>
      ) : (
        <ul className="item-list">
          {shown.map((type) => {
            const count = owned(type.id);
            return (
              <ItemCard
                key={type.id}
                type={type}
                note={count > 0 ? `Você tem ${count}` : undefined}
              >
                <span className="price">{formatMoney(type.price)}</span>
                <button
                  type="button"
                  className="primary"
                  disabled={type.price > money}
                  onClick={() => onBuy(type.id)}
                >
                  {type.price > money ? 'Sem dinheiro' : 'Comprar'}
                </button>
              </ItemCard>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
