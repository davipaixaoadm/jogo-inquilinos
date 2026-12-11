"""
Geladeiras de 1 a 5 estrelas (itens geladeira-1 a geladeira-5 do catálogo).
Rode da raiz do repositório: python3 tools/arte/geladeiras.py

Ocupam 1 tile, encostadas no fundo (y baixo). A frente (portas) é a face +y,
como o pé da cama.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


def fill_front(a, x0, x1, y, h0, h1, c, only):
    """Retângulo pintado na face da frente (plano y), de x0 a x1 e h0 a h1."""
    h = h0
    while h <= h1:
        a.line((x0, y, h), (x1, y, h), c, only)
        h += 0.5


def coil(a, owner, x0, x1, y, h0, h1):
    """Serpentina preta nas costas (plano y): só aparece na vista de costas."""
    a.line((x0, y, h0), (x0, y, h1), 2, owner)
    a.line((x1, y, h0), (x1, y, h1), 2, owner)
    h = h0
    while h <= h1:
        a.line((x0, y, h), (x1, y, h), 2, owner)
        h += 2


def vent(a, owner, x0, x1, y, h0, h1):
    """Grade de ventilação escura nas costas, embaixo."""
    fill_front(a, x0, x1, y, h0, h1, 2, owner)
    h = h0 + 1
    while h < h1:
        a.line((x0, y, h), (x1, y, h), 1, owner)
        h += 1.5


def estrela1(back=False):
    """Frigobar velho: baixinho, branco encardido e amarelado, ferrugem
    embaixo, adesivo desbotado e puxador gasto."""
    a = Art('geladeira-1', 1, 1, 17, back=back)
    body = a.box(0.16, 0.84, 0.16, 0.80, 0, 16, 6, 5, 4, inset=0.02)
    door = a.box(0.18, 0.82, 0.80, 0.83, 1, 15, 6, 5, 4)
    a.spot((0.62, 0.40, 16), 1.6, 0.8, 23, body)  # amarelado
    a.spot((0.40, 0.83, 5), 1.4, 1.2, 23, door)
    a.line((0.28, 0.83, 9), (0.28, 0.83, 12), 3, door)  # puxador
    a.spot((0.66, 0.83, 2.5), 2.2, 1.2, 9, door)  # ferrugem
    a.spot((0.36, 0.83, 2.0), 1.2, 0.8, 10, door)
    a.spot((0.84, 0.50, 2.0), 1.6, 1.0, 9, body)
    a.dot((0.84, 0.30, 4), 10, body)
    a.spot((0.66, 0.83, 11), 1.3, 1.3, 21, door)  # adesivo desbotado
    a.line((0.48, 0.83, 5.5), (0.58, 0.83, 6.5), 4, door)  # amassado
    # costas: serpentina, motor e mais ferrugem
    coil(a, body, 0.30, 0.70, 0.16, 5, 13)
    a.spot((0.34, 0.16, 2.0), 1.8, 1.0, 9, body)
    a.box(0.52, 0.74, 0.10, 0.16, 0, 3.5, 2, 2, 1)
    return a


def estrela2(back=False):
    """Geladeira simples: uma porta só, branca, pezinhos, puxador curto."""
    a = Art('geladeira-2', 1, 1, 27, back=back)
    for x in (0.18, 0.76):
        for y in (0.18, 0.72):
            a.box(x, x + 0.06, y, y + 0.06, 0, 1.5, 2, 2, 2)
    body = a.box(0.14, 0.86, 0.14, 0.80, 1.5, 26, 6, 5, 4, inset=0.03)
    door = a.box(0.16, 0.84, 0.80, 0.83, 2.5, 25, 6, 5, 4)
    coil(a, body, 0.28, 0.72, 0.14, 8, 22)  # costas
    a.box(0.50, 0.74, 0.08, 0.14, 1.5, 5.5, 2, 2, 1)
    a.line((0.26, 0.83, 15), (0.26, 0.83, 20), 3, door)  # puxador
    a.dot((0.55, 0.83, 23), 4, door)  # marca
    return a


def estrela3(back=False):
    """Geladeira duplex: congelador em cima, duas portas, branca, um ímã."""
    a = Art('geladeira-3', 1, 1, 31, back=back)
    a.box(0.13, 0.87, 0.12, 0.80, 0, 1.5, 2, 2, 2)  # rodapé
    body = a.box(0.12, 0.88, 0.10, 0.80, 1.5, 30, 6, 5, 4, inset=0.02)
    top = a.box(0.14, 0.86, 0.80, 0.83, 21.5, 29, 6, 5, 4)
    coil(a, body, 0.26, 0.74, 0.10, 9, 25)  # costas
    a.box(0.50, 0.76, 0.04, 0.10, 1.5, 6, 2, 2, 1)
    low = a.box(0.14, 0.86, 0.80, 0.83, 2.5, 21, 6, 5, 4)
    a.line((0.24, 0.83, 23), (0.24, 0.83, 26), 3, top)  # puxadores
    a.line((0.24, 0.83, 14), (0.24, 0.83, 19), 3, low)
    a.spot((0.62, 0.83, 16), 1.0, 1.0, 14, low)  # ímã
    return a


def estrela4(back=False):
    """Geladeira inverse inox: freezer em gaveta embaixo, puxadores longos,
    painel digital e brilho do inox."""
    a = Art('geladeira-4', 1, 1, 33, back=back)
    a.box(0.11, 0.89, 0.10, 0.80, 0, 1.5, 2, 2, 2)  # rodapé
    body = a.box(0.10, 0.90, 0.08, 0.80, 1.5, 32, 5, 4, 3, inset=0.02)
    top = a.box(0.12, 0.88, 0.80, 0.83, 12.5, 31, 5, 4, 3)
    low = a.box(0.12, 0.88, 0.80, 0.83, 2.5, 12, 5, 4, 3)
    for door, h0, h1 in ((top, 13, 30.5), (low, 3, 11.5)):
        a.line((0.74, 0.83, h0), (0.82, 0.83, h1), 5, door)  # brilho
    a.line((0.90, 0.20, 16), (0.90, 0.40, 30), 4, body)
    vent(a, body, 0.22, 0.78, 0.08, 3, 9)  # costas
    a.line((0.30, 0.08, 16), (0.38, 0.08, 29), 5, body)
    a.box(0.18, 0.22, 0.83, 0.86, 15, 27, 6, 5, 4)  # puxador da porta
    a.box(0.24, 0.76, 0.83, 0.86, 9, 10, 6, 5, 4)  # puxador da gaveta
    fill_front(a, 0.50, 0.66, 0.83, 26, 27.5, 2, top)  # painel
    a.dot((0.55, 0.83, 27), 21, top)
    return a


def estrela5(back=False):
    """Geladeira side by side em inox escuro: mais larga, duas portas lado a
    lado, puxadores longos claros e dispenser de água com luz azul."""
    a = Art('geladeira-5', 1, 1, 35, back=back)
    a.box(0.05, 0.95, 0.08, 0.80, 0, 1.5, 1, 1, 1)  # rodapé
    body = a.box(0.04, 0.96, 0.06, 0.80, 1.5, 34, 4, 3, 2, inset=0.02)
    left = a.box(0.06, 0.49, 0.80, 0.83, 2.5, 33, 4, 3, 2)
    right = a.box(0.51, 0.94, 0.80, 0.83, 2.5, 33, 4, 3, 2)
    for door, x in ((left, 0.13), (right, 0.62)):
        a.line((x, 0.83, 4), (x + 0.12, 0.83, 31), 4, door)  # brilho
    a.line((0.96, 0.20, 18), (0.96, 0.40, 32), 3, body)
    vent(a, body, 0.18, 0.82, 0.06, 3, 10)  # costas
    a.line((0.26, 0.06, 16), (0.36, 0.06, 31), 3, body)
    fill_front(a, 0.14, 0.34, 0.83, 16, 23, 1, left)  # nicho do dispenser
    a.line((0.17, 0.83, 22), (0.31, 0.83, 22), 21, left)  # luz
    a.dot((0.24, 0.83, 19), 20, left)  # bica
    a.box(0.43, 0.46, 0.83, 0.86, 11, 29, 6, 5, 4)  # puxadores
    a.box(0.54, 0.57, 0.83, 0.86, 11, 29, 6, 5, 4)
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
