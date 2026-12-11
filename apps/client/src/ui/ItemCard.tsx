import { AREA_NAMES, CATEGORY_NAMES, type FurnitureType } from '@inquilinos/shared';
import type { ReactNode } from 'react';
import { ItemPhoto } from './ItemPhoto';
import { StarRating } from './StarRating';

/** Item na loja ou no inventário: foto, nome, estrelas, descrição e ações. */
export function ItemCard({
  type,
  note,
  children,
}: {
  type: FurnitureType;
  /** Linha a mais antes das ações (quanto pagou, quantos tem...). */
  note?: ReactNode;
  /** Ações: preço e botões. */
  children: ReactNode;
}) {
  return (
    <li className="item-card">
      <ItemPhoto typeId={type.id} />
      <div className="item-info">
        <span className="item-name">
          {type.name} <StarRating stars={type.stars} />
        </span>
        <span className="item-desc">{type.description}</span>
        <span className="item-meta">
          {AREA_NAMES[type.area]} · {CATEGORY_NAMES[type.category]} · Fabricante {type.manufacturer}
        </span>
        {note && <span className="item-note">{note}</span>}
        <div className="item-actions">{children}</div>
      </div>
    </li>
  );
}
