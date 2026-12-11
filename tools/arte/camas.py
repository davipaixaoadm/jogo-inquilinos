"""
Camas de solteiro de 1 a 5 estrelas (itens cama-1 a cama-5 do catálogo).
Rode da raiz do repositório: python3 tools/arte/camas.py
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

def back_panel(a, owner, x0, x1, h0, h1, c):
    """Moldura nas costas da cabeceira (face y=0): só aparece na vista de costas."""
    a.line((x0, 0, h0), (x1, 0, h0), c, owner)
    a.line((x0, 0, h1), (x1, 0, h1), c, owner)
    a.line((x0, 0, h0), (x0, 0, h1), c, owner)
    a.line((x1, 0, h0), (x1, 0, h1), c, owner)


def legs(a, h, top, left, right, s=0.09, m=0.05, y0=0.05, y1=1.95):
    for x in (m, 1 - m - s):
        for y in (y0, y1 - s):
            a.box(x, x + s, y, y + s, 0, h, top, left, right)


def estrela1(back=False):
    """Colchão velho direto no chão, manchado e remendado, travesseiro murcho,
    coberta fina embolada no pé."""
    a = Art('cama-1', 1, 2, 12, back=back)
    m = a.box(0.08, 0.92, 0.08, 1.92, 0, 4, 4, 3, 2)
    a.box(0.55, 0.80, 1.05, 1.25, 4, 4.01, 5, 5, 5, outline=False)  # remendo
    a.spot((0.35, 0.95, 4), 2.6, 1.4, 10, m)
    a.spot((0.62, 0.62, 4), 1.6, 1.0, 10, m)
    a.dot((0.40, 1.05, 4), 9, m)
    a.box(0.20, 0.72, 0.16, 0.44, 4, 6, 5, 4, 3, inset=0.05)
    c = a.box(0.10, 0.94, 1.42, 1.90, 3, 6.5, 17, 16, 16, inset=0.04, over=2)
    a.line((0.25, 1.55, 6.5), (0.80, 1.66, 6.5), 16, c)
    return a


def estrela2(back=False):
    """Estrado baixo de madeira simples, colchão fino, lençol branco, coberta verde."""
    a = Art('cama-2', 1, 2, 16, back=back)
    legs(a, 3, 9, 8, 7)
    a.box(0.05, 0.95, 0.05, 1.95, 3, 6, 10, 9, 8)
    a.box(0.08, 0.92, 0.08, 1.92, 6, 9, 6, 5, 4)
    a.box(0.18, 0.82, 0.14, 0.46, 9, 11.5, 6, 5, 5, inset=0.05)
    c = a.box(0.06, 0.94, 0.72, 1.94, 5, 10, 18, 17, 16, over=2)
    a.line((0.10, 1.30, 10), (0.90, 1.30, 10), 17, c)
    return a


def estrela3(back=False):
    """Cama de solteiro padrão: cabeceira de madeira, coberta azul com lençol dobrado."""
    a = Art('cama-3', 1, 2, 24, back=back)
    hb = a.box(0.06, 0.94, 0.00, 0.12, 0, 20, 10, 9, 8)
    for h in (7, 13.5):
        a.line((0.06, 0, h), (0.94, 0, h), 8, hb)  # tábuas (costas)
    a.box(0.06, 0.94, 0.12, 1.94, 0, 7, 9, 9, 8)
    a.box(0.08, 0.92, 0.12, 1.92, 7, 11, 6, 5, 4)
    a.box(0.16, 0.84, 0.18, 0.55, 11, 14.5, 6, 5, 5, inset=0.05)
    a.box(0.06, 0.94, 0.68, 1.94, 6, 12, 21, 20, 19)
    a.box(0.06, 0.94, 0.68, 0.84, 11.2, 12.8, 6, 5, 5, over=2)
    return a


def estrela4(back=False):
    """Confortável: cama box (base estofada até o chão), cabeceira estofada com
    botões, colchão alto, edredom fofo, travesseiro grande, almofada e manta."""
    a = Art('cama-4', 1, 2, 28, back=back)
    # A cabeceira vem primeiro: está atrás de tudo.
    hb = a.box(0.04, 0.96, 0.00, 0.14, 0, 25, 5, 4, 3)
    for h in (11, 16, 21):
        for x in (0.22, 0.50, 0.78):
            a.dot((x, 0.14, h), 2, hb)
    for h in (13.5, 18.5):
        for x in (0.36, 0.64):
            a.dot((x, 0.14, h), 2, hb)
    back_panel(a, hb, 0.14, 0.86, 3, 22, 3)
    a.box(0.05, 0.95, 0.14, 1.95, 0, 1.5, 2, 2, 2)  # rodapé escuro da base
    base = a.box(0.04, 0.96, 0.14, 1.96, 1.5, 8, 4, 4, 3)
    a.line((0.04, 1.96, 4.5), (0.96, 1.96, 4.5), 3, base)
    a.line((0.96, 0.14, 4.5), (0.96, 1.96, 4.5), 2, base)
    m = a.box(0.06, 0.94, 0.14, 1.94, 8, 13, 6, 5, 4)
    a.line((0.94, 0.14, 10.5), (0.94, 1.94, 10.5), 5, m)
    a.box(0.12, 0.88, 0.17, 0.50, 13, 18.5, 6, 5, 5, inset=0.07)
    d = a.box(0.03, 0.97, 0.66, 1.97, 7, 15, 21, 20, 19, inset=0.04)
    a.line((0.10, 1.22, 15), (0.90, 1.22, 15), 20, d)
    a.box(0.05, 0.95, 0.68, 0.84, 14.2, 15.8, 6, 5, 5, inset=0.02, over=2)
    a.box(0.28, 0.72, 0.50, 0.70, 14.5, 19.5, 22, 10, 9, inset=0.05, over=2)
    # De costas, a manta vai até o pé: sobraria 1 px de edredom atrás dela.
    t = a.box(0.02, 0.98, 1.58, 1.92 if back else 1.80, 13, 16.2, 19, 19, 19, inset=0.02, over=3)
    a.line((0.06, 1.69, 16.2), (0.94, 1.69, 16.2), 20, t)
    return a


def estrela5(back=False):
    """Muito confortável: cama box alta com base de couro, cabeceira alta
    estofada em caramelo com botões e acabamento de madeira escura, edredom
    vinho com debrum branco, travesseiro grande, almofadas e peseira."""
    a = Art('cama-5', 1, 2, 32, back=back)
    # A cabeceira vem primeiro: está atrás de tudo.
    hb = a.box(0.02, 0.98, 0.00, 0.16, 0, 28.5, 11, 10, 9)
    for h in (11, 16, 21, 26):
        for x in (0.20, 0.50, 0.80):
            a.dot((x, 0.16, h), 8, hb)
    for h in (13.5, 18.5, 23.5):
        for x in (0.35, 0.65):
            a.dot((x, 0.16, h), 8, hb)
    back_panel(a, hb, 0.12, 0.88, 3, 25.5, 9)
    a.box(0.00, 1.00, 0.00, 0.18, 28.5, 30.5, 8, 7, 7)
    a.box(0.04, 0.96, 0.18, 1.96, 0, 1.5, 7, 7, 7)  # rodapé de madeira
    base = a.box(0.03, 0.97, 0.18, 1.97, 1.5, 9, 9, 8, 7)
    a.line((0.03, 1.97, 5), (0.97, 1.97, 5), 7, base)
    a.line((0.97, 0.18, 5), (0.97, 1.97, 5), 7, base)
    m = a.box(0.05, 0.95, 0.18, 1.95, 9, 14, 6, 5, 4)
    a.line((0.95, 0.18, 11.5), (0.95, 1.95, 11.5), 5, m)
    a.box(0.10, 0.90, 0.19, 0.50, 14, 19.5, 6, 5, 5, inset=0.07)
    d = a.box(0.02, 0.98, 0.72, 1.98, 8, 16, 13, 12, 12, inset=0.04)
    a.line((0.08, 1.88, 16), (0.92, 1.88, 16), 14, d)
    a.line((0.92, 0.90, 16), (0.92, 1.88, 16), 14, d)
    a.box(0.04, 0.96, 0.74, 0.88, 15.2, 16.8, 6, 5, 5, inset=0.02, over=2)
    a.box(0.10, 0.52, 0.50, 0.72, 15.5, 21, 14, 13, 12, inset=0.05, over=2)
    a.box(0.50, 0.90, 0.56, 0.76, 15.5, 20, 11, 10, 9, inset=0.05, over=2)
    # De costas, a peseira vai até o pé (como a manta da cama 4).
    p = a.box(0.01, 0.99, 1.50, 1.90 if back else 1.72, 15, 17.2, 11, 10, 9, inset=0.02, over=3)
    a.line((0.05, 1.61, 17.2), (0.95, 1.61, 17.2), 9, p)
    return a


if __name__ == '__main__':
    # --costas PASTA: grava também a vista de costas (prévia, por enquanto)
    back_dir = sys.argv[sys.argv.index('--costas') + 1] if '--costas' in sys.argv else None
    for f in (estrela1, estrela2, estrela3, estrela4, estrela5):
        for back in ((False, True) if back_dir else (False,)):
            art = f(back)
            art.outline()
            art.save(os.path.join(back_dir if back else OUT, f'{art.name}.json'))
            print(art.name, 'costas' if back else 'frente')
