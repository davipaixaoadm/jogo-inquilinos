import {
  backSpriteFromFile,
  cloneSprite,
  createSprite,
  drawLine,
  floodFill,
  getPixel,
  isBlankSprite,
  resizeSprite,
  spriteFromFile,
  spriteToFile,
  type Footprint,
  type Sprite,
} from '../art/sprite';
import { panCamera, zoomCameraAt, type Camera } from '../game/camera';
import { bindPointerEvents } from '../game/gestures';
import type { Point } from '../game/iso';
import { clampToSprite, EditorCanvas, fitSprite, spriteZoomLimits } from './canvasView';
import { DrawTracker } from './drawGestures';
import { History } from './history';
import {
  detectBackground,
  fitPlacement,
  foregroundBounds,
  quantizeImage,
  resample,
  scalePlacement,
  MAX_TOLERANCE,
  type Placement,
  type RgbaImage,
} from './importImage';

export type Tool = 'pencil' | 'eraser' | 'fill' | 'picker' | 'hand';

/** Lado do móvel aberto no editor. */
export type Side = 'front' | 'back';

/**
 * O que o editor edita: o desenho de frente e o de costas (o móvel girado
 * 180°), sempre do mesmo tamanho. Costas em branco não vão para o arquivo, e
 * no jogo o móvel fica só com 2 posições.
 */
export interface Drawing {
  front: Sprite;
  back: Sprite;
}

/** Cópia para desfazer: os dois lados e o lado em que a mudança foi feita. */
type Snapshot = Drawing & { side: Side };

const cloneSnapshot = (s: Snapshot): Snapshot => ({
  front: cloneSprite(s.front),
  back: cloneSprite(s.back),
  side: s.side,
});

function blankDrawing(name: string, footprint: Footprint, height: number): Drawing {
  return {
    front: createSprite(name, footprint, height),
    back: createSprite(name, footprint, height),
  };
}

/** Lê um arquivo de móvel com os dois lados (costas em branco se ele não tiver). */
export function drawingFromFile(data: unknown): Drawing {
  const front = spriteFromFile(data);
  const back = backSpriteFromFile(data) ?? createSprite(front.name, front.footprint, front.height);
  return { front, back };
}

export interface ImportState {
  /** Tolerância do fundo, de 0 a MAX_TOLERANCE. */
  tolerance: number;
  /** Achou algo além do fundo na imagem. */
  found: boolean;
  /** Imagem espelhada na horizontal. */
  mirrored: boolean;
}

export interface EditorState {
  /** O desenho do lado aberto. */
  sprite: Sprite;
  side: Side;
  /** As costas não têm nada pintado. */
  backBlank: boolean;
  tool: Tool;
  /** Índice da cor na paleta (1 em diante). */
  color: number;
  canUndo: boolean;
  canRedo: boolean;
  /** Importando uma imagem de base: o desenho mostra o resultado até usar ou cancelar. */
  importing: ImportState | null;
}

interface ImportSession {
  image: RgbaImage;
  background: [number, number, number];
  tolerance: number;
  indices: Uint8Array;
  placement: Placement | null;
  mirrored: boolean;
  /** Desenho (do lado aberto) de antes da importação, para cancelar. */
  before: Sprite;
  /** Os dois lados de antes da importação, para desfazer. */
  snapshot: Snapshot;
}

const DRAFT_KEY = 'inquilinos:editor:rascunho';

/** Rascunho salvo no navegador, ou uma cama 1×2 vazia. */
export function loadDraft(): Drawing {
  try {
    const saved = localStorage.getItem(DRAFT_KEY);
    if (saved) return drawingFromFile(JSON.parse(saved));
  } catch {
    // rascunho estragado ou navegador sem localStorage: começa do zero
  }
  return blankDrawing('cama', { width: 1, depth: 2 }, 24);
}

/**
 * Regras do editor fora do React: desenho, ferramentas, desfazer e câmera.
 * A interface lê o estado com `subscribe`/`getState` e chama os métodos.
 */
