import { AREA_NAMES, CATEGORY_NAMES, matchesSearch, type FurnitureArea } from '@inquilinos/shared';
import { useState } from 'react';
import type { FurnitureLabel } from '../game/controller';
import { Sheet } from './Sheet';
import { StarRating } from './StarRating';

const AREAS = Object.keys(AREA_NAMES) as FurnitureArea[];

/** Móveis guardados, com busca (nome, descrição, categoria, local) e filtro por local. */
export function StoredSheet({
  stored,
  onPlace,
  onClose,
}: {
  stored: FurnitureLabel[];
  onPlace: (id: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [area, setArea] = useState<FurnitureArea | null>(null);
  // Só os locais que têm algum móvel guardado.
  const areas = AREAS.filter((a) => stored.some((item) => item.type.area === a));
  const shown = stored.filter(
    ({ type }) => (area === null || type.area === area) && matchesSearch(type, query),
  );

  return (
    <Sheet title="Móveis guardados" onClose={onClose}>
      {stored.length === 0 ? (
        <p className="note">
          Nenhum móvel guardado. Para guardar, toque e segure um móvel da sala e use
          &quot;Guardar&quot;.
        </p>
      ) : (
        <>
          <div className="stored-filters">
            <input
              type="search"
              className="search"
              placeholder="Buscar: fogão, cozinha, inox…"
              aria-label="Buscar móvel"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {areas.length > 1 && (
              <div className="chips" role="group" aria-label="Local">
                <button type="button" aria-pressed={area === null} onClick={() => setArea(null)}>
                  Todos
                </button>
                {areas.map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={area === a}
                    onClick={() => setArea(area === a ? null : a)}
                  >
                    {AREA_NAMES[a]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {shown.length === 0 ? (
            <p className="note">Nenhum móvel guardado com essa busca.</p>
          ) : (
            <ul className="stored-list">
              {shown.map(({ id, type }) => (
                <li key={id}>
                  <div className="stored-info">
                    <span className="stored-name">
                      {type.name} <StarRating stars={type.stars} />
                    </span>
                    <span className="stored-desc">{type.description}</span>
                    <span className="stored-meta">
                      {AREA_NAMES[type.area]} · {CATEGORY_NAMES[type.category]} · Fabricante{' '}
                      {type.manufacturer}
                    </span>
                  </div>
                  <button type="button" onClick={() => onPlace(id)}>
                    Colocar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Sheet>
  );
}
