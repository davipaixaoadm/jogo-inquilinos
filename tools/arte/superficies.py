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


def save(name, kind, width, height, variants):
    data = {'format': 'inquilinos-superficie', 'version': 1, 'name': name, 'kind': kind,
            'palette': 'provisoria', 'width': width, 'height': height,
            'variants': [[''.join(SYM[c - 1] for c in row) for row in grid] for grid in variants]}
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, f'{name}.json'), 'w') as f:
        f.write(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
    print(f'{name}.json')


def tile_uv(lx, ly):
    """Posição do pixel no tile, de 0 a 1 nos dois eixos (fora disso é do vizinho)."""
    X, Y = lx + 0.5 - TILE_W / 2, ly + 0.5 - TILE_H / 2
    return (X / 16 + Y / 8) / 2 + 0.5, (Y / 8 - X / 16) / 2 + 0.5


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


if __name__ == '__main__':
    cement_floor()
    plaster_wall()
