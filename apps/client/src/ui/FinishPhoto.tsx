import { createRoom } from '@inquilinos/shared';
import { spriteRgba } from '../art/sprite';
import { floorSurface, wallSurface } from '../game/surfaces';
import { surfaceArt } from '../surfaces/art';

/** Amostra: um pedaço de sala de 2 × 2 tiles (o piso, ou o canto das duas paredes). */
const SAMPLE = createRoom(2, 2);
/** Ampliação: o piso como a foto dos móveis; o canto da parede, um pouco menos (é mais alto). */
const FLOOR_SCALE = 1.5;
const WALL_SCALE = 1.25;
/** A parede da esquerda fica mais escura, como no jogo (o tint do motor, 0xd0d0d8). */
const SHADE = [0xd0 / 255, 0xd0 / 255, 0xd8 / 255];

interface Photo {
  url: string;
  width: number;
  height: number;
}

const photos = new Map<string, Photo>();

function draw(width: number, height: number, paint: (image: ImageData) => void): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const image = new ImageData(width, height);
  paint(image);
  canvas.getContext('2d')?.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Imagem da amostra (feita uma vez por textura). */
function photo(name: string): Photo {
  let cached = photos.get(name);
  if (cached) return cached;
  const art = surfaceArt(name);
  if (art.kind === 'floor') {
    const { bitmap } = floorSurface(SAMPLE, () => art);
    const url = draw(bitmap.width, bitmap.rows, (image) => image.data.set(spriteRgba(bitmap)));
    cached = {
      url,
      width: bitmap.width * FLOOR_SCALE,
      height: bitmap.rows * FLOOR_SCALE,
    };
  } else {
    // A da esquerda à esquerda, a da direita à direita: as duas imagens têm a mesma altura.
    const left = wallSurface(SAMPLE, 1, () => art).bitmap;
    const right = wallSurface(SAMPLE, 0, () => art).bitmap;
    const width = left.width + right.width;
    const url = draw(width, left.rows, (image) => {
      const pixels = [spriteRgba(left), spriteRgba(right)];
      for (let y = 0; y < left.rows; y++) {
        for (let x = 0; x < width; x++) {
          const isLeft = x < left.width;
          const source = isLeft ? pixels[0]! : pixels[1]!;
          const w = isLeft ? left.width : right.width;
          const from = (y * w + (isLeft ? x : x - left.width)) * 4;
          const to = (y * width + x) * 4;
          for (let c = 0; c < 3; c++) {
            image.data[to + c] = source[from + c]! * (isLeft ? SHADE[c]! : 1);
          }
          image.data[to + 3] = source[from + 3]!;
        }
      }
    });
    cached = { url, width: width * WALL_SCALE, height: left.rows * WALL_SCALE };
  }
  photos.set(name, cached);
  return cached;
}

/** Amostra do piso ou da parede (o nome da textura é o id do item), em pixel art nítida. */
export function FinishPhoto({ name }: { name: string }) {
  const { url, width, height } = photo(name);
  return (
    <span className="finish-photo">
      <img src={url} alt="" width={width} height={height} />
    </span>
  );
}
