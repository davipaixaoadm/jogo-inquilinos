import { PALETTE } from '../art/palette';
import {
  backCorner,
  footprintGuide,
  ART_TILE_HEIGHT,
  ART_TILE_WIDTH,
  type Sprite,
} from '../art/sprite';
import { screenToWorld, type Camera, type ZoomLimits } from '../game/camera';
import type { Point } from '../game/iso';

const BACKGROUND = '#141922';
const CHECKER_A = '#3a4152';
const CHECKER_B = '#2f3544';
const GRID = 'rgba(255, 255, 255, 0.08)';
const GUIDE = 'rgba(96, 214, 255, 0.85)';
const BORDER = 'rgba(255, 255, 255, 0.35)';

/** Cores da paleta já em RGBA, para montar a imagem rápido. */
const RGBA = PALETTE.map((hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]);

/** Desenha o móvel numa imagem do tamanho real (1 px = 1 px). */
export function renderSprite(sprite: Sprite, target: HTMLCanvasElement): void {
  target.width = sprite.width;
  target.height = sprite.rows;
  const ctx = target.getContext('2d')!;
  const image = ctx.createImageData(sprite.width, sprite.rows);
  for (let i = 0; i < sprite.pixels.length; i++) {
    const color = sprite.pixels[i]!;
    if (color === 0) continue;
    const [r, g, b] = RGBA[color - 1]!;
    image.data.set([r!, g!, b!, 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
}

/**
 * Tela do editor: o móvel ampliado, com fundo quadriculado (transparente),
 * grade de pixels e as linhas-guia do piso. Desenha só quando algo muda.
 */
export class EditorCanvas {
  readonly canvas = document.createElement('canvas');
  private readonly image = document.createElement('canvas');
  /** Quadriculado de transparência, refeito só quando o tamanho muda. */
  private readonly checker = document.createElement('canvas');
  private sprite: Sprite | null = null;
  private camera: Camera = { x: 0, y: 0, zoom: 1 };
  private width = 0;
  private height = 0;
  private frame = 0;

  constructor(private readonly host: HTMLElement) {
    this.canvas.style.display = 'block';
    host.appendChild(this.canvas);
  }

  get viewport(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  resize(width: number, height: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.requestRender();
  }

  setSprite(sprite: Sprite): void {
    if (this.checker.width !== sprite.width || this.checker.height !== sprite.rows) {
      this.checker.width = sprite.width;
      this.checker.height = sprite.rows;
      const ctx = this.checker.getContext('2d')!;
      for (let py = 0; py < sprite.rows; py++) {
        for (let px = 0; px < sprite.width; px++) {
          ctx.fillStyle = (px + py) % 2 === 0 ? CHECKER_A : CHECKER_B;
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
    this.sprite = sprite;
    renderSprite(sprite, this.image);
    this.requestRender();
  }

  getCamera(): Camera {
    return this.camera;
  }

  setCamera(camera: Camera): void {
    this.camera = camera;
    this.requestRender();
  }

  /** Pixel do móvel sob o ponto da tela. */
  pixelAt(point: Point): Point {
    const world = screenToWorld(this.camera, point);
    return { x: Math.floor(world.x), y: Math.floor(world.y) };
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.canvas.remove();
  }

  private requestRender(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.render();
    });
  }

  private render(): void {
    const ctx = this.canvas.getContext('2d')!;
    const dpr = this.canvas.width / Math.max(this.width, 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const sprite = this.sprite;
    if (!sprite) return;

    const { x, y, zoom } = this.camera;
    const scale = zoom * dpr;
    const toScreen = (p: Point): [number, number] => [
      (x + p.x * zoom) * dpr,
      (y + p.y * zoom) * dpr,
    ];

    // Quadriculado de transparência (um quadradinho por pixel) e o desenho por cima.
    ctx.setTransform(scale, 0, 0, scale, x * dpr, y * dpr);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.checker, 0, 0);
    ctx.drawImage(this.image, 0, 0);

    // Grade e guias em px da tela, para as linhas ficarem finas em qualquer zoom.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (scale >= 8) {
      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let px = 1; px < sprite.width; px++) {
        const sx = Math.round((x + px * zoom) * dpr) + 0.5;
        ctx.moveTo(sx, y * dpr);
        ctx.lineTo(sx, (y + sprite.rows * zoom) * dpr);
      }
      for (let py = 1; py < sprite.rows; py++) {
        const sy = Math.round((y + py * zoom) * dpr) + 0.5;
        ctx.moveTo(x * dpr, sy);
        ctx.lineTo((x + sprite.width * zoom) * dpr, sy);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = BORDER;
    ctx.lineWidth = dpr;
    ctx.strokeRect(x * dpr, y * dpr, sprite.width * scale, sprite.rows * scale);

    const guide = footprintGuide(sprite.footprint, sprite.height);
    ctx.strokeStyle = GUIDE;
    ctx.lineWidth = 1.5 * dpr;
    const polygon = (points: Point[]) => {
      ctx.beginPath();
      points.forEach((p, i) => (i === 0 ? ctx.moveTo(...toScreen(p)) : ctx.lineTo(...toScreen(p))));
      ctx.closePath();
      ctx.stroke();
    };
    polygon(guide.floor);
    ctx.setLineDash([4 * dpr, 4 * dpr]);
    if (sprite.height > 0) {
      polygon(guide.top);
      for (const [a, b] of guide.edges) {
        ctx.beginPath();
        ctx.moveTo(...toScreen(a));
        ctx.lineTo(...toScreen(b));
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }
}

/** Câmera que mostra o móvel inteiro com folga. */
export function fitSprite(sprite: Sprite, width: number, height: number): Camera {
  const zoom = Math.max(Math.min((width * 0.85) / sprite.width, (height * 0.85) / sprite.rows), 1);
  return {
    zoom,
    x: width / 2 - (sprite.width / 2) * zoom,
    y: height / 2 - (sprite.rows / 2) * zoom,
  };
}

export function spriteZoomLimits(fitZoom: number): ZoomLimits {
  return { min: fitZoom * 0.5, max: Math.max(fitZoom * 6, 60) };
}

/** O centro da tela não sai de cima do móvel. */
export function clampToSprite(
  camera: Camera,
  sprite: Sprite,
  width: number,
  height: number,
): Camera {
  const center = screenToWorld(camera, { x: width / 2, y: height / 2 });
  const cx = Math.min(Math.max(center.x, 0), sprite.width);
  const cy = Math.min(Math.max(center.y, 0), sprite.rows);
  return { zoom: camera.zoom, x: width / 2 - cx * camera.zoom, y: height / 2 - cy * camera.zoom };
}

/**
 * Prévia no tamanho do jogo: o móvel em cima dos tiles que ele ocupa,
 * com `scale` px da tela por pixel.
 */
export function renderPreview(sprite: Sprite, target: HTMLCanvasElement, scale: number): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const margin = 4;
  const cssWidth = sprite.width * scale + margin * 2;
  const cssHeight = sprite.rows * scale + margin * 2;
  target.width = Math.round(cssWidth * dpr);
  target.height = Math.round(cssHeight * dpr);
  target.style.width = `${cssWidth}px`;
  target.style.height = `${cssHeight}px`;
  const ctx = target.getContext('2d')!;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, margin * dpr, margin * dpr);
  ctx.imageSmoothingEnabled = false;

  // Tiles do piso sob o móvel, alternando duas cores como no jogo.
  const corner = backCorner(sprite.footprint, sprite.height);
  const hw = ART_TILE_WIDTH / 2;
  const hh = ART_TILE_HEIGHT / 2;
  for (let ty = 0; ty < sprite.footprint.depth; ty++) {
    for (let tx = 0; tx < sprite.footprint.width; tx++) {
      const top = { x: corner.x + (tx - ty) * hw, y: corner.y + (tx + ty) * hh };
      ctx.fillStyle = (tx + ty) % 2 === 0 ? '#c9a77c' : '#bf9b6d';
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(top.x + hw, top.y + hh);
      ctx.lineTo(top.x, top.y + hh * 2);
      ctx.lineTo(top.x - hw, top.y + hh);
      ctx.closePath();
      ctx.fill();
    }
  }
  const image = document.createElement('canvas');
  renderSprite(sprite, image);
  ctx.drawImage(image, 0, 0);
}