export class EditorController {
  private state: EditorState;
  private drawing: Drawing;
  private readonly history = new History<Snapshot>(cloneSnapshot);
  private readonly listeners = new Set<() => void>();
  private view: EditorCanvas | null = null;
  private userMovedCamera = false;
  /** Cópia de antes do traço atual, para desfazer ou cancelar. */
  private strokeBefore: Sprite | null = null;
  private strokeChanged = false;
  private lastPixel: Point | null = null;
  private importSession: ImportSession | null = null;

  constructor(drawing: Drawing) {
    this.drawing = drawing;
    this.state = {
      sprite: drawing.front,
      side: 'front',
      backBlank: isBlankSprite(drawing.back),
      tool: 'pencil',
      color: 1,
      canUndo: false,
      canRedo: false,
      importing: null,
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getState = (): EditorState => this.state;

  /** Liga o editor a um elemento da página. Devolve a função que desliga. */
  attach(host: HTMLElement): () => void {
    const view = new EditorCanvas(host);
    this.view = view;
    view.resize(host.clientWidth, host.clientHeight);
    view.setSprite(this.state.sprite);
    view.setCamera(fitSprite(this.state.sprite, host.clientWidth, host.clientHeight));

    const tracker = new DrawTracker(
      {
        onStrokeStart: (p) => this.strokeStart(p),
        onStrokeMove: (p) => this.strokeMove(p),
        onStrokeEnd: () => this.strokeEnd(),
        onStrokeCancel: () => this.strokeCancel(),
        onPan: (dx, dy) => this.moveCamera(panCamera(view.getCamera(), dx, dy)),
        onZoom: (center, factor) => this.zoom(center, factor),
      },
      // Na importação, um dedo só arrasta: não dá para desenhar por cima do ajuste.
      () => this.state.tool === 'hand' || this.state.importing !== null,
    );
    const unbind = bindPointerEvents(host, tracker, (center, factor) => this.zoom(center, factor));

    const resizeObserver = new ResizeObserver(() => {
      const { width, height } = { width: host.clientWidth, height: host.clientHeight };
      if (width === 0 || height === 0) return;
      view.resize(width, height);
      if (!this.userMovedCamera) view.setCamera(fitSprite(this.state.sprite, width, height));
      else view.setCamera(clampToSprite(view.getCamera(), this.state.sprite, width, height));
    });
    resizeObserver.observe(host);

    return () => {
      resizeObserver.disconnect();
      unbind();
      view.destroy();
      this.view = null;
    };
  }

  setTool(tool: Tool): void {
    this.update({ tool });
  }

  setColor(color: number): void {
    // Escolher cor com a borracha ou o conta-gotas na mão volta para o lápis.
    const tool =
      this.state.tool === 'eraser' || this.state.tool === 'picker' ? 'pencil' : this.state.tool;
    this.update({ color, tool });
  }

  /** Mostra a frente ou as costas para desenhar. */
  setSide(side: Side): void {
    if (side === this.state.side) return;
    this.finishImport(false);
    this.replaceDrawing(this.drawing, false, side, false);
  }

  /** Desfaz a última mudança e mostra o lado em que ela foi feita. */
  undo(): void {
    this.finishImport(false);
    const previous = this.history.undo(this.snapshot());
    if (previous) this.replaceDrawing(previous, false, previous.side);
  }

  redo(): void {
    this.finishImport(false);
    const next = this.history.redo(this.snapshot());
    if (next) this.replaceDrawing(next, false, next.side);
  }

  rename(name: string): void {
    this.drawing.front.name = name;
    this.drawing.back.name = name;
    this.update({});
    this.saveDraft();
  }

  /** Muda o tamanho dos dois lados juntos. */
  resize(footprint: Footprint, height: number): void {
    this.finishImport(false);
    this.history.push(this.snapshot());
    const { front, back } = this.drawing;
    this.replaceDrawing(
      {
        front: resizeSprite(front, footprint, height),
        back: resizeSprite(back, footprint, height),
      },
      true,
    );
  }

  /** Começa um móvel vazio, frente e costas (dá para desfazer). */
  newSprite(): void {
    this.finishImport(false);
    const { name, footprint, height } = this.drawing.front;
    this.history.push(this.snapshot());
    this.replaceDrawing(blankDrawing(name, footprint, height), true);
  }

  /** Abre um arquivo de móvel, já na frente (dá para desfazer). Lança erro se for inválido. */
  open(data: unknown): void {
    const drawing = drawingFromFile(data);
    this.finishImport(false);
    this.history.push(this.snapshot());
    this.replaceDrawing(drawing, true, 'front');
  }

  /** Começa as costas com uma cópia da frente e mostra as costas (dá para desfazer). */
  copyFrontToBack(): void {
    this.finishImport(false);
    this.history.push(this.snapshot());
    this.replaceDrawing(
      { front: this.drawing.front, back: cloneSprite(this.drawing.front) },
      false,
      'back',
    );
  }

  /** Apaga as costas: no jogo, o móvel volta a ter só 2 posições (dá para desfazer). */
  clearBack(): void {
    this.finishImport(false);
    const { name, footprint, height } = this.drawing.front;
    this.history.push(this.snapshot());
    this.replaceDrawing({ front: this.drawing.front, back: createSprite(name, footprint, height) });
  }

  /** Começa a importar uma imagem de base, já encaixada no piso. */
  startImport(image: RgbaImage): void {
    if (this.importSession) this.finishImport(false);
    const background = detectBackground(image);
    const tolerance = 5;
    const indices = quantizeImage(image, background, tolerance);
    const bounds = foregroundBounds(indices, image.width);
    this.importSession = {
      image,
      background,
      tolerance,
      indices,
      placement: bounds ? fitPlacement(bounds, this.state.sprite) : null,
      mirrored: false,
      before: cloneSprite(this.state.sprite),
      snapshot: cloneSnapshot(this.snapshot()),
    };
    this.applyImport();
  }

  /** Aumenta ou diminui a imagem mantendo a base no lugar. */
  scaleImport(factor: number): void {
    const session = this.importSession;
    if (!session?.placement) return;
    session.placement = scalePlacement(session.placement, factor, this.state.sprite);
    this.applyImport();
  }

  /** Move a imagem em pixels do móvel (na tela, também quando espelhada). */
  moveImport(dx: number, dy: number): void {
    const session = this.importSession;
    if (!session?.placement) return;
    session.placement = {
      ...session.placement,
      x: session.placement.x + (session.mirrored ? -dx : dx),
      y: session.placement.y + dy,
    };
    this.applyImport();
  }

  /** Vira a imagem para o outro lado (a IA pode desenhar o móvel espelhado). */
  mirrorImport(): void {
    const session = this.importSession;
    if (!session) return;
    session.mirrored = !session.mirrored;
    this.applyImport();
  }

  /** Muda quanto do fundo é apagado. */
  setImportTolerance(tolerance: number): void {
    const session = this.importSession;
    if (!session) return;
    session.tolerance = Math.min(Math.max(tolerance, 0), MAX_TOLERANCE);
    session.indices = quantizeImage(session.image, session.background, session.tolerance);
    if (!session.placement) this.refitImport();
    else this.applyImport();
  }

  /** Volta ao encaixe automático (largura do piso, base no pé). */
  refitImport(): void {
    const session = this.importSession;
    if (!session) return;
    const bounds = foregroundBounds(session.indices, session.image.width);
    session.placement = bounds ? fitPlacement(bounds, session.before) : null;
    this.applyImport();
  }

  /** Usa a imagem como desenho (dá para desfazer) ou cancela e volta ao desenho de antes. */
  finishImport(apply: boolean): void {
    const session = this.importSession;
    if (!session) return;
    this.importSession = null;
    if (apply && session.placement) {
      this.history.push(session.snapshot);
      this.update({ importing: null });
      this.saveDraft();
    } else {
      this.state.sprite.pixels.set(session.before.pixels);
      this.view?.setSprite(this.state.sprite);
      this.update({ importing: null });
    }
  }

  private applyImport(): void {
    const session = this.importSession;
    if (!session) return;
    const result = session.placement
      ? resample(
          session.indices,
          session.image.width,
          session.placement,
          session.before,
          session.mirrored,
        )
      : null;
    this.state.sprite.pixels.set(result ? result.pixels : session.before.pixels);
    this.view?.setSprite(this.state.sprite);
    this.update({
      importing: {
        tolerance: session.tolerance,
        found: session.placement !== null,
        mirrored: session.mirrored,
      },
    });
  }

  exportJson(): string {
    return JSON.stringify(spriteToFile(this.drawing.front, this.drawing.back), null, 2);
  }

  private strokeStart(point: Point): void {
    const sprite = this.state.sprite;
    const pixel = this.view!.pixelAt(point);
    switch (this.state.tool) {
      case 'pencil':
      case 'eraser':
        this.strokeBefore = cloneSprite(sprite);
        this.lastPixel = pixel;
        this.strokeChanged = drawLine(sprite, pixel, pixel, this.paintColor());
        break;
      case 'fill':
        this.strokeBefore = cloneSprite(sprite);
        this.strokeChanged = floodFill(sprite, pixel.x, pixel.y, this.state.color);
        break;
      case 'picker': {
        const color = getPixel(sprite, pixel.x, pixel.y);
        if (color !== 0) this.update({ color, tool: 'pencil' });
        return;
      }
      case 'hand':
        return;
    }
    if (this.strokeChanged) this.view!.setSprite(sprite);
  }

  private strokeMove(point: Point): void {
    if (!this.lastPixel || !this.strokeBefore) return;
    const pixel = this.view!.pixelAt(point);
    if (drawLine(this.state.sprite, this.lastPixel, pixel, this.paintColor())) {
      this.strokeChanged = true;
      this.view!.setSprite(this.state.sprite);
    }
    this.lastPixel = pixel;
  }

  private strokeEnd(): void {
    if (this.strokeBefore && this.strokeChanged) {
      this.history.push({
        ...this.drawing,
        [this.state.side]: this.strokeBefore,
        side: this.state.side,
      });
      this.update({});
      this.saveDraft();
    }
    this.strokeBefore = null;
    this.strokeChanged = false;
    this.lastPixel = null;
  }

  private strokeCancel(): void {
    if (this.strokeBefore && this.strokeChanged) {
      this.state.sprite.pixels.set(this.strokeBefore.pixels);
      this.view?.setSprite(this.state.sprite);
    }
    this.strokeBefore = null;
    this.strokeChanged = false;
    this.lastPixel = null;
  }

  private paintColor(): number {
    return this.state.tool === 'eraser' ? 0 : this.state.color;
  }

  private zoom(center: Point, factor: number): void {
    const view = this.view;
    if (!view) return;
    const { width, height } = view.viewport;
    const fit = fitSprite(this.state.sprite, width, height);
    this.moveCamera(zoomCameraAt(view.getCamera(), center, factor, spriteZoomLimits(fit.zoom)));
  }

  private moveCamera(camera: Camera): void {
    const view = this.view;
    if (!view) return;
    this.userMovedCamera = true;
    const { width, height } = view.viewport;
    view.setCamera(clampToSprite(camera, this.state.sprite, width, height));
  }

  private snapshot(): Snapshot {
    return { ...this.drawing, side: this.state.side };
  }

  private replaceDrawing(
    drawing: Drawing,
    refit = false,
    side = this.state.side,
    save = true,
  ): void {
    const sprite = drawing[side];
    const sizeChanged =
      sprite.width !== this.state.sprite.width || sprite.rows !== this.state.sprite.rows;
    this.drawing = { front: drawing.front, back: drawing.back };
    this.update({ sprite, side });
    this.view?.setSprite(sprite);
    if (this.view && (refit || sizeChanged)) {
      const { width, height } = this.view.viewport;
      this.view.setCamera(fitSprite(sprite, width, height));
      this.userMovedCamera = false;
    }
    if (save) this.saveDraft();
  }

  private update(patch: Partial<EditorState>): void {
    this.state = {
      ...this.state,
      ...patch,
      backBlank: isBlankSprite(this.drawing.back),
      canUndo: this.history.canUndo,
      canRedo: this.history.canRedo,
    };
    for (const listener of this.listeners) listener();
  }

  private saveDraft(): void {
    try {
      const file = spriteToFile(this.drawing.front, this.drawing.back);
      localStorage.setItem(DRAFT_KEY, JSON.stringify(file));
    } catch {
      // sem espaço ou navegador sem localStorage: segue sem rascunho
    }
  }
}
