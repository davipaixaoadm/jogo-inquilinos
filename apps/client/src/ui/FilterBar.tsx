import type { FurnitureType } from '@inquilinos/shared';
import { useEffect, useRef, useState } from 'react';
import {
  NO_FILTERS,
  PLACEMENT_NAMES,
  activeFilterCount,
  activeOptions,
  filterOptions,
  toggleFilter,
  type FilterOption,
  type Filters,
  type Placement,
} from './filters';

const PLACEMENTS = Object.keys(PLACEMENT_NAMES) as Placement[];

const countLabel = (n: number) => `${n} ${n === 1 ? 'item' : 'itens'}`;

/**
 * Busca e filtros de tocar (nome, categoria, status, local e, no inventário,
 * onde está). Fechado, mostra quantos itens aparecem e os filtros marcados,
 * que saem com um toque.
 */
export function FilterBar({
  types,
  filters,
  onChange,
  shown,
  withPlacement = false,
}: {
  /** Todos os itens da lista (as opções saem deles). */
  types: readonly FurnitureType[];
  filters: Filters;
  onChange: (filters: Filters) => void;
  /** Quantos itens passam nos filtros. */
  shown: number;
  withPlacement?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  // Depois de mudar a busca ou os filtros (ou de fechar o painel), a lista
  // volta para o começo do painel: senão o primeiro item fica escondido em cima.
  useEffect(() => {
    if (!open) bar.current?.closest('.sheet')?.scrollTo({ top: 0 });
  }, [open, filters]);
  const options = filterOptions(types);
  const count = activeFilterCount(filters);
  const groups: [string, FilterOption[]][] = [
    ['Nome', options.names],
    ['Categoria', options.categories],
    ['Status', options.stars],
    ['Local', options.areas],
  ];
  if (withPlacement) {
    groups.push([
      'Onde',
      PLACEMENTS.map((value) => ({ group: 'placements', value, label: PLACEMENT_NAMES[value] })),
    ]);
  }
  const isOn = ({ group, value }: FilterOption) =>
    (filters[group] as readonly unknown[]).includes(value);
  const toggle = ({ group, value }: FilterOption) =>
    onChange(toggleFilter(filters, group, value as never));
  // Grupo com uma opção só não ajuda (a não ser que já esteja marcado).
  const visible = groups.filter(([, opts]) => opts.length > 1 || opts.some(isOn));

  return (
    <div className="filter-bar" ref={bar}>
      <div className="search-row">
        <input
          type="search"
          className="search"
          placeholder="Buscar: fogão, inox, cozinha…"
          aria-label="Buscar"
          enterKeyHint="search"
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
        />
        <button
          type="button"
          className="filter-toggle"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Filtros
          {count > 0 && <span className="badge">{count}</span>}
        </button>
      </div>

      {open ? (
        <div className="filter-panel">
          {visible.map(([label, opts]) => (
            <div key={label} className="chip-group" role="group" aria-label={label}>
              <span className="chip-label">{label}</span>
              <div className="chips wrap">
                {opts.map((option) => (
                  <button
                    key={String(option.value)}
                    type="button"
                    className={option.group === 'stars' ? 'star-chip' : undefined}
                    aria-pressed={isOn(option)}
                    onClick={() => toggle(option)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="filter-actions">
            <button
              type="button"
              disabled={count === 0}
              onClick={() => onChange({ ...NO_FILTERS, query: filters.query })}
            >
              Limpar
            </button>
            <button type="button" className="primary" onClick={() => setOpen(false)}>
              Ver {countLabel(shown)}
            </button>
          </div>
        </div>
      ) : (
        <div className="filter-summary">
          <span className="result-count">{countLabel(shown)}</span>
          {activeOptions(filters).map((option) => (
            <button
              key={`${option.group}-${String(option.value)}`}
              type="button"
              className="active-chip"
              aria-label={`Tirar o filtro ${option.label}`}
              onClick={() => toggle(option)}
            >
              {option.label} ✕
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
