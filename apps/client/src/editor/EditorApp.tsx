import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PALETTE } from '../art/palette';
import { MAX_FOOTPRINT, MAX_HEIGHT, type Sprite } from '../art/sprite';
import { renderPreview, renderSprite } from './canvasView';
import type { EditorController, ImportState, Side, Tool } from './controller';
import { MAX_TOLERANCE, type RgbaImage } from './importImage';
import { Sheet } from '../ui/Sheet';

/** A altura anda de 4 em 4 px: ela só define a caixa-guia; o desenho pode ser mais baixo. */
const HEIGHT_STEP = 4;

const TOOLS: { id: Tool; label: string }[] = [
  { id: 'pencil', label: 'Lápis' },
  { id: 'eraser', label: 'Borracha' },
  { id: 'fill', label: 'Balde' },
  { id: 'picker', label: 'Pegar' },
  { id: 'hand', label: 'Mão' },
];

const SIDES: { id: Side; label: string }[] = [
  { id: 'front', label: 'Frente' },
  { id: 'back', label: 'Costas' },
];

type SheetId = 'colors' | 'sprite' | null;

export function EditorApp({ controller }: { controller: EditorController }) {
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  const { sprite, tool, color, side } = state;
  const stageRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [sheet, setSheet] = useState<SheetId>(null);

  useEffect(() => controller.attach(stageRef.current!), [controller]);

  useEffect(() => {
    if (previewRef.current) renderPreview(sprite, previewRef.current, sprite.width <= 64 ? 2 : 1);
  }, [state, sprite]);

  // Atalhos no computador; no celular os botões fazem o mesmo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).tagName === 'INPUT') return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) controller.undo();
      else if (key === 'y' || (key === 'z' && e.shiftKey)) controller.redo();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [controller]);

  return (
    <div className="editor">
      <header className="ed-top">
        <a className="ed-button" href="./">
          Jogo
        </a>
        <button type="button" className="ed-title" onClick={() => setSheet('sprite')}>
          <span className="ed-name">{sprite.name}</span>
          <span className="ed-size">
            {sprite.footprint.width}×{sprite.footprint.depth} · {sprite.height} px
          </span>
        </button>
        <button
          type="button"
          className="ed-button ed-icon"
          aria-label="Desfazer"
          disabled={!state.canUndo || state.importing !== null}
          onClick={() => controller.undo()}
        >
          <ArrowIcon flip={false} />
        </button>
        <button
          type="button"
          className="ed-button ed-icon"
          aria-label="Refazer"
          disabled={!state.canRedo || state.importing !== null}
          onClick={() => controller.redo()}
        >
          <ArrowIcon flip />
        </button>
      </header>

      <div className="ed-stage-wrap">
        <div className="ed-stage" ref={stageRef}>
          <canvas className="ed-preview" ref={previewRef} aria-label="Prévia no tamanho do jogo" />
        </div>
        {/* Fora do .ed-stage: tocar aqui não pode virar traço no desenho. */}
        <div className="ed-sides" role="group" aria-label="Lado do móvel">
          {SIDES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === side}
              disabled={state.importing !== null}
              onClick={() => controller.setSide(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        {side === 'back' && state.backBlank && !state.importing && (
          <div className="ed-stage-note" role="status">
            <p>Costas em branco: no jogo, este móvel gira só em 2 posições.</p>
            <button type="button" onClick={() => controller.copyFrontToBack()}>
              Copiar a frente
            </button>
          </div>
        )}
      </div>

      {state.importing ? (
        <ImportPanel controller={controller} importing={state.importing} />
      ) : (
        <footer className="ed-tools" role="toolbar" aria-label="Ferramentas">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={t.id === tool ? 'active' : undefined}
              aria-pressed={t.id === tool}
              onClick={() => controller.setTool(t.id)}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            className="ed-color"
            aria-label="Escolher cor"
            style={{ background: PALETTE[color - 1] }}
            onClick={() => setSheet('colors')}
          />
        </footer>
      )}

      {sheet === 'colors' && (
        <Sheet title="Cores" onClose={() => setSheet(null)}>
          <div className="ed-palette">
            {PALETTE.map((hex, i) => (
              <button
                key={hex}
                type="button"
                aria-label={`Cor ${i + 1}`}
                aria-pressed={color === i + 1}
                className={color === i + 1 ? 'active' : undefined}
                style={{ background: hex }}
                onClick={() => {
                  controller.setColor(i + 1);
                  setSheet(null);
                }}
              />
            ))}
          </div>
        </Sheet>
      )}

      {sheet === 'sprite' && (
        <Sheet title="Móvel" onClose={() => setSheet(null)}>
          <SpritePanel
            controller={controller}
            sprite={sprite}
            side={side}
            backBlank={state.backBlank}
            onImport={() => setSheet(null)}
          />
        </Sheet>
      )}
    </div>
  );
}

function SpritePanel({
  controller,
  sprite,
  side,
  backBlank,
  onImport,
}: {
  controller: EditorController;
  /** Desenho do lado aberto. */
  sprite: Sprite;
  side: Side;
  backBlank: boolean;
  /** Chamado quando a importação começa, para fechar o painel e mostrar o desenho. */
  onImport: () => void;
}) {
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);

  const importImage = async (file: File) => {
    try {
      controller.startImport(await readImage(file));
      onImport();
    } catch {
      setMessage('Não deu para abrir essa imagem.');
    }
  };
  const { footprint, height } = sprite;

  const openFile = async (file: File) => {
    try {
      controller.open(JSON.parse(await file.text()));
      setMessage('Arquivo aberto.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Não deu para abrir o arquivo.');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(controller.exportJson());
      setMessage('Arquivo copiado. Cole na conversa com o Claude.');
    } catch {
      setMessage('O navegador não deixou copiar. Use "Baixar arquivo".');
    }
  };

  const downloadPng = () => {
    const scale = 8;
    const image = document.createElement('canvas');
    renderSprite(sprite, image);
    const big = document.createElement('canvas');
    big.width = sprite.width * scale;
    big.height = sprite.rows * scale;
    const ctx = big.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, big.width, big.height);
    const suffix = side === 'back' ? '-costas' : '';
    big.toBlob((blob) => blob && download(`${fileName(sprite.name)}${suffix}.png`, blob));
  };

  return (
    <div className="ed-form">
      <label className="ed-field">
        <span>Nome</span>
        <input
          type="text"
          value={sprite.name}
          maxLength={40}
          onChange={(e) => controller.rename(e.target.value)}
        />
      </label>

      <Stepper
        label="Tiles no eixo x (lado direito)"
        value={footprint.width}
        min={1}
        max={MAX_FOOTPRINT}
        onChange={(width) => controller.resize({ ...footprint, width }, height)}
      />
      <Stepper
        label="Tiles no eixo y (lado esquerdo)"
        value={footprint.depth}
        min={1}
        max={MAX_FOOTPRINT}
        onChange={(depth) => controller.resize({ ...footprint, depth }, height)}
      />
      <Stepper
        label="Altura acima do piso (px)"
        value={height}
        min={0}
        max={MAX_HEIGHT}
        step={HEIGHT_STEP}
        onChange={(h) => controller.resize(footprint, h)}
      />
      <p className="ed-note">
        Imagem de {sprite.width}×{sprite.rows} px. Mudar o tamanho muda frente e costas e mantém o
        desenho preso no canto de trás do piso; o que sobrar fora se perde (dá para desfazer).
      </p>
      <p className="ed-note">
        {backBlank
          ? 'Sem desenho de costas: no jogo, o móvel gira só em 2 posições (frente e frente girada).'
          : 'Com desenho de costas: no jogo, o móvel gira nas 4 posições.'}
      </p>

      <button type="button" className="ed-primary" onClick={() => imageRef.current?.click()}>
        Importar imagem de base
      </button>
      <input
        ref={imageRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void importImage(file);
          e.target.value = '';
        }}
      />

      <div className="ed-actions">
        <button type="button" onClick={() => controller.newSprite()}>
          Começar do zero
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}>
          Abrir arquivo
        </button>
        <button
          type="button"
          onClick={() =>
            download(
              `${fileName(sprite.name)}.json`,
              new Blob([controller.exportJson()], { type: 'application/json' }),
            )
          }
        >
          Baixar arquivo
        </button>
        <button type="button" onClick={copy}>
          Copiar arquivo
        </button>
        <button type="button" onClick={downloadPng}>
          {side === 'back' ? 'Baixar imagem das costas' : 'Baixar imagem'}
        </button>
        {!backBlank && (
          <button type="button" onClick={() => controller.clearBack()}>
            Apagar as costas
          </button>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void openFile(file);
          e.target.value = '';
        }}
      />
      {message && (
        <p className="ed-message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

function ImportPanel({
  controller,
  importing,
}: {
  controller: EditorController;
  importing: ImportState;
}) {
  const { tolerance, found, mirrored } = importing;
  return (
    <footer className="ed-import" aria-label="Ajustar imagem de base">
      <p className="ed-note">
        {found
          ? 'A imagem virou pixels da paleta. Ajuste o encaixe e use; depois é só limpar.'
          : 'Não achei o móvel: o fundo tomou a imagem toda. Diminua o fundo apagado.'}
      </p>
      <div className="ed-import-row">
        <span>Tamanho</span>
        <div>
          <button
            type="button"
            aria-label="Diminuir a imagem"
            onClick={() => controller.scaleImport(1 / 1.05)}
          >
            −
          </button>
          <button
            type="button"
            aria-label="Aumentar a imagem"
            onClick={() => controller.scaleImport(1.05)}
          >
            +
          </button>
        </div>
      </div>
      <div className="ed-import-row">
        <span>Posição</span>
        <div>
          <button
            type="button"
            aria-label="Mover para a esquerda"
            onClick={() => controller.moveImport(-1, 0)}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Mover para cima"
            onClick={() => controller.moveImport(0, -1)}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label="Mover para baixo"
            onClick={() => controller.moveImport(0, 1)}
          >
            ↓
          </button>
          <button
            type="button"
            aria-label="Mover para a direita"
            onClick={() => controller.moveImport(1, 0)}
          >
            →
          </button>
        </div>
      </div>
      <div className="ed-import-row">
        <span>Lado</span>
        <div>
          <button type="button" aria-pressed={mirrored} onClick={() => controller.mirrorImport()}>
            Espelhar
          </button>
        </div>
      </div>
      <div className="ed-import-row">
        <span>Fundo apagado</span>
        <div>
          <button
            type="button"
            aria-label="Apagar menos fundo"
            disabled={tolerance <= 0}
            onClick={() => controller.setImportTolerance(tolerance - 1)}
          >
            −
          </button>
          <output>{tolerance}</output>
          <button
            type="button"
            aria-label="Apagar mais fundo"
            disabled={tolerance >= MAX_TOLERANCE}
            onClick={() => controller.setImportTolerance(tolerance + 1)}
          >
            +
          </button>
        </div>
      </div>
      <div className="ed-import-actions">
        <button type="button" onClick={() => controller.refitImport()}>
          Encaixar
        </button>
        <button type="button" onClick={() => controller.finishImport(false)}>
          Cancelar
        </button>
        <button
          type="button"
          className="ed-primary"
          disabled={!found}
          onClick={() => controller.finishImport(true)}
        >
          Usar
        </button>
      </div>
    </footer>
  );
}

/** Maior lado da imagem lida: basta para reduzir a um móvel e mantém a conversão rápida. */
const MAX_IMPORT_SIDE = 512;

async function readImage(file: File): Promise<RgbaImage> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMPORT_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function Stepper(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const { label, value, min, max, step = 1, onChange } = props;
  // Arredonda para o passo, para um valor solto (vindo de arquivo) voltar à grade.
  const go = (direction: 1 | -1) => {
    const next =
      direction > 0
        ? Math.floor(value / step) * step + step
        : Math.ceil(value / step) * step - step;
    onChange(Math.min(Math.max(next, min), max));
  };
  return (
    <div className="ed-stepper">
      <span>{label}</span>
      <div>
        <button
          type="button"
          aria-label={`Diminuir: ${label}`}
          disabled={value <= min}
          onClick={() => go(-1)}
        >
          −
        </button>
        <output>{value}</output>
        <button
          type="button"
          aria-label={`Aumentar: ${label}`}
          disabled={value >= max}
          onClick={() => go(1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

function ArrowIcon({ flip }: { flip: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path
        d="M9 5 4 10l5 5M4.5 10H14a6 6 0 0 1 0 12h-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** "Cama de casal" → "cama-de-casal". */
function fileName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'movel';
}
