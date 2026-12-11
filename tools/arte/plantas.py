"""
Plantas de 1 a 5 estrelas (itens planta-f1-1 a planta-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/plantas.py

Item pequeno de 1 tile: fica no chão ou em cima de um tampo. São quase
simétricas, então saem só de frente (giram em 2 posições). O vaso é montado
com caixas; a folhagem é um desenho 2D (`Leaves`, em px da tela, cada folha
com o próprio contorno) posto numa placa de frente para a câmera
(`Art.stamp`): o vaso esconde a base das folhas.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.
OUTLINE = 1


def inside(poly, px, py):
    """O ponto está dentro do polígono (qualquer formato, regra par-ímpar)?"""
    hit = False
    for i in range(len(poly)):
        (ax, ay), (bx, by) = poly[i], poly[i - 1]
        if (ay > py) != (by > py) and px < ax + (py - ay) * (bx - ax) / (by - ay):
            hit = not hit
    return hit


class Leaves:
    """Desenho 2D da folhagem, em px da tela (y para baixo). Cada forma é
    pintada por cima das anteriores, com a borda no contorno."""

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.grid = [[0] * w for _ in range(h)]

    def shape(self, hit, c, edge=OUTLINE):
        mask = {(x, y) for y in range(self.h) for x in range(self.w) if hit(x + 0.5, y + 0.5)}
        for x, y in mask:
            border = any((x + dx, y + dy) not in mask
                         for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            self.grid[y][x] = edge if border and edge else c

    def poly(self, pts, c, edge=OUTLINE):
        self.shape(lambda x, y: inside(pts, x, y), c, edge)

    def ellipse(self, cx, cy, rx, ry, c, edge=OUTLINE):
        self.shape(lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, c, edge)

    def dot(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h and self.grid[y][x] not in (0, OUTLINE):
            self.grid[y][x] = c

    def line(self, p, q, c, over=False):
        """Linha de 1 px; sem `over`, só por cima do que já está pintado."""
        n = int(max(abs(q[0] - p[0]), abs(q[1] - p[1]))) * 2 + 1
        for k in range(n + 1):
            t = k / n
            x = int(p[0] + (q[0] - p[0]) * t)
            y = int(p[1] + (q[1] - p[1]) * t)
            if 0 <= x < self.w and 0 <= y < self.h and (over or self.grid[y][x] not in (0, OUTLINE)):
                self.grid[y][x] = c


def frond(p0, ctrl, p1, width, n=12):
    """Folha curva (curva de Bézier de p0 a p1, puxada por `ctrl`), com a
    largura `width` na base afinando até a ponta."""
    def at(t):
        return tuple((1 - t) ** 2 * p0[i] + 2 * (1 - t) * t * ctrl[i] + t ** 2 * p1[i] for i in (0, 1))
    left, right = [], []
    for k in range(n + 1):
        t = k / n
        (x, y), (x2, y2) = at(t), at(min(1.0, t + 0.01) if t < 1 else t - 0.01)
        dx, dy = (x2 - x, y2 - y) if t < 1 else (x - x2, y - y2)
        d = math.hypot(dx, dy) or 1
        w = width * (1 - t * 0.85) / 2
        left.append((x - dy / d * w, y + dx / d * w))
        right.append((x + dy / d * w, y - dx / d * w))
    return left + right[::-1]


def blade(x0, x1, tip, top, bottom):
    """Folha comprida e pontuda, da base (x0 a x1, em `bottom`) à ponta."""
    w = x1 - x0
    mid = bottom - (bottom - top) * 0.6
    lean = (tip - (x0 + x1) / 2) * 0.4
    return [(x0, bottom), (x1, bottom), (x1 - w * 0.12 + lean, mid), (tip, top),
            (x0 + w * 0.12 + lean, mid)]


def estrela1():
    """Espada-de-são-jorge numa lata de leite em pó."""
    a = Art('planta-f1-1', 1, 1, 19)
    can = a.box(0.36, 0.64, 0.36, 0.64, 0, 5, 5, 4, 3)
    a.rect_y(0.38, 0.62, 0.64, 1.5, 3.5, 23, can)  # rótulo desbotado
    a.rect_x(0.64, 0.38, 0.62, 1.5, 3.5, 22, can)
    a.rect_top(0.40, 0.60, 0.40, 0.60, 5, 8, can)  # terra
    f = Leaves(15, 16)
    for x0, x1, tip, top, c, stripe in ((0, 6, 1, 4, 16, 17), (9, 15, 14, 2, 16, 17),
                                        (4, 11, 7, 0, 17, 18)):
        f.poly(blade(x0, x1, tip, top, 16), c)
        mid = (x0 + x1) / 2
        for y in range(top + 3, 15, 3):  # faixas claras da folha
            f.line((mid - 1.5, y), (mid + 1.5, y - 1), stripe)
    a.stamp((0.5, 0.5, 5), f.grid, 7, 15)
    return a


def estrela2():
    """Samambaia num vaso de plástico marrom com pratinho."""
    a = Art('planta-f1-2', 1, 1, 14)
    a.box(0.30, 0.70, 0.30, 0.70, 0, 1.2, 10, 9, 8)  # pratinho
    a.box(0.36, 0.64, 0.36, 0.64, 1.2, 5.5, 9, 8, 7, inset=-0.03)
    f = Leaves(26, 14)
    # de trás para a frente: as de cima, escuras; as de lado, caindo
    for p1, ctrl, c in (((5, 1), (8, 2), 16), ((21, 1), (18, 2), 16), ((13, 0), (13, 3), 16),
                        ((0, 11), (3, 3), 17), ((26, 11), (23, 3), 17),
                        ((3, 13), (7, 6), 18), ((23, 13), (19, 6), 18)):
        f.poly(frond((13, 10), ctrl, p1, 5), c)
    for y in range(2, 13, 2):  # folhinhas: a borda serrilhada clara
        for x in range(1, 25, 3):
            f.dot(x + (y // 2) % 2, y, 18 if f.grid[y][x] != 18 else 17)
    a.stamp((0.5, 0.56, 5.5), f.grid, 13, 11)
    return a


def estrela3():
    """Costela-de-adão num vaso de barro."""
    a = Art('planta-f1-3', 1, 1, 19)
    pot = a.box(0.34, 0.66, 0.34, 0.66, 0, 5, 10, 9, 8)
    a.box(0.32, 0.68, 0.32, 0.68, 5, 6.5, 11, 10, 9)  # borda
    a.rect_top(0.36, 0.64, 0.36, 0.64, 6.5, 7, pot)
    f = Leaves(22, 15)
    for tip in ((5, 8), (16, 5), (11, 3)):  # talos
        f.line((11, 14), tip, 16, over=True)
        f.line((12, 14), (tip[0] + 1, tip[1]), 16, over=True)
    for cx, cy, c, slits in ((5, 8, 17, ((0, 7), (1, 10))),
                             (16, 5, 16, ((21, 4), (20, 8))),
                             (11, 4, 18, ((7, 1), (15, 1)))):
        f.ellipse(cx, cy, 5.5, 4, c)
        for sx, sy in slits:  # recortes da folha
            f.line((sx, sy), (cx + (sx - cx) * 0.35, cy + (sy - cy) * 0.35), OUTLINE)
        f.line((cx - 3, cy), (cx + 3, cy - 1), 16 if c != 16 else 17)  # nervura
    a.stamp((0.5, 0.5, 6.5), f.grid, 11, 13)
    return a


def estrela4():
    """Suculentas variadas num vaso quadrado de cimento."""
    a = Art('planta-f1-4', 1, 1, 9)
    pot = a.box(0.28, 0.72, 0.28, 0.72, 0, 4, 5, 4, 3)
    a.rect_top(0.31, 0.69, 0.31, 0.69, 4, 8, pot)  # terra
    f = Leaves(18, 8)
    for cx, cy, rx, ry, c, mid in ((5, 4, 4, 3, 18, 17), (13, 3.5, 3.5, 2.8, 17, 16),
                                   (9, 5, 3.5, 2.6, 15, 14)):
        f.ellipse(cx, cy, rx, ry, c)
        f.line((cx - rx + 1.5, cy), (cx + rx - 1.5, cy), mid)  # pétalas
        f.line((cx, cy - ry + 1.2), (cx, cy + ry - 1.2), mid)
        f.dot(int(cx), int(cy), c)
    a.stamp((0.5, 0.56, 4), f.grid, 9, 6)
    return a


def estrela5():
    """Orquídea branca num cachepô de cerâmica esmaltada."""
    a = Art('planta-f1-5', 1, 1, 21)
    pot = a.box(0.36, 0.64, 0.36, 0.64, 0, 6, 6, 5, 4)
    a.rect_y(0.38, 0.62, 0.64, 3.5, 4.5, 20, pot)  # faixa azul
    a.rect_x(0.64, 0.38, 0.62, 3.5, 4.5, 19, pot)
    a.rect_top(0.39, 0.61, 0.39, 0.61, 6, 8, pot)  # casca de pinus
    f = Leaves(22, 19)
    f.line((9, 17), (9, 3), 10, over=True)  # tutor de bambu
    f.line((9, 3), (12, 1), 17, over=True)  # haste
    f.line((12, 1), (16, 3), 17, over=True)
    for cx, cy in ((10, 3), (13, 2), (16, 4), (18, 7)):  # flores
        f.ellipse(cx, cy, 2.4, 2.1, 6)
        f.dot(cx, cy, 15)
    for p1, ctrl, c in (((1, 15), (5, 11), 16), ((21, 14), (16, 11), 16),
                        ((5, 11), (7, 11), 17)):  # folhas largas
        f.poly(frond((10, 18), ctrl, p1, 6), c)
    a.stamp((0.5, 0.5, 6), f.grid, 10, 18)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(lambda back, m=model: m(), OUT, with_back=False)
