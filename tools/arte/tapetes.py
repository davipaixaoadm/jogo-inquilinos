"""
Tapetes de 1 a 5 estrelas (itens tapete-f1-1 a tapete-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/tapetes.py

Ocupam 2 tiles de largura e 3 de fundo, na camada do piso: o avatar anda por
cima e os outros móveis ficam em cima (ver docs/GDD.md). São planos e com o
desenho simétrico, então saem só de frente e no jogo giram em 2 posições.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

# Tapete: de x 0.10 a 1.90 e de y 0.12 a 2.88, com 1 px de altura.
X0, X1, Y0, Y1 = 0.10, 1.90, 0.12, 2.88
H = 1
CX, CY = (X0 + X1) / 2, (Y0 + Y1) / 2


def rug(a, c):
    return a.box(X0, X1, Y0, Y1, 0, H, *c)


def band(a, owner, y0, y1, c, x0=X0, x1=X1):
    """Faixa de um lado ao outro (de x0 a x1), de y0 a y1."""
    a.rect_top(x0, x1, y0, y1, H, c, owner)


def frame(a, owner, inset, width, c):
    """Moldura retangular a `inset` da borda, com a largura dada."""
    x0, x1, y0, y1 = X0 + inset, X1 - inset, Y0 + inset, Y1 - inset
    band(a, owner, y0, y0 + width, c, x0, x1)
    band(a, owner, y1 - width, y1, c, x0, x1)
    band(a, owner, y0, y1, c, x0, x0 + width)
    band(a, owner, y0, y1, c, x1 - width, x1)


def diamond(a, owner, cx, cy, rx, ry, c):
    """Losango no chão, com o centro e os raios nos eixos x e y."""
    y = cy - ry
    while y <= cy + ry + 1e-9:
        half = rx * (1 - abs(y - cy) / ry)
        if half > 0.005:
            a.line((cx - half, y, H), (cx + half, y, H), c, owner)
        y += 0.02


def fringe(a, c, step=0.12, length=0.08, skip=()):
    """Franjas nas duas pontas curtas (y do fundo e y da frente)."""
    x, i = X0 + 0.06, 0
    while x < X1 - 0.04:
        for y, d in ((Y0, -length), (Y1, length)):
            if (i, y) not in skip:
                a.line((x, y, 0.4), (x, y + d, 0.2), c)
        x += step
        i += 1


def noise(i):
    """Número de 0 a 1 que parece aleatório, mas é sempre o mesmo."""
    return ((i * 1103515245 + 12345) >> 8) % 1000 / 1000


def estrela1():
    """Tapete de retalhos desbotado, com a ponta desfiada e uma mancha de
    café."""
    a = Art('tapete-f1-1', 2, 3, 2)
    body = rug(a, (23, 11, 10))
    colors = (15, 21, 23, 18, 24, 5, 21, 15, 18, 23, 24)
    y, k = Y0, 0
    while y < Y1 - 1e-9:
        y1 = min(y + 0.20 + 0.08 * noise(k), Y1)
        band(a, body, y, y1, colors[k % len(colors)])
        y, k = y1 + 0.02, k + 1
    a.spot((1.30, 2.10, H), 3.0, 1.8, 10, body)  # mancha de café
    a.spot((1.36, 2.06, H), 1.6, 1.0, 9, body)
    fringe(a, 4, step=0.15, skip={(2, Y1), (3, Y1), (7, Y0)})  # desfiada
    return a


def estrela2():
    """Tapete felpudo cinza, macio, que solta pelo."""
    a = Art('tapete-f1-2', 2, 3, 2)
    body = rug(a, (5, 4, 4))
    i = 0
    y = Y0 + 0.06
    while y < Y1 - 0.04:
        x = X0 + 0.05 + 0.05 * (i % 2)
        while x < X1 - 0.04:
            r = noise(i)
            jx, jy = (noise(i + 700) - 0.5) * 0.08, (noise(i + 900) - 0.5) * 0.06
            if r < 0.28:
                a.dot((x + jx, y + jy, H), 4, body)
            elif r > 0.86:
                a.dot((x + jx, y + jy, H), 6, body)
            x += 0.11
            i += 1
        y += 0.09
    for x, y in ((0.50, 3.0), (1.70, 0.05), (0.04, 1.6)):  # pelos soltos
        a.dot((x, y, 0.2), 5)
    return a


def estrela3():
    """Tapete geométrico de losangos em bege e terracota."""
    a = Art('tapete-f1-3', 2, 3, 2)
    body = rug(a, (24, 11, 10))
    frame(a, body, 0.08, 0.14, 14)
    frame(a, body, 0.30, 0.04, 10)
    for cy in (0.86, 1.50, 2.14):  # losangos do meio
        diamond(a, body, CX, cy, 0.46, 0.30, 14)
        diamond(a, body, CX, cy, 0.24, 0.16, 24)
        diamond(a, body, CX, cy, 0.10, 0.07, 8)
    for cx in (0.48, 1.52):  # losangos pequenos dos lados
        for cy in (1.18, 1.82):
            diamond(a, body, cx, cy, 0.10, 0.10, 10)
    return a


def estrela4():
    """Tapete de sisal natural com borda de couro."""
    a = Art('tapete-f1-4', 2, 3, 2)
    body = rug(a, (11, 10, 9))
    y = Y0 + 0.24
    while y < Y1 - 0.2:  # trama
        a.line((X0 + 0.22, y, H), (X1 - 0.22, y, H), 10, body)
        y += 0.14
    x = X0 + 0.26
    while x < X1 - 0.2:
        a.line((x, Y0 + 0.22, H), (x, Y1 - 0.22, H), 10, body)
        x += 0.20
    frame(a, body, 0.0, 0.14, 7)  # couro
    frame(a, body, 0.15, 0.02, 9)  # costura
    return a


def estrela5():
    """Tapete persa de seda feito à mão, com medalhão dourado e franjas."""
    a = Art('tapete-f1-5', 2, 3, 2)
    body = rug(a, (13, 12, 12))
    frame(a, body, 0.06, 0.20, 19)  # barra azul
    frame(a, body, 0.15, 0.02, 22)
    frame(a, body, 0.30, 0.03, 22)
    diamond(a, body, CX, CY, 0.62, 0.86, 19)  # medalhão
    diamond(a, body, CX, CY, 0.44, 0.62, 22)
    diamond(a, body, CX, CY, 0.30, 0.42, 12)
    diamond(a, body, CX, CY, 0.12, 0.18, 22)
    for cx in (X0 + 0.32, X1 - 0.32):  # cantos
        for cy in (Y0 + 0.32, Y1 - 0.32):
            diamond(a, body, cx, cy, 0.22, 0.30, 19)
    for cx, cy in ((0.50, 1.50), (1.50, 1.50), (CX, 0.74), (CX, 2.26)):  # flores
        a.dot((cx, cy, H), 15, body)
    fringe(a, 6, step=0.10)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(lambda back, m=model: m(), OUT, with_back=False)
