import type { Stars } from '@inquilinos/shared';

/** Estrelas de status: as que tem acesas, as que faltam apagadas. */
export function StarRating({ stars }: { stars: Stars }) {
  return (
    <span className="stars" role="img" aria-label={`${stars} de 5 estrelas`}>
      {'★'.repeat(stars)}
      <span className="stars-off">{'★'.repeat(5 - stars)}</span>
    </span>
  );
}
