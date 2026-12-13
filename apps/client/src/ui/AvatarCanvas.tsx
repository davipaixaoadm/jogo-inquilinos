import { useEffect, useRef } from 'react';
import type { AvatarImage } from '../avatar/compose';

/** Linhas da imagem a mostrar (um recorte, para a miniatura de uma peça). */
export interface AvatarCrop {
  top: number;
  rows: number;
}

/**
 * Desenho do avatar num canvas do tamanho da arte, aumentado pelo CSS sem
 * borrar (`image-rendering: pixelated`). Espelhado, olha para a esquerda.
 */
export function AvatarCanvas({
  image,
  scale,
  mirrored = false,
  crop,
}: {
  image: AvatarImage;
  scale: number;
  mirrored?: boolean;
  crop?: AvatarCrop;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const top = crop?.top ?? 0;
  const rows = crop?.rows ?? image.rows;

  useEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    const start = top * image.width * 4;
    const pixels = image.rgba.slice(start, start + rows * image.width * 4);
    context.putImageData(new ImageData(pixels, image.width, rows), 0, 0);
  }, [image, top, rows]);

  return (
    <canvas
      ref={ref}
      className="avatar-canvas"
      width={image.width}
      height={rows}
      aria-hidden="true"
      style={{
        width: image.width * scale,
        height: rows * scale,
        transform: mirrored ? 'scaleX(-1)' : undefined,
      }}
    />
  );
}
