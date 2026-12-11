"""
Pisos e paredes (texturas da sala). Rode da raiz do repositório:
python3 tools/arte/superficies.py

Não são móveis: o jogo monta o piso e as paredes da sala juntando estas
texturas, tile por tile e trecho por trecho. Cada arquivo vai para
apps/client/src/surfaces/<nome>.json.

- Piso: o retângulo 32×16 de um tile, com o losango no meio. O jogo só usa os
  pixels de dentro do losango (o resto é do vizinho). Tem algumas variações,
  que o jogo sorteia pela posição do tile, para o piso não ficar repetido.
  Piso com juntas (cerâmica, tábuas) desenha as juntas só nas duas bordas de
  trás do tile (`tile_uv` < 1/16): a da frente é a de trás do vizinho.
  Piso com desenho que passa de um tile para o outro (cacos, veios, réguas
  desencontradas) tem `period` P: são P × P variações, uma para cada tile de
  um bloco de P × P tiles, e o jogo usa a da posição do tile no bloco
  (variação = x mod P + P × (y mod P)). O desenho é uma função de (U, V), a
  posição no bloco em tiles, que dá a volta no fim (ver `floor`).
- Parede: uma faixa de 36 px de altura (a altura da parede na arte), medida
  ao longo da parede, sem a inclinação do isométrico (o jogo inclina). Linha 0
  é o topo. Cada trecho de parede (1 tile) usa 16 colunas da faixa, na ordem,
  então um desenho maior (os tijolos à mostra) atravessa os trechos.

Cores: 25 junta, 26 cimento, 27 cimento claro; 28 reboco claro, 29 reboco,
30 mancha; 31 a 33 tijolos (escuro, base e claro). Ver a paleta em arte.py.
"""
import json
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import SYM  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'surfaces')
TILE_W, TILE_H = 32, 16
WALL_H = 36

JOINT, CEMENT, CEMENT_LIGHT = 25, 26, 27
PLASTER_LIGHT, PLASTER, STAIN = 28, 29, 30
BRICK_DARK, BRICK, BRICK_LIGHT = 31, 32, 33


