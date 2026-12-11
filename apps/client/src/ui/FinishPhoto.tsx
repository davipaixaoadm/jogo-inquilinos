import { createRoom } from '@inquilinos/shared';
import { spriteRgba } from '../art/sprite';
import { floorSurface } from '../game/surfaces';
import { surfaceArt } from '../surfaces/art';

/** Amostra: um pedaço de 2 × 2 tiles, ampliado como a foto dos móveis. */
const SAMPLE = createRoom(2, 2);
const PHOTO_SCALE = 1.5;

interface Photo {
  url: string;
  width: number;
  height: number;
}

const photos = new Map<string, Photo>();

/** Imagem de um pedaço de piso com a textura (feita uma vez por textura). */
function photo(name: string): Photo {
  let cached = photos.get(name);
  if (!cached) {
    const art = surfaceArt(name);
    const { bitmap } = floorSurface(SAMPLE, () => art);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.rows;
    const image = new ImageData(spriteRgba(bitmap), bitmap.width, bitmap.rows);
    canvas.getContext('2d')?.putImageData(image, 0, 0);
    cached = { url: canvas.toDataURL(), width: bitmap.width, height: bitmap.rows };
    photos.set(name, cached);
  }
  return cached;
}

/** Amostra do piso (o nome da textura é o id do item), em pixel art nítida. */
export function FinishPhoto({ name }: { name: string }) {
  const { url, width, height } = photo(name);
  return (
    <img
      className="finish-photo"
      src={url}
      alt=""
      width={width * PHOTO_SCALE}
      height={height * PHOTO_SCALE}
    />
  );
}
