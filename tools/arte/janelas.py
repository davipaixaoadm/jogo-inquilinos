"""
Janelas de 1 a 5 estrelas (itens janela-f1-1 a janela-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório:
python3 tools/arte/janelas.py

Item da camada da parede que só vai nas paredes de fora. Como o quadro, o
desenho fica colado no plano y = 0 do tile (a parede, de 36 px na arte) e já
vem na altura certa; na direção 1 o jogo espelha a arte e a janela vai para
a outra parede. Só tem desenho de frente. A ★ e a ★★ ocupam 1 tile de
parede; da ★★★ à ★★★★★, 2. Pelo vidro aparece a rua (`outside`): céu,
nuvens, prédios ao longe e uma árvore, sempre no mesmo lugar do desenho.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402
from porta_retratos import picture  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele;
# 25-27 cimento; 28-30 reboco; 31-33 tijolo.


def outside(s, h):
    """A rua vista pelo vidro, no ponto `s` (tiles ao longo da parede, desde
    o canto da arte) e `h` (px do chão)."""
    for cs, ch, rs, rh in ((0.5, 28.5, 0.2, 1.3), (1.35, 30.5, 0.26, 1.4), (1.75, 26, 0.12, 1)):
        if ((s - cs) / rs) ** 2 + ((h - ch) / rh) ** 2 < 1:
            return 6  # nuvem
    if (s - 1.55) ** 2 * 60 + ((h - 15) / 3.5) ** 2 < 1:
        return 17 if s < 1.55 else 16  # copa da árvore
    if abs(s - 1.55) < 0.04 and h < 13:
        return 8  # tronco
    block = int(s * 4)
    top = 16 + (3, 0, 4, 1, 2, 5, 0, 3)[block % 8]
    if h < top:
        if h < 9:
            return 13 if int(h) % 2 else 12  # telhado do vizinho
        if top - h < 1 or (int(s * 16) % 3 == 1 and int(h) % 3 == 0):
            return 3  # beiral e janelinhas
        return 4  # prédio ao longe
    return 21  # céu


def glass(s, h, pane):
    """Vidro com a rua atrás e dois reflexos curtos em diagonal, no canto de
    cima da esquerda."""
    s0, s1, h0, h1 = pane
    m = min((s1 - s0) * 16, h1 - h0)
    k = (s - s0) * 16 + (h1 - h) * 0.9
    if 0.3 * m < k < 0.3 * m + 1 or 0.55 * m < k < 0.55 * m + 0.6:
        return 6
    return outside(s, h)


def window(a, x0, x1, h0, h1, colors, panes, depth=0.04, pane=None, shade=None, frame=None):
    """Caixilho colado na parede (de y = 0 a `depth`), com os vidros `panes`
    ((s0, s1, h0, h1), em tiles e px). `pane(s, h, p)` pinta cada vidro (o
    padrão é `glass`); `shade` é a sombra de 1 px em cima de cada vidro;
    `frame(s, h)` pinta detalhes no caixilho (0 deixa a cor da caixa)."""
    paint_pane = pane or glass
    b = a.box(x0, x1, 0, depth, h0, h1, *colors)

    def paint(u, v):
        s, h = x0 + u * (x1 - x0), h0 + v * (h1 - h0)
        for p in panes:
            ps0, ps1, ph0, ph1 = p
            if ps0 <= s <= ps1 and ph0 <= h <= ph1:
                return paint_pane(s, h, p)
            if shade and ps0 <= s <= ps1 and ph1 < h <= ph1 + 1:
                return shade
        return frame(s, h) if frame else 0
    picture(a, b, 'y', depth, x0, x1, h0, h1, paint)
    return b


def sill(a, x0, x1, h, colors, depth=0.1):
    """Peitoril embaixo da janela, saindo da parede."""
    return a.box(x0, x1, 0, depth, h - 1.5, h, *colors)


def curtain(a, x0, x1, h0, h1, colors, folds, y0=0.11, depth=0.15):
    """Cortina pendurada no varão, na frente do peitoril, com pregas em pé
    (`folds`, a cor das dobras)."""
    c = a.box(x0, x1, y0, depth, h0, h1, *colors)

    def paint(u, v):
        s = x0 + u * (x1 - x0)
        return folds if int(s * 16 + 0.5) % 3 == 0 else 0
    picture(a, c, 'y', depth, x0, x1, h0, h1, paint)
    return c


def grid(x0, x1, h0, h1, cols, rows, bar=1 / 16, hbar=1.0):
    """Vidros iguais em `cols` × `rows`, separados por barras de `bar` tiles
    e `hbar` px."""
    w = (x1 - x0 - bar * (cols - 1)) / cols
    hh = (h1 - h0 - hbar * (rows - 1)) / rows
    return [(x0 + i * (w + bar), x0 + i * (w + bar) + w, h0 + j * (hh + hbar), h0 + j * (hh + hbar) + hh)
            for i in range(cols) for j in range(rows)]


def estrela1():
    """Basculante de ferro enferrujado, com um vidro quebrado tampado com papelão."""
    a = Art('janela-f1-1', 1, 1, 31)
    panes = grid(0.31, 0.69, 20.5, 28, 2, 3)

    def frosted(s, h, p):  # vidro canelado: não dá para ver a rua
        if p == panes[2]:
            return 11 if int(s * 16) % 4 else 10  # papelão
        if p == panes[5] and (s - p[0]) * 16 + (h - p[2]) > 3.5:
            return 2  # o buraco do vidro quebrado
        return 5 if int(s * 16) % 2 else 4

    def rust(s, h):
        return 31 if (int(s * 16) * 7 + int(h) * 3) % 5 == 0 else 0
    window(a, 0.25, 0.75, 19.5, 29, (3, 2, 2), panes, pane=frosted, frame=rust, depth=0.03)
    sill(a, 0.22, 0.78, 19.5, (26, 27, 25), depth=0.08)
    return a


def estrela2():
    """Janela de madeira de duas folhas, com vidros quadriculados e tramela."""
    a = Art('janela-f1-2', 1, 1, 31)
    left = grid(0.24, 0.47, 14, 28, 1, 3)
    right = grid(0.53, 0.76, 14, 28, 1, 3)

    def wood(s, h):
        if 0.47 < s < 0.53:
            return 7 if abs(h - 21) < 0.8 else 8  # junta das folhas e a tramela
        return 0
    window(a, 0.18, 0.82, 13, 29.5, (10, 9, 8), left + right, shade=8, frame=wood)
    sill(a, 0.14, 0.86, 13, (10, 9, 8))
    return a


def estrela3():
    """Janela de alumínio de correr, com duas folhas de vidro e grade de ferro."""
    a = Art('janela-f1-3', 2, 1, 31)
    panes = [(0.28, 0.98, 14, 28), (1.02, 1.72, 14, 28)]

    def with_bars(s, h, p):
        if int(s * 16 + 0.5) % 4 == 0 or abs(h - 21) < 0.5:
            return 2  # a grade
        return glass(s, h, p)

    def rail(s, h):
        return 4 if 0.98 <= s <= 1.02 else 0  # as duas folhas se cruzando
    window(a, 0.22, 1.78, 13, 29.5, (6, 5, 4), panes, pane=with_bars, shade=4, frame=rail)
    sill(a, 0.18, 1.82, 13, (26, 27, 25))
    return a


def estrela4():
    """Janela de correr com veneziana branca e cortina de linho."""
    a = Art('janela-f1-4', 2, 1, 34)
    panes = [(0.36, 0.98, 13, 28.5), (1.02, 1.64, 13, 28.5)]

    def louvers(s, h, p):
        if p is panes[0]:
            return 4 if int(h * 1.0) % 2 == 0 else 6  # as palhetas da veneziana
        return glass(s, h, p)
    window(a, 0.3, 1.7, 12, 30, (6, 6, 5), panes, pane=louvers, shade=4)
    sill(a, 0.26, 1.74, 12, (6, 5, 4))
    a.box(0.06, 1.94, 0.12, 0.14, 31.6, 32.6, 2, 2, 2)  # varão
    curtain(a, 0.08, 0.4, 6, 32, (23, 23, 11), 11)
    curtain(a, 1.6, 1.92, 6, 32, (23, 23, 11), 11)
    return a


def estrela5():
    """Janela ampla de madeira nobre, com bandeira, vidro inteiriço e cortina de linho."""
    a = Art('janela-f1-5', 2, 1, 35)
    main = (0.32, 1.68, 9, 26.5)
    transom = grid(0.32, 1.68, 27.5, 31, 3, 1, bar=0.06)

    def joints(s, h):
        return 8 if 26.5 < h < 27.5 else 0
    window(a, 0.26, 1.74, 8, 32, (8, 7, 7), [main] + transom, shade=7, frame=joints)
    sill(a, 0.22, 1.78, 8, (9, 8, 7))
    a.box(0.06, 1.94, 0.12, 0.14, 33, 34, 22, 22, 10)  # varão dourado
    curtain(a, 0.1, 0.38, 1, 33.5, (23, 23, 11), 11)
    curtain(a, 1.62, 1.9, 1, 33.5, (23, 23, 11), 11)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(lambda back, m=model: m(), OUT, with_back=False)