def save(name, kind, width, height, variants, period=1):
    data = {'format': 'inquilinos-superficie', 'version': 1, 'name': name, 'kind': kind,
            'palette': 'provisoria', 'width': width, 'height': height}
    if period > 1:
        data['period'] = period
    data['variants'] = [[''.join(SYM[c - 1] for c in row) for row in grid] for grid in variants]
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, f'{name}.json'), 'w') as f:
        f.write(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
    print(f'{name}.json')


def tile_uv(lx, ly):
    """Posição do pixel no tile, de 0 a 1 nos dois eixos (fora disso é do vizinho)."""
    X, Y = lx + 0.5 - TILE_W / 2, ly + 0.5 - TILE_H / 2
    return (X / 16 + Y / 8) / 2 + 0.5, (Y / 8 - X / 16) / 2 + 0.5


def floor(name, paint, period=1, variants=1, seed=1):
    """Piso a partir de `paint(U, V, rng)`: U e V são a posição em tiles no
    bloco de `period` × `period` tiles (o eixo x do jogo é U, o y é V). Sem
    período, sai `variants` variações sorteadas, cada uma com U e V de 0 a 1."""
    grids = []
    blocks = [(i, j) for j in range(period) for i in range(period)] if period > 1 else [(0, 0)] * variants
    for k, (i, j) in enumerate(blocks):
        rng = random.Random(seed * 1000 + k)
        grid = []
        for ly in range(TILE_H):
            row = []
            for lx in range(TILE_W):
                u, v = tile_uv(lx, ly)
                row.append(paint((i + u) % period, (j + v) % period, rng))
            grid.append(row)
        grids.append(grid)
    save(name, 'floor', TILE_W, TILE_H, grids, period)


def joint(U, V, n):
    """Na junta de uma grade de n × n peças por tile (1 px, nas bordas de trás de cada peça)."""
    return (U * n) % 1 < n / 16 or (V * n) % 1 < n / 16


def cell(U, V, n):
    """Qual peça da grade de n × n por tile."""
    return int(U * n), int(V * n)


def blobs(rng, count, w, h, r0, r1):
    """Manchas redondas soltas: lista de (x, y, raio)."""
    return [(rng.uniform(0, w), rng.uniform(0, h), rng.uniform(r0, r1)) for _ in range(count)]


def inside_blob(spots, x, y, squash=1.0):
    return any(math.hypot(x - bx, (y - by) * squash) < r for bx, by, r in spots)


def cement_floor(variants=8, seed=11):
    """Piso de cimento queimado: cinza quente liso, sem juntas (o piso não
    fica quadriculado), com nuvens claras e pintinhas espalhadas."""
    grids = []
    for k in range(variants):
        rng = random.Random(seed * 100 + k)
        light = blobs(rng, rng.choice((0, 1, 1, 2)), TILE_W, TILE_H, 2, 3.5)
        grid = []
        for ly in range(TILE_H):
            row = []
            for lx in range(TILE_W):
                if inside_blob(light, lx, ly, squash=2) and rng.random() < 0.55:
                    c = CEMENT_LIGHT
                else:
                    roll = rng.random()
                    c = JOINT if roll < 0.025 else CEMENT_LIGHT if roll < 0.07 else CEMENT
                row.append(c)
            grid.append(row)
        grids.append(grid)
    save('piso-cimento', 'floor', TILE_W, TILE_H, grids)


# Tijolos à mostra na faixa de reboco: (coluna do meio, altura do meio, meia
# largura, meia altura), em px. Poucos e de tamanhos diferentes.
PATCHES = [(13, 25, 7, 5), (50, 7, 10, 5), (93, 19, 6, 4), (118, 30, 5, 3)]
WALL_LENGTH = 128


def plaster_wall(seed=7):
    """Parede de reboco cru com alguns tijolos à mostra onde o reboco caiu."""
    rng = random.Random(seed)
    clouds = blobs(rng, 14, WALL_LENGTH, WALL_H, 2, 5)
    edge_noise = {}

    def broken(col, h, patch):  # o buraco no reboco, com a borda irregular
        cx, ch, rw, rh = patch
        key = (col, h)
        if key not in edge_noise:
            edge_noise[key] = rng.uniform(-0.3, 0.3)
        return ((col - cx) / rw) ** 2 + ((h - ch) / rh) ** 2 + edge_noise[key] < 1

    brick_colors = {}

    def brick(col, h):
        course = h // 4
        if h % 4 == 3:
            return PLASTER_LIGHT  # argamassa
        shifted = col + (course % 2) * 4
        if shifted % 8 == 7:
            return PLASTER_LIGHT
        key = (course, shifted // 8)
        if key not in brick_colors:
            roll = rng.random()
            brick_colors[key] = BRICK_DARK if roll < 0.25 else BRICK_LIGHT if roll < 0.4 else BRICK
        c = brick_colors[key]
        if h % 4 == 2 and c != BRICK_DARK and rng.random() < 0.5:
            return BRICK_LIGHT  # luz na beirada de cima do tijolo
        return c

    grid = []
    for row in range(WALL_H):
        h = WALL_H - 1 - row
        line = []
        for col in range(WALL_LENGTH):
            patch = next((p for p in PATCHES if broken(col, h, p)), None)
            near = next((p for p in PATCHES if any(broken(col + dc, h + dh, p)
                        for dc, dh in ((1, 0), (-1, 0), (0, 1), (0, -1)))), None)
            if patch:
                c = brick(col, h)
            elif near:
                c = STAIN  # a beirada do reboco quebrado
            elif h < 3 and rng.random() < 0.45 - h * 0.13:
                c = STAIN  # encardido perto do chão
            elif inside_blob(clouds, col, h) and rng.random() < 0.7:
                c = PLASTER_LIGHT
            else:
                roll = rng.random()
                c = STAIN if roll < 0.03 else PLASTER_LIGHT if roll < 0.1 else PLASTER
            line.append(c)
        grid.append(line)
    save('parede-reboco', 'wall', WALL_LENGTH, WALL_H, [grid])


# ---------------------------------------------------------------- pisos da reforma
# Comuns: piso-f1-1 a piso-f1-5; de banheiro: piso-banheiro-f1-1 a 5.


def per_cell(seed):
    """Um sorteio fixo por peça (cor de cada caco, de cada pastilha)."""
    memo = {}

    def pick(key, choices):
        if key not in memo:
            memo[key] = random.Random(hash((seed,) + key) & 0xFFFFFFFF).choice(choices)
        return memo[key]
    return pick


def torus_dist(a, b, period):
    """Distância em px (16 por tile) no bloco que dá a volta."""
    du = abs(a[0] - b[0]) % period
    dv = abs(a[1] - b[1]) % period
    return math.hypot(min(du, period - du) * 16, min(dv, period - dv) * 16)


def caquinho():
    """★ Caquinho vermelho: cacos de cerâmica vermelha no cimento, com um ou
    outro amarelo, preto ou branco."""
    P = 3
    rng = random.Random(5)
    seeds = [(rng.uniform(0, P), rng.uniform(0, P)) for _ in range(P * P * 10)]
    colors = [rng.choice((32,) * 6 + (33,) * 3 + (31,) * 3 + (13, 13) + (22,)) for _ in seeds]

    def paint(U, V, r):
        d = sorted((torus_dist((U, V), p, P), k) for k, p in enumerate(seeds))[:2]
        if d[1][0] - d[0][0] < 1.1:
            return CEMENT_LIGHT  # o cimento entre os cacos
        c = colors[d[0][1]]
        return 14 if c in (32, 13) and r.random() < 0.06 else c
    floor('piso-f1-1', paint, period=P, seed=21)


def ceramica_bege():
    """★★ Cerâmica bege comum de 50 cm, com rejunte cinza."""
    pick = per_cell(22)

    def paint(U, V, r):
        if joint(U, V, 2):
            return STAIN
        base = pick(cell(U, V, 2), (PLASTER_LIGHT, PLASTER_LIGHT, PLASTER_LIGHT, PLASTER))
        return PLASTER if base == PLASTER_LIGHT and r.random() < 0.06 else base
    floor('piso-f1-2', paint, variants=4, seed=22)


def laminado():
    """★★★ Laminado de madeira clara, em réguas desencontradas."""
    P = 3

    def paint(U, V, r):
        row = int(V * 4)
        if (V * 4) % 1 < 4 / 16:
            return 9  # junta entre as réguas
        offset = (row * 0.5) % 1.5
        if ((U - offset) % 1.5) < 1 / 16:
            return 9  # ponta da régua
        grain = math.sin(U * 7 + row * 2.1) + 0.6 * math.sin(U * 19 + row)
        return 11 if grain > 1.45 else 10
    floor('piso-f1-3', paint, period=P, seed=23)


def porcelanato():
    """★★★★ Porcelanato cinza acetinado, em peças grandes."""
    def paint(U, V, r):
        if joint(U, V, 1):
            return 4
        roll = r.random()
        return 4 if roll < 0.03 else 6 if roll < 0.07 else 5
    floor('piso-f1-4', paint, variants=4, seed=24)


def taco():
    """★★★★★ Taco de madeira maciça em quadros alternados."""
    def paint(U, V, r):
        a, b = cell(U, V, 2)
        along_u = (a + b) % 2 == 0
        if joint(U, V, 2):
            return 8
        # Dois tacos por quadro, deitados para um lado ou para o outro.
        across = V if along_u else U
        if (across * 4) % 1 < 4 / 16:
            return 8
        return 10 if int(across * 4) % 2 == 0 else 9
    floor('piso-f1-5', paint, variants=1, seed=25)


def ceramica_branca():
    """★ Banheiro: cerâmica branca de 30 cm com rejunte encardido."""
    def paint(U, V, r):
        if joint(U, V, 3):
            return PLASTER
        return 5 if r.random() < 0.03 else 6
    floor('piso-banheiro-f1-1', paint, variants=2, seed=31)


def antiderrapante():
    """★★ Banheiro: cerâmica antiderrapante cinza de 30 cm."""
    def paint(U, V, r):
        if joint(U, V, 3):
            return JOINT
        roll = r.random()
        return CEMENT if roll < 0.18 else PLASTER if roll < 0.24 else CEMENT_LIGHT
    floor('piso-banheiro-f1-2', paint, variants=4, seed=32)


def pastilhas():
    """★★★ Banheiro: pastilhas de vidro em tons de azul."""
    pick = per_cell(33)

    def paint(U, V, r):
        if joint(U, V, 4):
            return 5
        return pick(cell(U, V, 4), (20, 20, 21, 19, 21, 20, 6))
    floor('piso-banheiro-f1-3', paint, period=2, seed=33)


def ladrilho():
    """★★★★ Banheiro: ladrilho hidráulico com flor vermelha e círculos azuis."""
    def paint(U, V, r):
        if joint(U, V, 1):
            return PLASTER
        a, b = U % 1, V % 1
        corner = min(math.hypot(a - ca, b - cb) for ca in (0, 1) for cb in (0, 1))
        if corner < 0.3:
            return 19  # quartos de círculo nos cantos: viram círculos inteiros
        if abs(a - 0.5) + abs(b - 0.5) < 0.22:
            return 13  # a flor do meio
        if abs(a - 0.5) + abs(b - 0.5) < 0.3:
            return 23
        return 28 if corner < 0.36 else 23
    floor('piso-banheiro-f1-4', paint, variants=1, seed=34)


def marmore():
    """★★★★★ Banheiro: mármore branco com veios cinza, em placas grandes."""
    P = 3
    tau = 2 * math.pi

    def paint(U, V, r):
        if joint(U, V, 1):
            return 5
        wobble = 0.5 * math.sin(tau * (U + 2 * V) / P) + 0.3 * math.sin(tau * (3 * U - V) / P)
        vein = math.sin(tau * (2 * U + V) / P + wobble * 2.2)
        if abs(vein) < 0.06:
            return 4
        if abs(vein) < 0.16 and r.random() < 0.6:
            return 5
        return 5 if r.random() < 0.03 else 6
    floor('piso-banheiro-f1-5', paint, period=P, seed=35)


# ---------------------------------------------------------------- paredes da reforma
# Comuns: parede-f1-1 a parede-f1-5; de banheiro: parede-banheiro-f1-1 a 5.
# `paint(col, h, rng)`: col é a coluna na faixa, h a altura (0 no chão, 35 no topo).


def wall(name, paint, length=64, seed=1):
    """Parede a partir de `paint(col, h, rng)`, numa faixa de `length` colunas."""
    rng = random.Random(seed)
    grid = [[paint(col, WALL_H - 1 - row, rng) for col in range(length)] for row in range(WALL_H)]
    save(name, 'wall', length, WALL_H, [grid])


def streaks(rng, length, count, h0, h1):
    """Riscos em pé, soltos: lista de (coluna, de, até)."""
    out = []
    for _ in range(count):
        a = rng.randrange(h0, h1)
        out.append((rng.randrange(length), a, a + rng.randrange(2, 6)))
    return out


def pintura_branca():
    """★ Pintura branca lisa por cima do reboco, com rodapé de cimento."""
    def paint(col, h, r):
        if h < 2:
            return CEMENT if h == 0 else CEMENT_LIGHT
        roll = r.random()
        return 5 if h < 4 and roll < 0.3 else PLASTER_LIGHT if roll < 0.02 else 6
    wall('parede-f1-1', paint, seed=41)


def grafiato():
    """★★ Textura grafiato cor de pêssego, riscada em pé, com rodapé branco."""
    rng = random.Random(42)
    lines = streaks(rng, 64, 160, 3, 34)
    marks = {(c, h) for c, a, b in lines for h in range(a, b)}

    def paint(col, h, r):
        if h < 2:
            return 6 if h == 1 else 5
        if (col, h) in marks:
            return 15
        return 15 if r.random() < 0.04 else 24
    wall('parede-f1-2', paint, seed=42)


def papel_listrado():
    """★★★ Papel de parede creme com listras finas azuis, com rodapé de madeira."""
    def paint(col, h, r):
        if h < 3:
            return 8 if h == 2 else 9
        k = col % 8
        if k == 0:
            return 20
        if k in (1, 7):
            return 21
        return PLASTER_LIGHT
    wall('parede-f1-3', paint, seed=43)


def tijolinho():
    """★★★★ Tijolinho aparente: a parede toda de tijolos, com rejunte claro."""
    colors = {}

    def paint(col, h, r):
        course = h // 4
        if h % 4 == 3:
            return PLASTER_LIGHT
        shifted = col + (course % 2) * 4
        if shifted % 8 == 7:
            return PLASTER_LIGHT
        key = (course, (shifted // 8) % 8)
        if key not in colors:
            roll = r.random()
            colors[key] = BRICK_DARK if roll < 0.25 else BRICK_LIGHT if roll < 0.45 else BRICK
        c = colors[key]
        if h % 4 == 2 and c != BRICK_DARK and r.random() < 0.5:
            return BRICK_LIGHT
        return c
    wall('parede-f1-4', paint, seed=44)


def lambri():
    """★★★★★ Lambri de madeira até a meia altura e parede verde-escura em cima."""
    def paint(col, h, r):
        if h < 2:
            return 7  # rodapé
        if h < 13:
            if col % 4 == 0:
                return 8  # junta entre as tábuas
            return 11 if col % 4 == 1 and r.random() < 0.5 else 10
        if h == 13:
            return 8  # sombra embaixo do friso
        if h in (14, 15):
            return 11 if h == 15 else 10  # friso
        if h >= 34:
            return 11 if h == 35 else 10  # moldura no alto
        # Losangos discretos no verde.
        x, y = col % 8, (h - 16) % 8
        return 17 if abs(x - 4) + abs(y - 4) == 4 else 16
    wall('parede-f1-5', paint, seed=45)


def barrado_branco():
    """★ Banheiro: azulejo branco até a meia altura e pintura em cima."""
    def paint(col, h, r):
        if h < 16:
            if col % 4 == 0 or h % 4 == 3:
                return 5
            return 5 if r.random() < 0.03 else 6
        if h == 16:
            return 4  # friso
        return PLASTER if r.random() < 0.05 else PLASTER_LIGHT
    wall('parede-banheiro-f1-1', paint, seed=51)


def azulejo_branco():
    """★★ Banheiro: azulejo branco até o teto."""
    def paint(col, h, r):
        if col % 4 == 0 or h % 4 == 3:
            return 5
        return 5 if r.random() < 0.03 else 6
    wall('parede-banheiro-f1-2', paint, seed=52)


def metro():
    """★★★ Banheiro: azulejo metrô azul-claro, deitado e desencontrado, com rejunte branco."""
    def paint(col, h, r):
        course = h // 4
        if h % 4 == 3 or (col + (course % 2) * 4) % 8 == 0:
            return 6
        if h % 4 == 2 and r.random() < 0.4:
            return 6 if r.random() < 0.3 else 21  # brilho na beirada de cima
        return 21
    wall('parede-banheiro-f1-3', paint, seed=53)


def pastilhas_verdes():
    """★★★★ Banheiro: pastilhas de vidro verdes."""
    pick = per_cell(54)

    def paint(col, h, r):
        if col % 3 == 0 or h % 3 == 2:
            return 5
        return pick((col // 3 % 22, h // 3), (17, 17, 17, 17, 18, 16))
    wall('parede-banheiro-f1-4', paint, length=64, seed=54)


def marmore_parede():
    """★★★★★ Banheiro: placas de mármore branco com veios cinza."""
    L = 128
    tau = 2 * math.pi

    def paint(col, h, r):
        if col % 32 == 0 or h == 17:
            return 5
        wobble = 0.6 * math.sin(tau * col / L * 2 + h / 9) + 0.3 * math.sin(tau * col / L * 5)
        vein = math.sin(tau * col / L * 3 + h / 6 + wobble * 2)
        if abs(vein) < 0.05:
            return 4
        if abs(vein) < 0.14 and r.random() < 0.6:
            return 5
        return 5 if r.random() < 0.03 else 6
    wall('parede-banheiro-f1-5', paint, length=L, seed=55)


if __name__ == '__main__':
    cement_floor()
    plaster_wall()
    for make in (caquinho, ceramica_bege, laminado, porcelanato, taco,
                 ceramica_branca, antiderrapante, pastilhas, ladrilho, marmore,
                 pintura_branca, grafiato, papel_listrado, tijolinho, lambri,
                 barrado_branco, azulejo_branco, metro, pastilhas_verdes, marmore_parede):
        make()
