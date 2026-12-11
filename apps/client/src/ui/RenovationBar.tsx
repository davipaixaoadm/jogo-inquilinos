import {
  FINISH_TYPES,
  FINISH_USE_NAMES,
  finishType,
  formatMoney,
  type FinishUse,
} from '@inquilinos/shared';
import { useState } from 'react';
import { REMOVE_FINISH, type Game, type RenovationUi } from '../game/controller';
import { DEFAULT_FLOOR } from '../surfaces/art';
import { FinishPhoto } from './FinishPhoto';
import { StarRating } from './StarRating';

const USES: readonly FinishUse[] = ['comum', 'banheiro'];

/** O que a linha de dica diz sobre a ferramenta escolhida. */
function toolHint(tool: string | null): string {
  if (tool === null) return 'Escolha um piso e pinte o chão.';
  if (tool === REMOVE_FINISH) return 'Remover: o chão volta ao cimento (não devolve dinheiro).';
  const { name, description } = finishType(tool);
  return `${name} · ${description}`;
}

/**
 * Barra de baixo na reforma: o orçamento até agora, os pisos para escolher
 * (comum ou de banheiro, do mais simples ao melhor, preço por m²), e
 * cancelar ou concluir. Só cobra ao concluir.
 */
export function RenovationBar({
  game,
  renovation,
  money,
}: {
  game: Game;
  renovation: RenovationUi;
  money: number;
}) {
  const { tool, area, cost, removed } = renovation;
  const chosen = tool && tool !== REMOVE_FINISH ? finishType(tool) : null;
  const [use, setUse] = useState<FinishUse>(chosen?.use ?? 'comum');
  const types = Object.values(FINISH_TYPES).filter((t) => t.kind === 'piso' && t.use === use);
  const choose = (id: string) => game.chooseFinish(tool === id ? null : id);

  return (
    <footer className="bottombar" aria-label="Reforma">
      <div className="renovation-head">
        <div className="chips" role="group" aria-label="Tipo de piso">
          {USES.map((u) => (
            <button key={u} type="button" aria-pressed={use === u} onClick={() => setUse(u)}>
              {FINISH_USE_NAMES[u]}
            </button>
          ))}
        </div>
        <p className="budget" aria-label="Orçamento">
          {area} m² ·{' '}
          <span className={cost > money ? 'budget-cost over' : 'budget-cost'}>
            {formatMoney(cost)}
          </span>
          {removed > 0 && <span className="budget-removed"> · −{removed} m²</span>}
        </p>
      </div>

      <ul className="finish-list" aria-label="Pisos">
        <li>
          <button
            type="button"
            className="finish"
            aria-pressed={tool === REMOVE_FINISH}
            onClick={() => choose(REMOVE_FINISH)}
          >
            <FinishPhoto name={DEFAULT_FLOOR} />
            <span className="finish-name">Remover</span>
            <span className="finish-price">grátis</span>
          </button>
        </li>
        {types.map((type) => (
          <li key={type.id}>
            <button
              type="button"
              className="finish"
              aria-pressed={tool === type.id}
              aria-label={`${type.name} ${type.stars} estrelas, ${formatMoney(type.price)} por m²`}
              onClick={() => choose(type.id)}
            >
              <FinishPhoto name={type.id} />
              <StarRating stars={type.stars} />
              <span className="finish-price">{formatMoney(type.price)}/m²</span>
            </button>
          </li>
        ))}
      </ul>

      <p className="hint">{toolHint(tool)}</p>
      <div className="actions">
        <button type="button" onClick={game.cancelRenovation}>
          Cancelar
        </button>
        <button type="button" className="primary" onClick={game.finishRenovation}>
          Concluir
        </button>
      </div>
    </footer>
  );
}
