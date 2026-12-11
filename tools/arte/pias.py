"""
Pias de cozinha de 1 a 5 estrelas (itens pia-f1-1 a pia-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/pias.py

Bancada de 2 tiles de largura (x) e 1 de fundo (y), encostada no fundo
(y baixo). A frente (gabinete, cortina) é a face +y; as costas mostram os
canos de PVC.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

FRONT = 0.80  # frente do gabinete
TOP = 13.5  # altura da bancada


def rect_top(a, x0, x1, y0, y1, h, c, only=None):
    """Retângulo pintado no plano de cima (h), de x0 a x1 e y0 a y1."""
    y = y0
    while y <= y1 + 1e-9:
        a.line((x0, y, h), (x1, y, h), c, only)
        y += 0.02


def basin(a, owner, x0, x1, y0=0.30, y1=0.68, rim=6, inside=2, wall=4):
    """Cuba vista de cima: borda, parede do fundo iluminada, fundo e ralo."""
    rect_top(a, x0, x1, y0, y1, TOP, rim, owner)
    rect_top(a, x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05, TOP, inside, owner)
    rect_top(a, x0 + 0.05, x1 - 0.05, y0 + 0.05, y0 + 0.09, TOP, wall, owner)
    a.dot(((x0 + x1) / 2, (y0 + y1) / 2 + 0.04, TOP), 2, owner)


def faucet(a, x, c=(6, 5, 4), h=18, reach=0.24, y=0.17):
    """Torneira de mesa: haste atrás da cuba e bica para a frente."""
    a.box(x - 0.05, x + 0.05, y - 0.05, y + 0.05, TOP, h, *c)
    a.box(x - 0.04, x + 0.04, y, y + reach, h - 1.2, h, *c)


def gourmet(a, x, c=(6, 5, 4), y=0.17):
    """Torneira gourmet: alta, com arco, mola e bica descendo sobre a cuba."""
    a.box(x - 0.05, x + 0.05, y - 0.05, y + 0.05, TOP, 22, *c)
    a.box(x - 0.04, x + 0.04, y, y + 0.26, 20.8, 22, *c)
    a.box(x - 0.04, x + 0.04, y + 0.20, y + 0.28, 17.5, 21, *c)
    for h in (15.5, 17, 18.5, 20):  # mola
        a.dot((x + 0.06, y + 0.05, h), 2)


def pipes(a, owner, y=0.10):
    """Canos de PVC na parte de trás (só aparecem de costas): esgoto e água."""
    for dx, c in ((0, 6), (0.03, 5)):
        a.line((0.60 + dx, y, 11.5), (0.60 + dx, y, 2.5), c, owner)
        a.line((1.40 + dx, y, 11.5), (1.40 + dx, y, 6), c, owner)
    a.line((0.60, y, 2.2), (1.10, y, 2.2), 6, owner)
    a.line((0.60, y, 1.8), (1.10, y, 1.8), 5, owner)
    a.dot((1.41, y, 5.6), 4, owner)  # registro


def cabinet(a, c, plinth=(2, 2, 2), x0=0.04, x1=1.96):
    """Gabinete embaixo da bancada, com rodapé."""
    a.box(x0 + 0.04, x1 - 0.04, 0.12, FRONT - 0.02, 0, 1.5, *plinth)
    return a.box(x0, x1, 0.10, FRONT, 1.5, TOP - 1.5, *c)


def seam(a, owner, x, h0, h1, c):
    a.line((x, FRONT, h0), (x, FRONT, h1), c, owner)


def across(a, owner, h, c, x0=0.06, x1=1.94):
    a.line((x0, FRONT, h), (x1, FRONT, h), c, owner)


def estrela1(back=False):
    """Pia de mármore sintético rachada, sem gabinete: pés de cano, cortina de
    pano florida embaixo e torneira pingando."""
    a = Art('pia-f1-1', 2, 1, 19, back=back)
    curtain = a.box(0.06, 1.94, 0.12, 0.80, 0, 12, 23, 14, 13)
    for x in (0.25, 0.55, 0.85, 1.15, 1.45, 1.75):  # pregas
        a.line((x, 0.80, 11), (x, 0.80, 0.5), 13, curtain)
    for y in (0.30, 0.55):
        a.line((1.94, y, 11), (1.94, y, 0.5), 12, curtain)
    for x, h in ((0.40, 8), (0.70, 4), (1.00, 9), (1.30, 5), (1.60, 8), (0.15, 3)):
        a.dot((x, 0.80, h), 23, curtain)  # florzinhas
    a.box(0.04, 1.96, 0.10, 0.84, 12, TOP, 6, 5, 4)  # bancada
    top = a.box(0.04, 1.96, 0.10, 0.84, 12, TOP, 6, 5, 4)
    basin(a, top, 0.70, 1.30)
    a.line((0.30, 0.60, TOP), (0.48, 0.74, TOP), 3, top)  # rachadura
    a.line((0.48, 0.74, TOP), (0.52, 0.84, TOP), 3, top)
    a.spot((1.60, 0.40, TOP), 2.0, 1.0, 23, top)  # mancha
    faucet(a, 1.00, c=(5, 4, 3))
    a.dot((1.00, 0.40, 15.5), 21)  # pingo
    pipes(a, curtain, y=0.12)
    return a


def estrela2(back=False):
    """Pia de inox com gabinete de aço branco: 2 portas, gaveta, escorredor
    na bancada e torneira simples."""
    a = Art('pia-f1-2', 2, 1, 19, back=back)
    cab = cabinet(a, (6, 5, 4))
    top = a.box(0.02, 1.98, 0.08, 0.84, 12, TOP, 5, 4, 3)
    basin(a, top, 0.90, 1.50)
    for y in (0.34, 0.44, 0.54, 0.64):  # escorredor da bancada de inox
        a.line((0.20, y, TOP), (0.70, y, TOP), 4, top)
    across(a, cab, 9.5, 4)
    seam(a, cab, 1.00, 2, 11.5, 4)
    for x in (0.90, 1.10):  # puxadores
        a.line((x, FRONT, 6), (x, FRONT, 8), 3, cab)
    for x0 in (0.44, 1.44):
        a.line((x0, FRONT, 10.6), (x0 + 0.12, FRONT, 10.6), 3, cab)
    faucet(a, 1.20)
    pipes(a, cab)
    return a


def estrela3(back=False):
    """Pia de granito cinza com cuba de inox, gabinete de madeira com portas e
    gavetas, e escorredor de louça com pratos."""
    a = Art('pia-f1-3', 2, 1, 19, back=back)
    cab = cabinet(a, (10, 9, 8), plinth=(8, 7, 7))
    top = a.box(0.02, 1.98, 0.08, 0.84, 12, TOP, 4, 3, 2)
    for x, y in ((0.20, 0.30), (0.45, 0.70), (1.70, 0.20), (1.85, 0.75), (0.15, 0.62)):
        a.dot((x, y, TOP), 5, top)  # pintas do granito
        a.dot((x + 0.08, y - 0.05, TOP), 3, top)
    basin(a, top, 0.80, 1.40, rim=5, inside=3, wall=4)
    for x in (0.68, 1.32):
        seam(a, cab, x, 2, 11.5, 8)
    for h in (5, 8.5):  # gavetas à direita
        a.line((1.32, FRONT, h), (1.94, FRONT, h), 8, cab)
    for x in (0.60, 0.76):  # puxadores
        a.line((x, FRONT, 8.5), (x, FRONT, 10.5), 5, cab)
    for h in (3.5, 7, 10.2):
        a.line((1.56, FRONT, h), (1.70, FRONT, h), 5, cab)
    rack = a.box(1.52, 1.90, 0.22, 0.62, TOP, TOP + 1, 5, 4, 3)  # escorredor
    for x in (1.60, 1.70, 1.80):  # pratos em pé
        a.box(x, x + 0.02, 0.28, 0.56, TOP + 1, TOP + 4, 6, 6, 5)
    a.dot((1.71, 0.42, TOP + 1), 3, rack)
    faucet(a, 1.10)
    pipes(a, cab)
    return a


def estrela4(back=False):
    """Pia de granito preto com cuba funda de inox, torneira gourmet,
    rodabanca e gabinete cinza com puxador perfil."""
    a = Art('pia-f1-4', 2, 1, 23, back=back)
    cab = cabinet(a, (5, 4, 3))
    top = a.box(0.02, 1.98, 0.08, 0.84, 12, TOP, 2, 3, 2)
    a.box(0.02, 1.98, 0.06, 0.10, TOP, TOP + 2, 2, 3, 2)  # rodabanca
    for x, y in ((0.20, 0.30), (0.45, 0.72), (1.70, 0.25), (1.85, 0.70), (0.30, 0.55)):
        a.dot((x, y, TOP), 3, top)  # brilho do granito
    basin(a, top, 0.75, 1.45, y0=0.28, y1=0.72, rim=5, inside=2, wall=4)
    seam(a, cab, 0.68, 2, 11.5, 3)
    seam(a, cab, 1.32, 2, 11.5, 3)
    across(a, cab, 11.2, 2)  # puxador perfil em cima das portas
    across(a, cab, 7, 3, 1.32, 1.94)
    gourmet(a, 1.10)
    a.box(1.62, 1.70, 0.30, 0.38, TOP, TOP + 2.5, 17, 16, 16)  # detergente
    pipes(a, cab)
    return a


def estrela5(back=False):
    """Pia de quartzo branco com cuba dupla de inox, torneira gourmet,
    rodabanca e gabinete de madeira maciça escura com puxadores de couro."""
    a = Art('pia-f1-5', 2, 1, 23, back=back)
    cab = cabinet(a, (9, 8, 7), plinth=(7, 7, 7))
    top = a.box(0.02, 1.98, 0.08, 0.84, 12, TOP, 6, 6, 5)
    a.box(0.02, 1.98, 0.06, 0.10, TOP, TOP + 2.5, 6, 6, 5)  # rodabanca
    a.line((0.10, 0.70, TOP), (0.40, 0.50, TOP), 5, top)  # veios do quartzo
    a.line((1.60, 0.76, TOP), (1.90, 0.40, TOP), 5, top)
    basin(a, top, 0.55, 1.00, rim=5, inside=3, wall=4)  # cuba dupla
    basin(a, top, 1.06, 1.45, rim=5, inside=3, wall=4)
    xs = (0.04, 0.52, 1.00, 1.48, 1.96)
    for x in xs[1:-1]:
        seam(a, cab, x, 2, 11.5, 7)
    for x0, x1 in zip(xs, xs[1:]):  # almofadas das portas
        across(a, cab, 3.5, 7, x0 + 0.08, x1 - 0.08)
        across(a, cab, 10, 7, x0 + 0.08, x1 - 0.08)
        seam(a, cab, x0 + 0.08, 3.5, 10, 7)
        seam(a, cab, x1 - 0.08, 3.5, 10, 7)
    for x in (0.46, 0.58, 1.42, 1.54):  # puxadores de couro
        a.line((x, FRONT, 7), (x, FRONT, 9), 11, cab)
    gourmet(a, 1.00)
    a.box(0.20, 0.40, 0.30, 0.50, TOP, TOP + 1.5, 17, 16, 16, inset=0.04)  # vaso de ervas
    a.spot((0.30, 0.40, TOP + 3), 1.8, 1.4, 17)
    a.dot((0.28, 0.38, TOP + 3.6), 18)
    pipes(a, cab)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
