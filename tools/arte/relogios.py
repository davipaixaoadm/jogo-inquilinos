"""
Relógios de parede de 1 a 5 estrelas (itens relogio-f1-1 a relogio-f1-5 do
catálogo, fabricante 1). Rode da raiz do repositório:
python3 tools/arte/relogios.py

Item da camada da parede, como o quadro (ver `quadros.py`): colado no plano
y = 0 do tile, já na altura em que fica pendurado, e só de frente (na outra
parede o jogo espelha a arte). Ocupa 1 tile de parede.

O mostrador é desenhado em 2D (`dial`), pixel a pixel, e colado na parede
com `stamp`: uma elipse em pé, um pouco inclinada para o lado da parede (na
outra parede o espelho inverte a inclinação), com contorno, aro, marcas e
ponteiros marcando 10h10. Um círculo de verdade no plano da parede, com tão
poucos pixels, viraria um ovo deitado.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402
from porta_retratos import picture  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

HOUR, MINUTE = 305, 60  # ângulos dos ponteiros (graus, do 12 no sentido horário): 10h10
SHEAR = 0.25  # inclinação do mostrador: desce 1 px a cada 4 px para a direita
FRONT = 0.3  # o desenho colado fica na frente das peças do próprio relógio


def dial(w, h, rim, face, hands, rim_w=1, marks=0, inner=None, outer=0.0, extra=None):
    """Mostrador de `w` x `h` px (ímpares): contorno, `rim_w` voltas de aro
    `rim` (uma cor ou uma lista, de fora para dentro), fundo `face`,
    ponteiros `hands` e, se `marks`, o 12, 3, 6 e 9. `inner(u, v)` pinta um
    detalhe no fundo e `extra(u, v, r)` o que fica em volta, até o raio
    `outer`. u e v contam a partir do centro, num círculo de raio h / 2 (a
    elipse desamassada). Devolve a grade e o pixel do centro."""
    radius = h / 2
    sx = radius / (w / 2)
    half_w = math.ceil(max(w / 2, outer / sx))
    half_h = math.ceil(max(radius, outer) + half_w * SHEAR)
    W, H = 2 * half_w + 1, 2 * half_h + 1

    def at(x, y):  # do pixel para o círculo
        u = x - half_w
        return u * sx, (half_h - y) + u * SHEAR

    def solid(x, y):
        return 0 <= x < W and 0 <= y < H and math.hypot(*at(x, y)) <= radius

    grid = [[0] * W for _ in range(H)]
    ring = set()
    for y in range(H):
        for x in range(W):
            if solid(x, y) and not all(solid(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                grid[y][x] = 1
                ring.add((x, y))
    rims = rim if isinstance(rim, (list, tuple)) else [rim] * rim_w
    for c in rims:
        layer = [(x, y) for y in range(H) for x in range(W)
                 if solid(x, y) and not grid[y][x]
                 and any((x + dx, y + dy) in ring for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for x, y in layer:
            grid[y][x] = c
        ring |= set(layer)
    length = radius - len(rims) - 1.2
    hand = set()  # os ponteiros, um pixel por passo, do centro para fora
    for angle, size in ((MINUTE, length), (HOUR, length * 0.6)):
        du, dv = math.sin(math.radians(angle)), math.cos(math.radians(angle))
        for k in range(1, int(size / 0.5) + 1):
            u = du * k * 0.5 / sx
            hand.add((round(half_w + u), round(half_h - dv * k * 0.5 + u * SHEAR)))
    for y in range(H):
        for x in range(W):
            u, v = at(x, y)
            r = math.hypot(u, v)
            if not solid(x, y):
                if extra and r <= outer:
                    grid[y][x] = extra(u, v, r)
                continue
            if grid[y][x]:
                continue
            if r < 0.6 or (x, y) in hand:
                grid[y][x] = hands
            elif marks and r > length - 0.2 and (math.degrees(math.atan2(u, v)) + 20) % 90 < 40:
                grid[y][x] = marks
            else:
                grid[y][x] = (inner and inner(u, v)) or face
    return grid, (half_w, half_h)


def hang(a, x, y, h, drawing):
    """Cola o mostrador (`dial`) com o centro no ponto (x, y, h) da parede."""
    grid, (cx, cy) = drawing
    a.stamp((x + FRONT, y + FRONT, h + 16 * FRONT), grid, cx, cy)


def estrela1(back=False):
    """Relógio de plástico de brinde do mercadinho, com propaganda no mostrador."""
    a = Art('relogio-f1-1', 1, 1, 30)

    def ad(u, v):  # o nome do mercadinho, embaixo do centro
        return 20 if abs(u) < 1.8 and -3.0 < v < -1.9 else 0
    hang(a, 0.5, 0.0, 25, dial(9, 11, 14, 6, 2, inner=ad))
    return a


def estrela2(back=False):
    """Relógio de madeira clara com números grandes."""
    a = Art('relogio-f1-2', 1, 1, 31)
    hang(a, 0.5, 0.0, 25, dial(11, 13, (8, 9), 23, 7, marks=7))
    return a


def outlined(grid):
    """Contorno por fora do desenho: o vazio que encosta num pixel pintado."""
    H, W = len(grid), len(grid[0])

    def solid(x, y):
        return 0 <= x < W and 0 <= y < H and grid[y][x] not in (0, 1)
    edge = [(x, y) for y in range(H) for x in range(W) if not grid[y][x]
            and any(solid(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in edge:
        grid[y][x] = 1


def cuckoo():
    """O relógio cuco desenhado em 2D (15 px de largura, centro na coluna 7):
    telhado, casinha com a portinha e o passarinho, mostrador, pêndulo,
    correntes e pinhas."""
    W, H = 15, 30
    g = [[0] * W for _ in range(H)]

    def rect(x0, x1, y0, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                g[y][x] = c
    g[1][7] = 7
    for r in range(6):  # o telhado, com o beiral claro
        rect(6 - r, 8 + r, r + 2, r + 2, 7)
        g[r + 2][6 - r] = g[r + 2][8 + r] = 9
    rect(3, 11, 8, 18, 8)  # a casinha
    rect(11, 11, 8, 18, 7)  # o lado na sombra
    rect(4, 10, 19, 19, 8)  # o entalhe de baixo
    g[20][5] = g[20][7] = g[20][9] = 8
    rect(6, 8, 9, 10, 7)  # a portinha
    g[10][7] = 22  # o passarinho
    for x0, y0 in ((2, 24), (10, 22)):  # as pinhas
        g[y0][x0 + 1] = g[y0 + 4][x0 + 1] = 7
        rect(x0, x0 + 2, y0 + 1, y0 + 3, 7)
        g[y0 + 1][x0] = g[y0 + 2][x0 + 1] = 9
    rect(6, 8, 25, 27, 10)  # o peso do pêndulo
    g[25][6] = 11
    outlined(g)
    for y in range(20, 24):  # as correntes e a haste, sem contorno
        g[y][3] = 22
    for y in range(20, 22):
        g[y][11] = 22
    for y in range(21, 25):
        g[y][7] = 10
    face, (cx, cy) = dial(7, 7, (), 23, 2)
    for y, line in enumerate(face):
        for x, c in enumerate(line):
            if c:
                g[14 - cy + y][7 - cx + x] = c
    return g


def estrela3(back=False):
    """Relógio cuco de madeira entalhada, com o passarinho e as pinhas penduradas."""
    a = Art('relogio-f1-3', 1, 1, 35)
    a.stamp((0.5 + FRONT, FRONT, 22 + 16 * FRONT), cuckoo(), 7, 14)
    return a


def estrela4(back=False):
    """Relógio de sol com raios de metal dourado, estilo anos 60."""
    a = Art('relogio-f1-4', 1, 1, 35)
    face_r, outer, rays = 4.5, 9, 12

    def sunburst(u, v, r):  # um raio a cada hora, com a bolinha na ponta
        if r < face_r + 0.6:
            return 0
        angle = math.atan2(u, v)
        k = round(angle / (2 * math.pi / rays))
        if math.hypot(u - r * math.sin(k * 2 * math.pi / rays), v - r * math.cos(k * 2 * math.pi / rays)) > 0.55:
            return 0
        tip = r > outer - 1.4
        shade = u + v < -1  # embaixo à direita, na sombra
        return (10 if shade else 22) if tip else (10 if shade else 22)
    hang(a, 0.5, 0.0, 25, dial(7, 9, 22, 6, 2, outer=outer, extra=sunburst))
    return a


def estrela5(back=False):
    """Relógio de pêndulo antigo de madeira nobre, com porta de vidro e pêndulo dourado."""
    a = Art('relogio-f1-5', 1, 1, 37)
    x0, x1 = 0.24, 0.76
    case = a.box(x0, x1, 0.0, 0.12, 8, 31, 8, 7, 7)
    a.poly_y([(x0 - 0.04, 31), (0.5, 34.5), (x1 + 0.04, 31)], 0.13, 7)  # o frontão
    a.box(x0 - 0.04, x1 + 0.04, 0.0, 0.14, 7, 8.6, 7, 7, 7)  # a base

    def door(u, v):  # moldura de madeira, vidro e o pêndulo atrás dele
        if u < 0.16 or u > 0.84 or v < 0.06 or v > 0.94:
            return 0
        px, py = (u - 0.5) * 6.4, v * 12
        if math.hypot(px, (py - 3.2) * 1.1) < 1.7:
            return 22  # o peso do pêndulo
        if abs(px) < 0.45 and py > 3.2:
            return 22  # a haste
        return 21 if abs(u - v * 0.5 - 0.3) < 0.07 else 19  # o vidro com reflexo
    picture(a, case, 'y', 0.12, x0, x1, 9, 21, door)
    hang(a, 0.5, 0.12, 26, dial(7, 9, 22, 6, 2))
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(lambda back, m=model: m(), OUT, with_back=False)
