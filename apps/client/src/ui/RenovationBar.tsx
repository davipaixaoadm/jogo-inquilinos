import {
  FINISH_TYPES,
  FINISH_USE_NAMES,
  finishType,
  formatMoney,
  WORK_PRICES,
  type FinishKind,
  type FinishType,
  type FinishUse,
} from '@inquilinos/shared';
import { useState } from 'react';
import type {
  Game,
  RenovationKind,
  RenovationTool,
  RenovationUi,
  WorkTool,
} from '../game/controller';
import { DEFAULT_FLOOR, DEFAULT_WALL } from '../surfaces/art';
import { FinishPhoto } from './FinishPhoto';
import { StarRating } from './StarRating';

const KINDS: readonly RenovationKind[] = ['piso', 'parede', 'obra'];
const KIND_NAMES: Readonly<Record<RenovationKind, string>> = {
  piso: 'Piso',
  parede: 'Parede',
  obra: 'Obra',
};
/** As ferramentas da obra: o nome, a amostra (parede ou chão) e o preço por metro. */
const WORKS: readonly { id: WorkTool; name: string; photo: string; price: number }[] = [
  { id: 'levantar', name: 'Levantar', photo: DEFAULT_WALL, price: WORK_PRICES.build },
  { id: 'derrubar', name: 'Derrubar', photo: DEFAULT_FLOOR, price: WORK_PRICES.demolish },
];
const USES: readonly FinishUse[] = ['comum', 'banheiro'];
/** O que fica ao remover: a amostra do Remover. */
const BARE: Readonly<Record<FinishKind, string>> = { piso: DEFAULT_FLOOR, parede: DEFAULT_WALL };
/** Unidade do preço: m² de piso, metro de parede (um trecho da largura de um tile). */
const UNIT: Readonly<Record<FinishKind, string>> = { piso: 'm²', parede: 'm' };

/** O que a linha de dica diz sobre a ferramenta escolhida. */
function toolHint(
  kind: RenovationKind,
  tool: RenovationTool | null,
  { closed, displaced }: RenovationUi,
): string {
  // Na obra, os avisos primeiro: o cômodo fechado e os móveis no caminho.
  if (kind === 'obra' && closed) return 'Cômodo fechado: derrube uma parede dele.';
  if (kind === 'obra' && displaced > 0) {
    return displaced > 1
      ? `${displaced} móveis no caminho vão para o inventário.`
      : '1 móvel no caminho vai para o inventário.';
  }
  if (tool === null) {
    if (kind === 'obra') return 'Escolha e arraste o dedo pelas linhas entre os tiles.';
    return kind === 'piso'
      ? 'Escolha um piso e pinte o chão.'
      : 'Escolha uma parede. Toque num cômodo para vê-lo.';
  }
  if (tool.kind === 'obra') {
    return tool.id === 'levantar'
      ? 'Levantar: arraste o dedo pelas linhas entre os tiles.'
      : 'Derrubar: arraste o dedo pelas paredes de dentro.';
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
function changesText({ area, walls, removed, built, demolished }: RenovationUi): string {
  const parts = [];
  if (area > 0) parts.push(`${area} m² de piso`);
  if (walls > 0) parts.push(`${walls} m de parede`);
  if (removed > 0) parts.push(`${removed} removido${removed > 1 ? 's' : ''}`);
  if (built > 0) parts.push(`${built} m levantado${built > 1 ? 's' : ''}`);
  if (demolished > 0) parts.push(`${demolished} m derrubado${demolished > 1 ? 's' : ''}`);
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
  const { kind, tool, cost } = renovation;
  const chosen = tool && tool.kind !== 'obra' && tool.id ? finishType(tool.id) : null;
  const [use, setUse] = useState<FinishUse>(chosen?.use ?? 'comum');
  const types = Object.values(FINISH_TYPES).filter((t) => t.kind === kind && t.use === use);
  const isChosen = (id: string | null) => tool?.kind === kind && tool.id === id;

  return (
    <footer className="bottombar" aria-label="Reforma">
      <div className="renovation-head">
        <div className="chips" role="group" aria-label="Piso, parede ou obra">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => game.setRenovationKind(k)}
            >
              {KIND_NAMES[k]}
            </button>
          ))}
        </div>
        {kind !== 'obra' && (
          <div className="chips" role="group" aria-label="Comum ou de banheiro">
            {USES.map((u) => (
              <button key={u} type="button" aria-pressed={use === u} onClick={() => setUse(u)}>
                {FINISH_USE_NAMES[u]}
              </button>
            ))}
          </div>
        )}
      </div>

      {kind === 'obra' ? (
        <ul className="finish-list" aria-label="Obra">
          {WORKS.map((work) => (
            <li key={work.id}>
              <button
                type="button"
                className="finish"
                aria-pressed={isChosen(work.id)}
                aria-label={`${work.name} parede, ${formatMoney(work.price)} por m`}
                onClick={() =>
                  game.chooseFinish(isChosen(work.id) ? null : { kind: 'obra', id: work.id })
                }
              >
                <FinishPhoto name={work.photo} />
                <span className="finish-name">{work.name}</span>
                <span className="finish-price">{formatMoney(work.price)}/m</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <FinishList game={game} kind={kind} types={types} isChosen={isChosen} />
      )}

      <p className="hint">{toolHint(kind, tool, renovation)}</p>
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

/** Os acabamentos da aba (piso ou parede): o Remover e os 5 níveis, com o preço. */
function FinishList({
  game,
  kind,
  types,
  isChosen,
}: {
  game: Game;
  kind: FinishKind;
  types: readonly FinishType[];
  isChosen: (id: string | null) => boolean;
}) {
  const choose = (id: string | null) => game.chooseFinish(isChosen(id) ? null : { kind, id });
  return (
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
  );
}
