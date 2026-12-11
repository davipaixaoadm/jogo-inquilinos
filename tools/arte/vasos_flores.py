"""
Vasos de flores de 1 a 5 estrelas (itens vaso-flores-f1-1 a vaso-flores-f1-5
do catálogo, fabricante 1). Rode da raiz do repositório:
python3 tools/arte/vasos_flores.py

Item pequeno de 1 tile: fica no chão ou em cima de um tampo. São redondos,
então saem só de frente (giram em 2 posições). Tudo é desenho 2D posto de pé
de frente para a câmera (`Art.stamp`), como a folhagem das plantas:
- o vaso é torneado (`lathe`): fatias redondas (elipses de 2:1) empilhadas
  de baixo para cima, com luz na esquerda e sombra na direita;
- as flores ficam num desenho à parte e aparecem só acima da boca do vaso
  (dentro da boca e por cima da borda de trás).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402
from plantas import OUTLINE, Leaves, frond  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

W, H = 18, 18  # tamanho do desenho
CX, BASE = 9, 15  # centro do fundo do vaso no desenho


def radius(profile, t):
    """Raio do vaso na altura t, entre os pontos (altura, raio) do perfil."""
    for (t0, r0), (t1, r1) in zip(profile, profile[1:]):
        if t0 <= t <= t1:
            return r0 + (r1 - r0) * (t - t0) / ((t1 - t0) or 1)
    return profile[-1][1]


def ellipse_px(cx, cy, rx):
    ry = rx / 2
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                yield x, y


def vase(flowers, profile, colors, inner, paint=None, base=BASE):
    """Junta o vaso torneado e as flores (um `Leaves` do mesmo tamanho).
    `colors` = (luz, meio, sombra); `paint(u, t)` pode trocar a cor do vaso
    (u de -1, à esquerda, a 1; t é a altura em px). `base` é a linha do fundo
    do vaso no desenho. Devolve a grade pronta."""
    body = {}
    top = profile[-1][0]
    t = 0.0
    while t <= top:
        r = radius(profile, t)
        for x, y in ellipse_px(CX, base - t, r):
            u = (x + 0.5 - CX) / r
            c = colors[0] if -0.6 < u < -0.25 else colors[2] if u > 0.35 else colors[1]
            if paint:
                c = paint(u, t) or c
            body[(x, y)] = c
        t += 0.5
    rt = radius(profile, top)
    mouth_y = base - top
    mouth = set(ellipse_px(CX, mouth_y, rt - 1))
    for p in mouth:
        body[p] = inner
    grid = [[0] * W for _ in range(H)]
    for (x, y), c in body.items():
        edge = any((x + dx, y + dy) not in body for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        if 0 <= x < W and 0 <= y < H:
            grid[y][x] = OUTLINE if edge else c
    for y in range(H):  # flores: acima do meio da boca ou dentro dela
        for x in range(W):
            c = flowers.grid[y][x]
            if c and ((x, y) not in body or y < mouth_y or (x, y) in mouth):
                grid[y][x] = c
    return grid


class Bouquet(Leaves):
    """As flores: as cabeças são pintadas sem contorno e, no fim (`done`),
    ganham um contorno por fora do grupo todo, para sobrar cor por dentro."""

    def __init__(self):
        super().__init__(W, H)
        self.heads = set()

    def head(self, hit, c, rim=None):
        """Cabeça de flor; com `rim`, a borda dela fica dessa cor (separa uma
        flor da outra dentro do grupo)."""
        mine = {(x, y) for y in range(H) for x in range(W) if hit(x + 0.5, y + 0.5)}
        for x, y in mine:
            border = any((x + dx, y + dy) not in mine for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            self.grid[y][x] = rim if rim and border else c
        self.heads |= mine

    def round(self, cx, cy, rx, ry, c, rim=None):
        """Cabeça redonda centrada no pixel (cx, cy)."""
        cx, cy = cx + 0.5, cy + 0.5
        self.head(lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, c, rim)

    def flower(self, cx, cy, r, petals, center, cr=None):
        self.round(cx, cy, r, r * 0.85, petals)
        if cr and cr >= 1:
            self.round(cx, cy, cr, cr * 0.85, center)
        else:
            self.grid[cy][cx] = center  # miolo de 1 pixel

    def stem(self, p, q, c=17):
        self.line(p, q, c, over=True)

    def done(self):
        for x, y in self.heads:
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if (nx, ny) not in self.heads and 0 <= nx < W and 0 <= ny < H:
                    self.grid[ny][nx] = OUTLINE
        return self


def item(name, grid):
    """Põe o desenho de pé no meio do tile, com o fundo do vaso no piso."""
    first = next(y for y, row in enumerate(grid) if any(row))
    a = Art(name, 1, 1, BASE - first - 8)  # o meio do tile fica 8 px abaixo da altura
    a.stamp((0.5, 0.5, 0), grid, CX, BASE)
    return a


def estrela1():
    """Garrafa PET cortada com flores de plástico desbotadas."""
    f = Bouquet()
    f.poly(frond((9, 10), (7, 8), (4, 8), 3), 17)  # folha de plástico
    spots = (((6, 6), 15), ((12, 5), 23), ((9, 3), 15))
    for p, c in spots:
        f.stem((9, 10), p)
    for p, c in spots:
        f.flower(p[0], p[1], 1.8, c, 22 if c == 15 else 14, cr=0.6)
    grid = vase(f.done(), [(0, 2.7), (5, 2.7)], (6, 21, 20), 20,
                paint=lambda u, t: 13 if 1.5 <= t <= 2.5 else None)  # rótulo
    return item('vaso-flores-f1-1', grid)


def estrela2():
    """Pote de vidro com margaridas."""
    f = Bouquet()
    spots = ((5, 6), (9, 3), (13, 5), (11, 8), (7, 9))
    for p in spots:
        f.stem((9, 11), p, 16)
    for p in spots:
        f.flower(p[0], p[1], 1.8, 6, 22, cr=0.6)
    grid = vase(f.done(), [(0, 2.7), (4, 2.7), (4.5, 2.4)], (6, 21, 20), 19,
                paint=lambda u, t: 16 if abs(u) < 0.25 and t > 0.5 else 20 if t < 2 and u > -0.25 else None)
    return item('vaso-flores-f1-2', grid)


def estrela3():
    """Jarra de barro com girassóis."""
    f = Bouquet()
    for p1, ctrl in (((2, 10), (5, 8)), ((16, 9), (13, 8))):
        f.poly(frond((9, 10), ctrl, p1, 3), 17)
    spots = (((5, 6), 2.3), ((13, 5), 2.3), ((9, 3), 2.1))
    for p, r in spots:
        f.stem((9, 10), p, 16)
    for p, r in spots:
        f.flower(p[0], p[1], r, 22, 8, cr=0.9)
    grid = vase(f.done(), [(0, 2), (2, 3.2), (4.5, 3), (6, 2), (6.5, 2.4)], (11, 10, 9), 7)
    return item('vaso-flores-f1-3', grid)


def estrela4():
    """Vaso alto de cerâmica branca com copos-de-leite."""
    f = Bouquet()
    f.poly(frond((9, 8), (6, 6), (3, 7), 3), 17)
    f.poly(frond((9, 8), (12, 7), (15, 8), 3), 16)
    spots = ((5, 3, -1), (9, 1, 0), (13, 3, 1))
    for x, y, lean in spots:
        f.stem((9, 9), (x - lean, y + 4), 16)
    for x, y, lean in spots:  # o copo: boca larga em cima, afinando para baixo
        f.head(lambda px, py, x=x, y=y, lean=lean: y <= py <= y + 4 and abs(
            px - (x + 0.5 + lean * (y + 4 - py) / 4)) <= 2 - (py - y) * 0.35, 6)
        f.grid[y + 1][x + max(lean, 0)] = 22  # miolo amarelo
    grid = vase(f.done(), [(0, 1.8), (5.5, 2.5), (7.5, 1.8), (8, 2.2)], (6, 5, 4), 3)
    return item('vaso-flores-f1-4', grid)


def estrela5():
    """Vaso de porcelana pintada à mão com buquê de rosas vermelhas."""
    f = Bouquet()
    for p1, ctrl in (((1, 10), (4, 7)), ((17, 10), (14, 7))):
        f.poly(frond((9, 9), ctrl, p1, 3), 16)
    for x, y in ((9, 3), (6, 5), (12, 5), (4, 8), (14, 8), (9, 7)):  # de trás para a frente
        f.round(x, y, 2.1, 1.9, 14, rim=13)
        f.grid[y][x] = 12  # o miolo escuro
    grid = vase(f.done(), [(0, 2), (1.5, 3), (4, 3.2), (6, 2.2), (7, 2), (7.5, 2.5)], (6, 5, 4), 3,
                paint=lambda u, t: 20 if (1.5 <= t <= 4.5 and int((u + 1) * 3 + t) % 3 == 0)
                or 6 <= t <= 6.5 else None)  # desenho azul e filete
    return item('vaso-flores-f1-5', grid)


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(lambda back, m=model: m(), OUT, with_back=False)
