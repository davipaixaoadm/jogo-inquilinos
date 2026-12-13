import { spriteRgba } from '../art/sprite';
import { furnitureArt } from '../furniture/art';

/** Escala da foto: a mesma para todos, para dar para comparar o tamanho dos itens. */
const PHOTO_SCALE = 1.5;

interface Photo {
  url: string;
  width: number;
  height: number;
}

const photos = new Map<string, Photo>();

/** Imagem do desenho de frente do item (feita uma vez por item). */
function photo(typeId: string): Photo {
  let cached = photos.get(typeId);
  if (!cached) {
    const sprite = furnitureArt(typeId, 0);
    const canvas = document.createElement('canvas');
    canvas.width = sprite.width;
    canvas.height = sprite.rows;
    const image = new ImageData(spriteRgba(sprite), sprite.width, sprite.rows);
    canvas.getContext('2d')?.putImageData(image, 0, 0);
    cached = { url: canvas.toDataURL(), width: sprite.width, height: sprite.rows };
    photos.set(typeId, cached);
  }
  return cached;
}

/** Só a imagem do item, sem a moldura (cabe na amostra da reforma). */
export function ItemImage({ typeId, scale = PHOTO_SCALE }: { typeId: string; scale?: number }) {
  const { url, width, height } = photo(typeId);
  return <img src={url} alt="" width={width * scale} height={height * scale} />;
}

/** Foto do item do catálogo, em pixel art nítida. */
export function ItemPhoto({ typeId }: { typeId: string }) {
  const { url, width, height } = photo(typeId);
  return (
    <span className="item-photo">
      <img src={url} alt="" width={width * PHOTO_SCALE} height={height * PHOTO_SCALE} />
    </span>
  );
}
