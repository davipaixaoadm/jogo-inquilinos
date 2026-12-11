"""
Racks de 1 a 5 estrelas (itens rack-f1-1 a rack-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/racks.py

2 tiles de largura (x) e 1 de fundo (y), portas e vãos virados para a frente
(face +y); de costas aparece o fundo do móvel. Têm tampo (`a.surface`, a
altura dele em px): a TV, o abajur e outros itens pequenos ficam em cima, um
por tile. Por isso o tampo fica livre: nada desenhado em cima dele.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

PRETO = (2, 2, 1)


def estrela1(back=False):
    """Tábua de madeira apoiada em duas pilhas de tijolos."""
    a = Art('rack-f1-1', 2, 1, 7, back=back)
    for x0 in (0.28, 1.42):  # duas pilhas de 2 tijolos
        for h in (0, 3):
            a.box(x0, x0 + 0.30, 0.32, 0.72, h, h + 3, 14, 13, 12)
    plank = a.box(0.12, 1.88, 0.22, 0.80, 6, 7, 10, 9, 8)
    a.line((0.20, 0.80, 6.5), (1.80, 0.80, 6.5), 9, plank)
    a.surface = 7
    return a


def estrela2(back=False):
    """Rack de MDP com 3 vãos, 2 portas e um aparelho de DVD."""
    a = Art('rack-f1-2', 2, 1, 7, back=back)
    rack = a.box(0.10, 1.90, 0.20, 0.86, 0, 7, 10, 9, 8)
    if not back:
        for x in (0.70, 1.30):  # 3 vãos
            a.line((x, 0.86, 0.5), (x, 0.86, 6.5), 8, rack)
        a.rect_y(0.74, 1.26, 0.86, 1, 6, 7, rack)  # vão aberto
        a.rect_y(0.78, 1.22, 0.86, 1.5, 2.8, 2, rack)  # DVD
        a.dot((1.10, 0.86, 2), 17, rack)
        for x in (0.64, 1.36):  # puxadores
            a.line((x, 0.86, 3.5), (x, 0.86, 4.5), 7, rack)
    a.surface = 7
    return a


def estrela3(back=False):
    """Rack baixo de madeira com 2 portas e pés."""
    a = Art('rack-f1-3', 2, 1, 7, back=back)
    for x in (0.16, 1.78):
        for y in (0.28, 0.76):
            a.box(x, x + 0.06, y, y + 0.06, 0, 1, 7, 7, 7)
    rack = a.box(0.10, 1.90, 0.24, 0.86, 1, 7, 9, 8, 7)
    if not back:
        a.line((1.00, 0.86, 1.5), (1.00, 0.86, 6.5), 7, rack)  # 2 portas
        for x in (0.92, 1.08):
            a.line((x, 0.86, 3.8), (x, 0.86, 4.6), 11, rack)
    a.surface = 7
    return a


def estrela4(back=False):
    """Rack branco com nichos, gavetas, videogame e filmes."""
    a = Art('rack-f1-4', 2, 1, 6, back=back)
    rack = a.box(0.04, 1.96, 0.22, 0.86, 0, 6, 6, 5, 4)
    if not back:
        a.rect_y(0.12, 0.70, 0.86, 1, 5, 2, rack)  # nichos
        a.rect_y(1.30, 1.88, 0.86, 1, 5, 2, rack)
        a.rect_y(1.40, 1.72, 0.86, 1.5, 2.8, 6, rack)  # videogame
        a.dot((1.46, 0.86, 2.2), 21, rack)
        a.rect_y(0.22, 0.40, 0.86, 3.5, 4.5, 3, rack)  # filmes
        a.rect_y(0.46, 0.58, 0.86, 1.5, 4.5, 13, rack)
        a.line((0.72, 0.86, 3), (1.28, 0.86, 3), 4, rack)  # gavetas
        a.line((0.94, 0.86, 4.5), (1.06, 0.86, 4.5), 3, rack)
        a.line((0.94, 0.86, 1.8), (1.06, 0.86, 1.8), 3, rack)
    a.surface = 6
    return a


def estrela5(back=False):
    """Painel de madeira ripada com rack suspenso e fita de LED."""
    a = Art('rack-f1-5', 2, 1, 30, back=back)
    wall = a.box(0.02, 1.98, 0.02, 0.12, 0, 30, 10, 9, 8)  # painel ripado
    if not back:
        x = 0.12
        while x < 1.96:
            a.line((x, 0.12, 0.5), (x, 0.12, 29.5), 8, wall)
            x += 0.12
    rack = a.box(0.12, 1.88, 0.12, 0.80, 4, 9, 8, 7, 7)  # rack suspenso
    if not back:
        for x in (0.70, 1.30):
            a.line((x, 0.80, 4.5), (x, 0.80, 8.5), 7, rack)
        a.line((0.16, 0.80, 4.6), (1.84, 0.80, 4.6), 23, rack)  # fita de LED
    a.surface = 9
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
