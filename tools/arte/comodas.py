"""
Cômodas de 1 a 5 estrelas (itens comoda-f1-1 a comoda-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/comodas.py

Ocupam 1 tile, encostadas no fundo (y baixo). As gavetas ficam na frente
(face +y); as costas mostram o fundo do móvel.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

# Corpo: de x 0.08 a 0.92, de y 0.16 (fundo) a 0.78 (frente).
X0, X1 = 0.08, 0.92
BACK, FRONT = 0.16, 0.78


def across(a, owner, h, c, x0=X0 + 0.02, x1=X1 - 0.02, y=FRONT):
    """Emenda horizontal entre gavetas, na frente."""
    a.line((x0, y, h), (x1, y, h), c, owner)


def seam(a, owner, x, h0, h1, c, y=FRONT):
    """Emenda vertical entre gavetas, na frente."""
    a.line((x, y, h0), (x, y, h1), c, owner)


def back_panel(a, owner, h0, h1, c):
    """Fundo do móvel (plano y = BACK): só aparece de costas.

    Só desenha de costas: de frente, a borda do fundo vazaria pelas quinas
    de cima e da direita (fica a menos de 1 px da superfície)."""
    if not a.back:
        return
    a.rect_y(X0 + 0.04, X1 - 0.04, BACK, h0, h1, c, owner)


def estrela1(back=False):
    """Gaveteiro de plástico de 4 gavetas coloridas com rodinhas, uma delas
    emperrada meio aberta, com roupa aparecendo."""
    a = Art('comoda-f1-1', 1, 1, 16, back=back)
    x0, x1, y0, y1 = 0.22, 0.78, 0.26, 0.74
    for x in (x0 + 0.02, x1 - 0.08):  # rodinhas
        for y in (y0 + 0.02, y1 - 0.08):
            a.box(x, x + 0.06, y, y + 0.06, 0, 1, 2, 2, 2)
    body = a.box(x0, x1, y0, y1, 1, 15, 6, 5, 4)
    rows = ((1.6, 4.6, 21), (4.9, 7.9, 15), (8.2, 11.2, 18), (11.5, 14.5, 23))
    for i, (h0, h1, c) in enumerate(rows):
        if i == 1:
            continue  # a emperrada sai da frente
        a.rect_y(x0 + 0.04, x1 - 0.04, y1, h0, h1, c, body)
        a.line((0.44, y1, h1 - 0.8), (0.56, y1, h1 - 0.8), 3, body)  # pegador
    h0, h1, c = rows[1]
    d = a.box(x0 + 0.04, x1 - 0.04, y1 - 0.10, y1 + 0.12, h0, h1, c, c, 14)
    a.line((0.44, y1 + 0.12, h1 - 0.8), (0.56, y1 + 0.12, h1 - 0.8), 3, d)
    a.spot((0.40, y1 + 0.02, h1), 1.6, 0.8, 20, d)  # roupa aparecendo
    a.spot((0.60, y1 + 0.06, h1), 1.2, 0.6, 6, d)
    if not back:
        a.dot((0.30, y1, 13), 13, body)  # adesivo
    return a


def estrela2(back=False):
    """Cômoda de MDP branca de 3 gavetas, com puxadores de plástico."""
    a = Art('comoda-f1-2', 1, 1, 16, back=back)
    a.box(X0 + 0.04, X1 - 0.04, BACK + 0.04, FRONT - 0.04, 0, 1, 3, 3, 3)  # rodapé
    body = a.box(X0, X1, BACK, FRONT, 1, 15, 6, 5, 4)
    for h in (5.5, 10):
        across(a, body, h, 4)
    for h in (3.8, 8.3, 12.8):
        a.line((0.45, FRONT, h), (0.55, FRONT, h), 2, body)
    back_panel(a, body, 1.5, 14.5, 10)
    return a


def estrela3(back=False):
    """Cômoda de madeira de pinus com 2 gavetinhas e 2 gavetas, puxadores de
    metal, toalhinha de crochê e porta-retrato."""
    a = Art('comoda-f1-3', 1, 1, 20, back=back)
    for x in (X0 + 0.02, X1 - 0.08):
        for y in (BACK + 0.02, FRONT - 0.08):
            a.box(x, x + 0.06, y, y + 0.06, 0, 1, 10, 10, 9)
    body = a.box(X0, X1, BACK, FRONT, 1, 14.8, 11, 10, 9)
    top = a.box(X0 - 0.02, X1 + 0.02, BACK - 0.02, FRONT + 0.02, 14.8, 16, 11, 10, 9)
    for h in (5.6, 10.2):
        across(a, body, h, 9)
    seam(a, body, 0.50, 10.2, 14.8, 9)
    for x in (0.29, 0.71):  # puxadores de bolinha
        for h in (3.6, 8.2, 12.8):
            a.dot((x, FRONT, h), 5, body)
    a.rect_top(0.28, 0.72, 0.36, 0.66, 16, 6, top)  # toalhinha de crochê
    for x in (0.32, 0.50, 0.68):
        a.dot((x, 0.66, 16), 5, top)
    a.box(0.58, 0.76, 0.28, 0.32, 16, 19.5, 7, 7, 7)  # porta-retrato
    if not back:
        a.rect_y(0.61, 0.73, 0.32, 16.6, 19, 21, None)
        a.dot((0.67, 0.32, 17.8), 24)
    back_panel(a, body, 1.5, 14.5, 8)
    return a


def estrela4(back=False):
    """Cômoda laqueada cinza de 6 gavetas, puxador cava, pés palito e um
    abajur com dois livros em cima."""
    a = Art('comoda-f1-4', 1, 1, 23, back=back)
    for x, y in ((X0 + 0.06, BACK + 0.06), (X1 - 0.12, BACK + 0.06),
                 (X0 + 0.06, FRONT - 0.12), (X1 - 0.12, FRONT - 0.12)):
        a.box(x, x + 0.06, y, y + 0.06, 0, 3, 10, 9, 8)  # pés palito
    body = a.box(X0, X1, BACK, FRONT, 3, 15, 5, 4, 3)
    seam(a, body, 0.50, 3.4, 14.6, 3)
    for h in (7, 11, 14.4):  # puxador cava: o vão escuro em cima de cada gaveta
        across(a, body, h, 2, X0 + 0.04, 0.47)
        across(a, body, h, 2, 0.53, X1 - 0.04)
    a.box(0.18, 0.44, 0.40, 0.62, 15, 15.8, 13, 12, 12)  # livros
    a.box(0.20, 0.42, 0.42, 0.60, 15.8, 16.6, 19, 19, 19)
    a.box(0.62, 0.76, 0.32, 0.46, 15, 16, 6, 5, 4)  # abajur
    a.box(0.68, 0.70, 0.38, 0.40, 16, 19, 4, 3, 3)
    a.box(0.56, 0.82, 0.26, 0.52, 19, 22.5, 23, 23, 22, inset=0.04)
    back_panel(a, body, 3.5, 14.5, 4)
    return a


def estrela5(back=False):
    """Cômoda de madeira maciça escura entalhada, com tampo de mármore,
    puxadores dourados, espelho de moldura, perfume e porta-joias."""
    a = Art('comoda-f1-5', 1, 1, 30, back=back)
    for x in (X0 + 0.01, X1 - 0.09):  # pés torneados
        for y in (BACK + 0.01, FRONT - 0.09):
            a.box(x, x + 0.08, y, y + 0.08, 0, 2, 8, 8, 7, inset=0.02)
    body = a.box(X0, X1, BACK, FRONT, 2, 14.5, 8, 8, 7)
    a.box(X0 - 0.03, X1 + 0.03, BACK - 0.03, FRONT + 0.03, 14.5, 15.7, 6, 6, 5)  # mármore
    a.line((0.12, FRONT + 0.03, 15.1), (0.40, FRONT + 0.03, 15.1), 5)
    for h in (6.4, 10.4):
        across(a, body, h, 7, 0.16, 0.84)
    seam(a, body, 0.50, 10.4, 14.3, 7)
    for x in (0.14, 0.86):  # entalhe: colunas dos lados
        seam(a, body, x, 2.4, 14.2, 9)
    for x in (0.32, 0.68):  # puxadores dourados
        for h in (4.6, 8.6, 12.6):
            a.line((x - 0.04, FRONT, h), (x + 0.04, FRONT, h), 22, body)
    mirror = a.box(0.18, 0.82, 0.16, 0.22, 15.7, 29.5, 8, 8, 7)  # espelho
    if not back:
        a.rect_y(0.23, 0.77, 0.22, 17, 28.2, 21, mirror)
        a.line((0.34, 0.22, 20), (0.42, 0.22, 26), 6, mirror)
        a.line((0.42, 0.22, 19), (0.48, 0.22, 23), 6, mirror)
    a.box(0.66, 0.76, 0.48, 0.58, 15.7, 17.6, 15, 14, 13)  # perfume
    a.dot((0.71, 0.53, 18.4), 22)
    a.box(0.22, 0.44, 0.44, 0.62, 15.7, 17.2, 12, 12, 12)  # porta-joias
    a.dot((0.33, 0.62, 16.6), 22)
    back_panel(a, body, 2.5, 14, 7)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
