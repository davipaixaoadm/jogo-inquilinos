import type { ReactNode } from 'react';

/** Painel que sobe de baixo, com título e botão de fechar. Tocar fora fecha. */
export function Sheet({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  /** Linha curta embaixo do título. */
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="sheet-subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="sheet-close" onClick={onClose}>
            Fechar
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
