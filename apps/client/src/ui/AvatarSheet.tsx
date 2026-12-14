import { useMemo, useState, type ReactNode } from 'react';
import {
  AVATAR_ART,
  BODIES,
  composeAvatar,
  type AvatarBody,
  type ColorKind,
  type GarmentSlot,
  type Look,
  type Worn,
} from '../avatar/compose';
import { garmentsFor, idsOf, isBare, isHatless } from '../avatar/look';
import type { Facing } from '../avatar/motion';
import { AvatarCanvas, type AvatarCrop } from './AvatarCanvas';
import { Sheet } from './Sheet';

type Tab = 'corpo' | 'cabelo' | 'chapeu' | GarmentSlot;
const TABS: readonly { id: Tab; name: string }[] = [
  { id: 'corpo', name: 'Corpo' },
  { id: 'cabelo', name: 'Cabelo' },
  { id: 'chapeu', name: 'Chapéu' },
  { id: 'top', name: 'Cima' },
  { id: 'bottom', name: 'Baixo' },
  { id: 'shoes', name: 'Pés' },
];
/** O visual com a peça trocada numa parte do corpo (ou o chapéu). */
const dressed = (look: Look, slot: GarmentSlot | 'hat', change: Partial<Worn>): Look => ({
  ...look,
  [slot]: { ...look[slot], ...change },
});
const BODY_NAMES: Readonly<Record<AvatarBody, string>> = { homem: 'Homem', mulher: 'Mulher' };
/** Girar a prévia: as 4 direções, de frente para a direita em diante. */
const TURNS: readonly Facing[] = [
  { view: 'frente', mirrored: false },
  { view: 'frente', mirrored: true },
  { view: 'costas', mirrored: true },
  { view: 'costas', mirrored: false },
];
/** Tamanho da prévia e das miniaturas (px da tela por px da arte). */
const PREVIEW_SCALE = 4;
const THUMB_SCALE = 3;
/** Recorte das miniaturas: a parte do corpo da peça (linhas da arte). */
const CROPS: Readonly<Record<'cabelo' | 'chapeu' | GarmentSlot, AvatarCrop>> = {
  cabelo: { top: 2, rows: 14 },
  chapeu: { top: 2, rows: 14 },
  top: { top: 14, rows: 14 },
  bottom: { top: 20, rows: 14 },
  shoes: { top: 20, rows: 14 },
};

/** Tela de visual: corpo, pele, cabelo, chapéu e roupa do avatar. Grátis; muda na hora. */
export function AvatarSheet({
  look,
  onChange,
  onClose,
}: {
  look: Look;
  onChange: (look: Look) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>('corpo');
  const [turn, setTurn] = useState(0);
  const facing = TURNS[turn]!;
  const preview = useMemo(() => composeAvatar(look, facing.view, 'parado'), [look, facing.view]);

  return (
    <Sheet title="Visual" subtitle="Grátis por enquanto" onClose={onClose}>
      <div className="avatar-stage">
        <AvatarCanvas image={preview} scale={PREVIEW_SCALE} mirrored={facing.mirrored} />
        <button
          type="button"
          className="avatar-turn"
          onClick={() => setTurn((turn + 1) % TURNS.length)}
        >
          Girar
        </button>
      </div>

      <div className="chips avatar-tabs" role="tablist" aria-label="Parte do visual">
        {TABS.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="avatar-options">
        {tab === 'corpo' && (
          <>
            <OptionGroup label="Corpo">
              <div className="chips wrap">
                {BODIES.map((body) => (
                  <button
                    key={body}
                    type="button"
                    aria-pressed={look.body === body}
                    onClick={() => onChange({ ...look, body })}
                  >
                    {BODY_NAMES[body]}
                  </button>
                ))}
              </div>
            </OptionGroup>
            <Colors
              label="Pele"
              kind="pele"
              value={look.skin}
              onPick={(skin) => onChange({ ...look, skin })}
            />
          </>
        )}

        {tab === 'cabelo' && (
          <>
            <OptionGroup label="Estilo">
              <Thumbs
                ids={idsOf(AVATAR_ART.hair)}
                value={look.hair}
                name={(id) => AVATAR_ART.hair[id]!.name}
                wear={(hair) => ({ ...look, hair })}
                crop={CROPS.cabelo}
                onPick={(hair) => onChange({ ...look, hair })}
              />
            </OptionGroup>
            {look.hair !== 'careca' && (
              <Colors
                label="Cor"
                kind="cabelo"
                value={look.hairColor}
                onPick={(hairColor) => onChange({ ...look, hairColor })}
              />
            )}
          </>
        )}

        {tab === 'chapeu' && (
          <>
            <OptionGroup label="Modelo">
              <Thumbs
                ids={idsOf(AVATAR_ART.hats)}
                value={look.hat.id}
                name={(id) => AVATAR_ART.hats[id]!.name}
                wear={(id) => dressed(look, 'hat', { id })}
                crop={CROPS.chapeu}
                onPick={(id) => onChange(dressed(look, 'hat', { id }))}
              />
            </OptionGroup>
            {!isHatless(look.hat.id) && (
              <Colors
                label="Cor"
                kind="roupa"
                value={look.hat.color}
                onPick={(color) => onChange(dressed(look, 'hat', { color }))}
              />
            )}
          </>
        )}

        {(tab === 'top' || tab === 'bottom' || tab === 'shoes') && (
          <>
            <OptionGroup label="Modelo">
              <Thumbs
                ids={garmentsFor(tab)}
                value={look[tab].id}
                name={(id) => AVATAR_ART.garments[id]!.name}
                wear={(id) => dressed(look, tab, { id })}
                crop={CROPS[tab]}
                onPick={(id) => onChange(dressed(look, tab, { id }))}
              />
            </OptionGroup>
            {!isBare(look[tab].id) && (
              <Colors
                label="Cor"
                kind="roupa"
                value={look[tab].color}
                onPick={(color) => onChange(dressed(look, tab, { color }))}
              />
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}

function OptionGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="chip-group">
      <span className="chip-label">{label}</span>
      {children}
    </div>
  );
}

/** Escolha com miniatura: o avatar com cada opção, recortado na parte do corpo dela. */
function Thumbs({
  ids,
  value,
  name,
  wear,
  crop,
  onPick,
}: {
  ids: readonly string[];
  value: string;
  name: (id: string) => string;
  wear: (id: string) => Look;
  crop: AvatarCrop;
  onPick: (id: string) => void;
}) {
  return (
    <div className="avatar-thumbs">
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          aria-label={name(id)}
          onClick={() => onPick(id)}
        >
          <AvatarCanvas
            image={composeAvatar(wear(id), 'frente', 'parado')}
            scale={THUMB_SCALE}
            crop={crop}
          />
          <span>{name(id)}</span>
        </button>
      ))}
    </div>
  );
}

/** Amostras de cor (o tom do meio), com o nome para o leitor de tela. */
function Colors({
  label,
  kind,
  value,
  onPick,
}: {
  label: string;
  kind: ColorKind;
  value: string;
  onPick: (id: string) => void;
}) {
  const colors = AVATAR_ART.ramps[kind];
  return (
    <OptionGroup label={label}>
      <div className="avatar-colors">
        {idsOf(colors).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            aria-label={`${label}: ${colors[id]!.name}`}
            title={colors[id]!.name}
            style={{ background: colors[id]!.tones[1] }}
            onClick={() => onPick(id)}
          />
        ))}
      </div>
    </OptionGroup>
  );
}
