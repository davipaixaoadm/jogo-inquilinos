import * as Phaser from 'phaser';
import type { Tile } from '@inquilinos/shared';
import { tileToWorld, type Point } from '../iso';
import { AVATAR, BACKGROUND, MARKER, markerPolygon, roomPolygons } from '../shapes';
import type { CreateView, SceneView } from './types';

const toVectors = (points: Point[]) => points.map((p) => new Phaser.Math.Vector2(p.x, p.y));

export const createPhaserView: CreateView = (options) =>
  new Promise((resolve) => {
    // Phaser desenha em px do canvas: multiplicamos pela densidade da tela
    // e reduzimos o canvas com `zoom` para ficar nítido em telas retina.
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    class RoomScene extends Phaser.Scene {
      create() {
        const root = this.add.container(0, 0);

        const floor = this.add.graphics();
        for (const polygon of roomPolygons(options.room)) {
          const points = toVectors(polygon.points);
          floor.fillStyle(polygon.fill, 1).fillPoints(points, true);
          if (polygon.stroke !== undefined) {
            floor.lineStyle(1, polygon.stroke, 1).strokePoints(points, true);
          }
        }

        const marker = this.add.graphics().setVisible(false);
        const markerPoints = toVectors(markerPolygon({ x: 0, y: 0 }));
        marker
          .fillStyle(MARKER.fill, MARKER.fillAlpha)
          .fillPoints(markerPoints, true)
          .lineStyle(2, MARKER.stroke, 1)
          .strokePoints(markerPoints, true);

        const { shadow, body, head } = AVATAR;
        const avatar = this.add.graphics();
        avatar
          .fillStyle(shadow.color, shadow.alpha)
          .fillEllipse(shadow.x, shadow.y, shadow.radiusX * 2, shadow.radiusY * 2)
          .fillStyle(body.color, 1)
          .fillRoundedRect(body.x, body.y, body.width, body.height, body.radius)
          .fillStyle(head.color, 1)
          .fillCircle(head.x, head.y, head.radius);

        root.add([floor, marker, avatar]);

        let markerTile: Tile | null = null;
        const view: SceneView = {
          resize: (width, height) => game.scale.resize(width * dpr, height * dpr),
          setCamera: (camera) => {
            root.setPosition(camera.x * dpr, camera.y * dpr);
            root.setScale(camera.zoom * dpr);
          },
          setAvatar: (world) => avatar.setPosition(world.x, world.y),
          setMarker: (tile) => {
            if (tile?.x === markerTile?.x && tile?.y === markerTile?.y) return;
            markerTile = tile;
            marker.setVisible(tile !== null);
            // O losango foi desenhado no tile (0, 0), que fica na origem do mundo.
            if (tile) {
              const world = tileToWorld(tile);
              marker.setPosition(world.x, world.y);
            }
          },
          destroy: () => game.destroy(true),
        };
        view.setCamera(options.camera);
        resolve(view);
      }

      update(_time: number, delta: number) {
        options.onFrame(delta);
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: options.host,
      width: options.width * dpr,
      height: options.height * dpr,
      backgroundColor: BACKGROUND,
      antialias: true,
      banner: false,
      input: false,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr },
      scene: RoomScene,
    });
  });
