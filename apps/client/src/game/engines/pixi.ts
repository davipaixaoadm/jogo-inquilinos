import { Application, Container, Graphics } from 'pixi.js';
import type { Tile } from '@inquilinos/shared';
import { tileToWorld, type Point } from '../iso';
import { AVATAR, BACKGROUND, MARKER, markerPolygon, roomPolygons } from '../shapes';
import type { CreateView, SceneView } from './types';

const flatten = (points: Point[]) => points.flatMap((p) => [p.x, p.y]);

export const createPixiView: CreateView = async (options) => {
  const app = new Application();
  await app.init({
    width: options.width,
    height: options.height,
    background: BACKGROUND,
    antialias: true,
    // Desenha na densidade real da tela e mantém o tamanho CSS.
    resolution: Math.min(window.devicePixelRatio || 1, 3),
    autoDensity: true,
  });
  app.canvas.style.display = 'block';
  options.host.appendChild(app.canvas);

  const root = new Container();
  app.stage.addChild(root);

  const floor = new Graphics();
  for (const polygon of roomPolygons(options.room, options.blocked)) {
    floor.poly(flatten(polygon.points)).fill(polygon.fill);
    if (polygon.stroke !== undefined) floor.stroke({ width: 1, color: polygon.stroke });
  }

  const marker = new Graphics()
    .poly(flatten(markerPolygon({ x: 0, y: 0 })))
    .fill({ color: MARKER.fill, alpha: MARKER.fillAlpha })
    .stroke({ width: 2, color: MARKER.stroke });
  marker.visible = false;

  const { shadow, body, head } = AVATAR;
  const avatar = new Graphics()
    .ellipse(shadow.x, shadow.y, shadow.radiusX, shadow.radiusY)
    .fill({ color: shadow.color, alpha: shadow.alpha })
    .roundRect(body.x, body.y, body.width, body.height, body.radius)
    .fill(body.color)
    .circle(head.x, head.y, head.radius)
    .fill(head.color);

  root.addChild(floor, marker, avatar);

  app.ticker.add((ticker) => options.onFrame(ticker.deltaMS));

  let markerTile: Tile | null = null;
  const view: SceneView = {
    resize: (width, height) => app.renderer.resize(width, height),
    setCamera: (camera) => {
      root.position.set(camera.x, camera.y);
      root.scale.set(camera.zoom);
    },
    setAvatar: (world) => avatar.position.set(world.x, world.y),
    setMarker: (tile) => {
      if (tile?.x === markerTile?.x && tile?.y === markerTile?.y) return;
      markerTile = tile;
      marker.visible = tile !== null;
      // O losango foi desenhado no tile (0, 0), que fica na origem do mundo.
      if (tile) {
        const world = tileToWorld(tile);
        marker.position.set(world.x, world.y);
      }
    },
    destroy: () => app.destroy({ removeView: true }, { children: true }),
  };
  view.setCamera(options.camera);
  return view;
};
