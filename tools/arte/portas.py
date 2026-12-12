"""
Portas de 1 a 5 estrelas (itens porta-f1-1 a porta-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório:
python3 tools/arte/portas.py

Item da camada da parede que fica num vão de porta: o batente em volta do
vão, colado no plano y = 0 do tile (a parede), e a folha. O vão é o mesmo do
jogo (`DOOR_GAP` em apps/client/src/game/surfaces.ts): de 3/16 a 13/16 do
trecho de parede, 27 px de altura. A folha gira em volta da dobradiça (no
lado do canto de trás) e abre para o cômodo da frente, de 0° (fechada, no
plano da parede) a 90° (aberta, encostada no lado do tile). Cada ângulo é um
desenho (`frames` no JSON): o jogo troca o desenho enquanto a porta abre e
fecha. Na direção 1 o jogo espelha a arte e a porta vai para o vão da outra
parede. Só tem desenho de frente.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, cross, inside, sub  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

GAP_X0 = 3 / 16  # começo do vão, a partir do canto de trás do tile
GAP_X1 = 13 / 16
GAP_H = 27  # altura do vão (px)
JAMB = 0.1  # largura do batente (tiles)
FRAME_DEPTH = 0.06  # o quanto o batente sai da parede
FRAME_TOP = GAP_H + 2  # o batente de cima vai até aqui
LEAF = GAP_X1 - GAP_X0  # largura da folha
THICK = 0.05  # espessura da folha
HEIGHT = 31  # altura da arte (px)
ANGLES = [0, 25, 50, 70, 90]  # o primeiro é a porta fechada


def fill_fn(a, poly3, color, idx):
    """Como `Art.fill`, mas a cor de cada pixel sai de `color(x, y, h)` (o
    ponto do polígono no pixel): para pintar desenhos numa face inclinada."""
    p0 = poly3[0]
    n = None
    for i in range(1, len(poly3) - 1):
        n = cross(sub(poly3[i], p0), sub(poly3[i + 1], p0))
        if any(abs(v) > 1e-9 for v in n):
            break
    k = n[0] / 16 + n[1] / 16 + n[2]
    if abs(k) < 1e-9:
        return
    cst = n[0] * p0[0] + n[1] * p0[1] + n[2] * p0[2]
    poly = [a.proj(*p) for p in poly3]
    xs = [p[0] for p in poly]
    ys = [p[1] for p in poly]
    for py in range(max(0, int(min(ys)) - 1), min(a.R, int(max(ys)) + 2)):
        for px in range(max(0, int(min(xs)) - 1), min(a.W, int(max(xs)) + 2)):
            if not inside(poly, px + 0.5, py + 0.5):
                continue
            u = (px + 0.5 - a.d * 16) / 16
            v = (py + 0.5 - a.h) / 8
            h = (cst - n[0] * (u + v) / 2 - n[1] * (v - u) / 2) / k
            x = (u + v) / 2 + h / 16
            y = (v - u) / 2 + h / 16
            a.put(px, py, h, color(x, y, h), idx)


def door_frame(a, colors):
    """Batente em volta do vão: os dois lados e o de cima, saindo da parede."""
    top, left, right = colors
    a.box(GAP_X0 - JAMB, GAP_X0, 0, FRAME_DEPTH, 0, FRAME_TOP, top, left, right)
    a.box(GAP_X1, GAP_X1 + JAMB, 0, FRAME_DEPTH, 0, FRAME_TOP, top, left, right)
    a.box(GAP_X0 - JAMB, GAP_X1 + JAMB, 0, FRAME_DEPTH, GAP_H, FRAME_TOP, top, left, right)


def leaf(a, angle, colors, paint):
    """Folha aberta `angle` graus para o cômodo da frente. `paint(s, v)` dá a
    cor das duas faces grandes (s de 0, na dobradiça, a 1; v de 0, embaixo, a
    1), ou None para a cor da face."""
    top, left, right = colors
    t = math.radians(angle)
    ux, uy = math.cos(t), math.sin(t)  # da dobradiça para a ponta
    nx, ny = -uy, ux  # para fora da face da frente (a do cômodo da frente)
    hx, hy = GAP_X0, THICK  # dobradiça, na quina da frente da folha
    h0, h1 = 0.0, GAP_H - 0.5
    i = a.n
    a.n += 1

    def at(s, d, h):
        """Ponto da folha: `s` ao longo dela, `d` para dentro da espessura."""
        return (hx + s * ux - d * nx, hy + s * uy - d * ny, h)

    def shade(fx, fy):
        return left if fy >= fx else right

    def face(fx, fy):
        base = shade(fx, fy)

        def color(x, y, h):
            s = ((x - hx) * ux + (y - hy) * uy) / LEAF
            c = paint(min(max(s, 0), 1), (h - h0) / (h1 - h0))
            return base if c is None else c
        return color

    fill_fn(a, [at(0, 0, h0), at(LEAF, 0, h0), at(LEAF, 0, h1), at(0, 0, h1)], face(nx, ny), i)
    fill_fn(a, [at(0, THICK, h0), at(LEAF, THICK, h0), at(LEAF, THICK, h1), at(0, THICK, h1)],
            face(-nx, -ny), i)
    a.fill([at(LEAF, 0, h0), at(LEAF, THICK, h0), at(LEAF, THICK, h1), at(LEAF, 0, h1)],
           shade(ux, uy), i)
    a.fill([at(0, 0, h0), at(0, THICK, h0), at(0, THICK, h1), at(0, 0, h1)], shade(-ux, -uy), i)
    a.fill([at(0, 0, h1), at(LEAF, 0, h1), at(LEAF, THICK, h1), at(0, THICK, h1)], top, i)
    return i


def box_in(s, v, s0, s1, v0, v1):
    return s0 <= s <= s1 and v0 <= v <= v1


def estrela1(angle):
    """Compensado descascado, com trinco de ferrolho e marcas de chute."""
    a = Art('porta-f1-1', 1, 1, HEIGHT)
    door_frame(a, (11, 10, 9))

    def paint(s, v):
        if box_in(s, v, 0.72, 0.95, 0.5, 0.54):  # ferrolho
            return 3
        if box_in(s, v, 0.8, 0.9, 0.44, 0.47):  # puxador
            return 2
        if (s - 0.3) ** 2 + ((v - 0.72) * 0.6) ** 2 < 0.012:  # descascado
            return 11
        if (s - 0.62) ** 2 + ((v - 0.25) * 0.7) ** 2 < 0.008:
            return 11
        if v < 0.12 and 0.3 < s < 0.7 and int(s * 20) % 3 == 0:  # marcas de chute
            return 8
        return None
    leaf(a, angle, (11, 10, 9), paint)
    return a


def estrela2(angle):
    """Lisa de madeira pintada de branco, com maçaneta redonda."""
    a = Art('porta-f1-2', 1, 1, HEIGHT)
    door_frame(a, (6, 6, 5))

    def paint(s, v):
        if box_in(s, v, 0.8, 0.92, 0.42, 0.48):  # maçaneta
            return 4
        if box_in(s, v, 0.78, 0.94, 0.4, 0.5):  # espelho da maçaneta
            return 5
        return None
    leaf(a, angle, (6, 6, 5), paint)
    return a


def estrela3(angle):
    """Almofadada de madeira envernizada, com maçaneta de alavanca."""
    a = Art('porta-f1-3', 1, 1, HEIGHT)
    door_frame(a, (10, 9, 8))

    def paint(s, v):
        if box_in(s, v, 0.7, 0.92, 0.46, 0.49):  # alavanca
            return 5
        for v0, v1 in ((0.08, 0.42), (0.56, 0.92)):  # as almofadas
            if box_in(s, v, 0.16, 0.84, v0, v1):
                edge = s < 0.24 or s > 0.76 or v < v0 + 0.03 or v > v1 - 0.03
                return 8 if edge else 10
        return None
    leaf(a, angle, (10, 9, 8), paint)
    return a


def estrela4(angle):
    """Madeira maciça com faixa de vidro canelado e fechadura dourada."""
    a = Art('porta-f1-4', 1, 1, HEIGHT)
    door_frame(a, (9, 8, 7))

    def paint(s, v):
        if box_in(s, v, 0.8, 0.92, 0.44, 0.52):  # fechadura e maçaneta
            return 22
        if box_in(s, v, 0.3, 0.6, 0.18, 0.86):  # vidro canelado
            return 20 if int(s * 32) % 2 else 5
        return None
    leaf(a, angle, (9, 8, 7), paint)
    return a


def estrela5(angle):
    """Madeira nobre ripada, puxador comprido de inox e fechadura digital."""
    a = Art('porta-f1-5', 1, 1, HEIGHT)
    door_frame(a, (8, 7, 7))

    def paint(s, v):
        if box_in(s, v, 0.78, 0.9, 0.22, 0.72):  # puxador de inox
            return 5
        if box_in(s, v, 0.82, 0.92, 0.76, 0.84):  # fechadura digital
            return 20 if v > 0.81 else 2
        return 9 if int(s * 16) % 2 else None  # ripas
    leaf(a, angle, (9, 8, 7), paint)
    return a


def save(model):
    views = []
    for angle in ANGLES:
        art = model(angle)
        art.outline()
        views.append(art)
    data = views[0].file()
    data['frames'] = [view.rows() for view in views[1:]]
    name = views[0].name
    with open(os.path.join(OUT, f'{name}.json'), 'w') as f:
        f.write(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
    print(f'{name}.json')


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        save(model)
