import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { Tile } from '@inquilinos/shared';
import { spriteRgba, type Bitmap, type Sprite as Art } from '../../art/sprite';
import type { AvatarImage } from '../../avatar/compose';
import { ART_SCALE } from '../furniture';
import { tileCorners, tileToWorld, type Point } from '../iso';
import {
  AVATAR_SHADOW,
  BACKGROUND,
  HIGHLIGHT,
  MARKER,
  markerPolygon,
  roomBackdrop,
  roomPolygons,
  type Polygon,
  WALL_HEIGHT,
  WALL_LINE,
} from '../shapes';
import { AVATAR_ID, AVATAR_LEGS_ID, type CreateView, type SceneView } from './types';

const flatten = (points: Point[]) => points.flatMap((p) => [p.x, p.y]);

/** Faixa da parede destacada para um quadro: alturas (px de mundo) acima do piso. */
const WALL_BAND = { bottom: 20, top: WALL_HEIGHT - 4 };

/** Parede da esquerda: um pouco mais escura que a da direita. */
const SHADE_TINT = 0xd0d0d8;
/** Sombra dos cômodos fora de foco (o mesmo tom de `DIM_TINT` nos objetos). */
const DIM_SHADE = { color: 0x0b0e17, alpha: 0.42 };
/** Guias da obra: as linhas entre os tiles. */
const GUIDE = { width: 1, color: 0xffffff, alpha: 0.45 };

/** Textura de pixels RGBA em 1 px = 1 px, ampliada sem borrar (pixel art). */
function rgbaTexture(rgba: Uint8ClampedArray<ArrayBuffer>, width: number, rows: number): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = rows;
  canvas.getContext('2d')!.putImageData(new ImageData(rgba, width, rows), 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return texture;
}

