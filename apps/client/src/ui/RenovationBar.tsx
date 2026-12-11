import {
  FINISH_TYPES,
  FINISH_USE_NAMES,
  finishType,
  formatMoney,
  type FinishKind,
  type FinishUse,
} from '@inquilinos/shared';
import { useState } from 'react';
import type { Game, RenovationTool, RenovationUi } from '../game/controller';
import { DEFAULT_FLOOR, DEFAULT_WALL } from '../surfaces/art';
import { FinishPhoto } from './FinishPhoto';
import { StarRating } from './StarRating';

const KINDS: readonly FinishKind[] = ['piso', 'parede'];
const KIND_NAMES: Readonly<Record<FinishKind, string>> = { piso: 'Piso', parede: 'Parede' };
const USES: readonly FinishUse[] = ['comum', 'banheiro'];
/** O que fica ao remover: a amostra do Remover. */
const BARE: Readonly<Record<FinishKind, string>> = { piso: DEFAULT_FLOOR, parede: DEFAULT_WALL };
/** Unidade do preço: m² de piso, metro de parede (um trecho da largura de um tile). */
const UNIT: Readonly<Record<FinishKind, string>> = { piso: 'm²', parede: 'm' };

/** O que a linha de dica diz sobre a ferramenta escolhida. */
function toolHint(kind: FinishKind, tool: RenovationTool | null): string {
  if (tool === null) {
    return kind === 'piso'
      ? 'Escolha um piso e pinte o chão.'
      : 'Escolha uma parede e pinte as paredes.';
  }
  if (tool.id === null) {
    return tool.kind === 'piso'
      ? 'Remover: o chão volta ao cimento (não devolve dinheiro).'
      : 'Remover: a parede volta ao reboco (não devolve dinheiro).';
  }
  const { name, description } = finishType(tool.id);
  return `${name} · ${description}`;
}

/** O que muda na reforma até agora, sem o custo. */
function changesText({ area, walls, removed }: RenovationUi): string {
  const parts = [];
  if (area > 0) parts.push(`${area} m² de piso`);
  if (walls > 0) parts.push(`${walls} m de parede`);
  if (removed > 0) parts.push(`${removed} removido${removed > 1 ? 's' : ''}`);
  return parts.length > 0 ? parts.join(' · ') : 'Nada mudou ainda';
}

/**
 * Barra de baixo na reforma: piso ou parede, comum ou de banheiro, as amostras
 * (do mais simples ao melhor, com o preço), o orçamento até agora, e cancelar
 * ou concluir. Só cobra ao concluir.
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
  const { tool, cost } = renovation;
  const chosen = tool?.id ? finishType(tool.id) : null;
  const [kind, setKind] = useState<FinishKind>(tool?.kind ?? 'piso');
  const [use, setUse] = useState<FinishUse>(chosen?.use ?? 'comum');
  const types = Object.values(FINISH_TYPES).filter((t) => t.kind === kind && t.use === use);
  const isChosen = (id: string | null) => tool?.kind === kind && tool.id === id;
  const choose = (id: string | null) => game.chooseFinish(isChosen(id) ? null : { kind, id });
  const switchKind = (next: FinishKind) => {
    setKind(next);
    // A ferramenta do outro tipo sairia pintando o que não aparece nas amostras.
    if (tool && tool.kind !== next) game.chooseFinish(null);
  };

  return (
    <footer className="bottombar" aria-label="Reforma">
      <div className="renovation-head">
        <div className="chips" role="group" aria-label="Piso ou parede">
          {KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => switchKind(k)}>
              {KIND_NAMES[k]}
            </button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Comum ou de banheiro">
          {USES.map((u) => (
            <button key={u} type="button" aria-pressed={use === u} onClick={() => setUse(u)}>
              {FINISH_USE_NAMES[u]}
            </button>
          ))}
        </div>
      </div>

      <ul className="finish-list" aria-label={kind === 'piso' ? 'Pisos' : 'Paredes'}>
        <li>
          <button
            type="button"
            className="finish"
            aria-pressed={isChosen(null)}
            onClick={() => choose(null)}
          >
            <FinishPhoto name={BARE[kind]} />
            <span className="finish-name">Remover</span>
            <span className="finish-price">grátis</span>
          </button>
        </li>
        {types.map((type) => (
          <li key={type.id}>
            <button
              type="button"
              className="finish"
              aria-pressed={isChosen(type.id)}
              aria-label={`${type.name} ${type.stars} estrelas, ${formatMoney(type.price)} por ${UNIT[kind]}`}
              onClick={() => choose(type.id)}
            >
              <FinishPhoto name={type.id} />
              <StarRating stars={type.stars} />
              <span className="finish-price">
                {formatMoney(type.price)}/{UNIT[kind]}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <p className="hint">{toolHint(kind, tool)}</p>
      <p className="budget" aria-label="Orçamento">
        <span className="budget-changes">{changesText(renovation)}</span>
        <span className={cost > money ? 'budget-cost over' : 'budget-cost'}>
          {formatMoney(cost)}
        </span>
      </p>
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