/** Textura da arte em cores da paleta. */
const artTexture = (art: Bitmap) => rgbaTexture(spriteRgba(art), art.width, art.rows);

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

  // Piso e paredes: as imagens montadas (setSurfaces) e, por cima, as bordas.
  const drawPolygons = (polygons: readonly Polygon[]) => {
    const graphics = new Graphics();
    for (const polygon of polygons) {
      graphics.poly(flatten(polygon.points), !polygon.open);
      if (polygon.fill !== undefined)
        graphics.fill({ color: polygon.fill, alpha: polygon.alpha ?? 1 });
      if (polygon.stroke !== undefined) graphics.stroke({ width: 1, color: polygon.stroke });
    }
    return graphics;
  };
  const floor = new Container();
  const surfaces = new Container();
  floor.addChild(
    drawPolygons(roomBackdrop(options.room)),
    surfaces,
    drawPolygons(roomPolygons(options.room)),
  );
  const surfaceById = new Map<string, Sprite>();

  const marker = new Graphics()
    .poly(flatten(markerPolygon({ x: 0, y: 0 })))
    .fill({ color: MARKER.fill, alpha: MARKER.fillAlpha })
    .stroke({ width: 2, color: MARKER.stroke });
  marker.visible = false;

  // Avatar: a sombra no chão e, por cima, o desenho (setAvatarArt), com a origem nos pés.
  const avatar = new Container();
  const avatarSprite = new Sprite();
  const avatarShadow = new Graphics()
    .ellipse(0, 0, AVATAR_SHADOW.radiusX, AVATAR_SHADOW.radiusY)
    .fill({ color: AVATAR_SHADOW.color, alpha: AVATAR_SHADOW.alpha });
  avatar.addChild(avatarShadow, avatarSprite);
  // Canelas do avatar sentado de costas: à parte, na ordem antes do assento.
  const legs = new Container();
  const legsSprite = new Sprite();
  legs.addChild(legsSprite);
  let hasLegs = false;
  const avatarTextures = new Map<AvatarImage, Texture>();
  /** Põe a imagem do avatar no sprite, com a origem nos pés. */
  const showAvatarImage = (sprite: Sprite, image: AvatarImage, feet: Point, mirrored: boolean) => {
    let texture = avatarTextures.get(image);
    if (!texture) {
      texture = rgbaTexture(image.rgba, image.width, image.rows);
      avatarTextures.set(image, texture);
    }
    sprite.texture = texture;
    sprite.anchor.set(feet.x / image.width, feet.y / image.rows);
    sprite.scale.set(mirrored ? -ART_SCALE : ART_SCALE, ART_SCALE);
  };

  // Móveis e avatar na mesma camada, na ordem que o jogo mandar (zIndex).
  const objects = new Container({ sortableChildren: true });
  objects.addChild(avatar, legs);
  // Quadros: logo acima das paredes, atrás de tudo o que está na sala.
  const wallItems = new Container({ sortableChildren: true });
  // Tapetes: em cima do piso e embaixo do destaque, do marcador e dos objetos.
  const rugs = new Container({ sortableChildren: true });
  // Sombra dos cômodos fora de foco: por cima do piso, dos quadros de fora e dos tapetes.
  const shade = new Graphics();
  const guides = new Graphics();
  const highlight = new Graphics();
  // Destaque de um item em cima de um tampo ou na parede: por cima dos móveis.
  const topHighlight = new Graphics();
  root.addChild(floor, wallItems, rugs, shade, guides, highlight, marker, objects, topHighlight);

  const textures = new Map<Art, Texture>();
  const textureOf = (art: Art) => {
    let texture = textures.get(art);
    if (!texture) {
      texture = artTexture(art);
      textures.set(art, texture);
    }
    return texture;
  };
  const byId = new Map<string, Container>([
    [AVATAR_ID, avatar],
    [AVATAR_LEGS_ID, legs],
  ]);
  const furnitureIds = new Set<string>();
  // Trechos de parede de dentro: na camada dos objetos, na ordem com eles.
  const pieceIds = new Set<string>();
  const pieceTextures = new Map<Bitmap, Texture>();

  app.ticker.add((ticker) => options.onFrame(ticker.deltaMS));

  let markerTile: Tile | null = null;
  const view: SceneView = {
    resize: (width, height) => app.renderer.resize(width, height),
    setCamera: (camera) => {
      root.position.set(camera.x, camera.y);
      root.scale.set(camera.zoom);
    },
    setAvatar: (world) => {
      avatar.position.set(world.x, world.y);
      legs.position.set(world.x, world.y);
    },
    setAvatarArt: ({ image, mirrored, feet, shadow, legs: legsImage }) => {
      avatarShadow.visible = shadow;
      showAvatarImage(avatarSprite, image, feet, mirrored);
      hasLegs = legsImage !== null;
      if (legsImage) showAvatarImage(legsSprite, legsImage, feet, mirrored);
      legs.visible = avatar.visible && hasLegs;
    },
    setAvatarVisible: (visible) => {
      avatar.visible = visible;
      legs.visible = visible && hasLegs;
    },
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
    setHighlight: (tiles, kind, { outlineOnly = false, lift = 0, wall } = {}) => {
      highlight.clear();
      topHighlight.clear();
      const style = HIGHLIGHT[kind];
      if (wall !== undefined) {
        // Faixa da parede em cima da borda de trás de cada tile.
        for (const tile of tiles) {
          const [top, right, , left] = tileCorners(tile);
          const end = wall === 0 ? right : left;
          const band = [WALL_BAND.bottom, WALL_BAND.top].flatMap((h, i) =>
            (i === 0 ? [top, end] : [end, top]).map((p) => ({ x: p.x, y: p.y - h })),
          );
          topHighlight.poly(flatten(band)).fill({ color: style.fill, alpha: style.alpha / 2 });
          topHighlight.stroke({ width: 2, color: style.stroke });
        }
        return;
      }
      const target = lift > 0 ? topHighlight : highlight;
      for (const tile of tiles) {
        target.poly(flatten(tileCorners(tile).map((p) => ({ x: p.x, y: p.y - lift }))));
        if (!outlineOnly && lift === 0) target.fill({ color: style.fill, alpha: style.alpha });
        target.stroke({ width: 2, color: style.stroke });
      }
    },
    setSurfaces: (list) => {
      for (const { id, bitmap, origin, shade } of list) {
        let sprite = surfaceById.get(id);
        if (!sprite) {
          sprite = new Sprite();
          surfaceById.set(id, sprite);
          surfaces.addChild(sprite);
        }
        const old = sprite.texture;
        sprite.texture = artTexture(bitmap);
        if (old !== Texture.EMPTY) old.destroy(true);
        sprite.position.set(origin.x, origin.y);
        sprite.scale.set(ART_SCALE);
        sprite.tint = shade ? SHADE_TINT : 0xffffff;
      }
    },
    setShade: (polygons) => {
      shade.clear();
      for (const points of polygons) shade.poly(flatten(points));
      if (polygons.length > 0) shade.fill(DIM_SHADE);
    },
    setGuides: (lines) => {
      guides.clear();
      for (const points of lines) guides.poly(flatten(points), false);
      if (lines.length > 0) guides.stroke(GUIDE);
    },
    setWalls: (pieces) => {
      for (const id of pieceIds) {
        byId.get(id)?.destroy({ children: true });
        byId.delete(id);
      }
      pieceIds.clear();
      const used = new Set(pieces.flatMap((p) => [p.bitmap, p.shaded]));
      for (const [bitmap, texture] of pieceTextures) {
        if (used.has(bitmap)) continue;
        texture.destroy(true);
        pieceTextures.delete(bitmap);
      }
      const spriteOf = (bitmap: Bitmap, origin: Point, tint: number) => {
        let texture = pieceTextures.get(bitmap);
        if (!texture) {
          texture = artTexture(bitmap);
          pieceTextures.set(bitmap, texture);
        }
        const sprite = new Sprite(texture);
        sprite.position.set(origin.x, origin.y);
        sprite.scale.set(ART_SCALE);
        sprite.tint = tint;
        return sprite;
      };
      for (const { id, bitmap, shaded, origin, outline, tint = 0xffffff } of pieces) {
        const line = new Graphics();
        for (const points of outline) line.poly(flatten(points), false);
        line.stroke({ width: 1, color: WALL_LINE });
        const piece = new Container();
        piece.addChild(
          spriteOf(bitmap, origin, 0xffffff),
          spriteOf(shaded, origin, SHADE_TINT),
          line,
        );
        piece.tint = tint;
        objects.addChild(piece);
        byId.set(id, piece);
        pieceIds.add(id);
      }
    },
    setFurniture: (items) => {
      for (const id of furnitureIds) {
        byId.get(id)?.destroy();
        byId.delete(id);
      }
      furnitureIds.clear();
      for (const { id, art, rect, alpha = 1, tint = 0xffffff, floor: onFloor, wall } of items) {
        const sprite = new Sprite(textureOf(art));
        sprite.alpha = alpha;
        sprite.tint = tint;
        const scale = rect.width / art.width;
        // Espelhada, a imagem cresce para a esquerda a partir da posição.
        sprite.scale.set(rect.mirrored ? -scale : scale, scale);
        sprite.position.set(rect.mirrored ? rect.x + rect.width : rect.x, rect.y);
        (wall ? wallItems : onFloor ? rugs : objects).addChild(sprite);
        byId.set(id, sprite);
        furnitureIds.add(id);
      }
    },
    setFurnitureArt: (id, art) => {
      const sprite = furnitureIds.has(id) ? byId.get(id) : undefined;
      if (sprite instanceof Sprite) sprite.texture = textureOf(art);
    },
    setDepthOrder: (ids) => {
      ids.forEach((id, i) => {
        const child = byId.get(id);
        if (child) child.zIndex = i;
      });
    },
    destroy: () => {
      for (const sprite of surfaceById.values()) sprite.texture.destroy(true);
      app.destroy({ removeView: true }, { children: true });
      for (const texture of textures.values()) texture.destroy(true);
      for (const texture of pieceTextures.values()) texture.destroy(true);
      for (const texture of avatarTextures.values()) texture.destroy(true);
    },
  };
  view.setCamera(options.camera);
  return view;
};
