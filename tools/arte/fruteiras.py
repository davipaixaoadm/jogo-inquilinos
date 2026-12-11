"""
Fruteiras de 1 a 5 estrelas (itens fruteira-f1-1 a fruteira-f1-5 do
catálogo, fabricante 1). Rode da raiz do repositório:
python3 tools/arte/fruteiras.py

Item pequeno de 1 tile: fica no chão ou em cima de um tampo. São redondas,
então saem só de frente (giram em 2 posições). A tigela é torneada como o
vaso de flores (`vase`, em vasos_flores.py) e as frutas são desenhadas como
as flores: aparecem acima da boca da tigela, com contorno por fora do monte.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import build  # noqa: E402
from plantas import OUTLINE  # noqa: E402
from vasos_flores import BASE, CX, H, W, Bouquet, item, vase  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


class Fruits(Bouquet):
    """O monte de frutas, de trás para a frente."""

    def fruit(self, cx, cy, r, c, rim, shine=None):
        """Fruta redonda (laranja, maçã), com brilho em cima à esquerda."""
        self.round(cx, cy, r, r * 0.9, c, rim)
        if shine:
            self.grid[cy - 1][cx - 1] = shine

    def banana(self, cx, cy, length, c=22, tilt=0.0, spot=None):
        """Banana: um arco de 2 px de grossura, com as pontas para cima (e
        `tilt` para inclinar), e o cabinho escuro na ponta da direita."""
        def hit(x, y):
            t = (x - cx) / (length / 2)
            return abs(t) <= 1 and 0 <= y - (cy - 1.3 * t * t + tilt * t) <= 1.9
        self.head(hit, c)
        end = int(cx + length / 2 - 0.5)
        tip = int(cy - 1.3 + tilt) + 1
        if 0 <= tip < H:
            self.grid[tip][end] = 8
        if spot:
            self.grid[cy + 1][cx - 1] = spot
            self.grid[cy][cx + 2] = spot

    def grapes(self, cx, cy, light=18, dark=17):
        """Cacho de uva: bolinhas de 1 px alternando as cores, em triângulo."""
        def hit(x, y):
            return 0 <= y - cy <= 3 and abs(x - cx) <= 2 - (y - cy) * 0.5
        self.head(hit, dark)
        for y in range(cy, cy + 4):
            for x in range(cx - 2, cx + 3):
                if (x, y) in self.heads and (x + y) % 2 == 0:
                    self.grid[y][x] = light


def estrela1():
    """Bacia de plástico com bananas passadas."""
    f = Fruits()
    f.banana(9, 9, 9, 23, tilt=-0.5, spot=10)
    f.banana(9, 10, 9, 22, tilt=0.4, spot=8)
    grid = vase(f.done(), [(0, 4), (2.5, 6)], (21, 20, 19), 19)
    return item('fruteira-f1-1', grid)


def estrela2():
    """Fruteira de arame com laranjas e bananas."""
    f = Fruits()
    f.banana(8, 6, 8, 23, tilt=-0.6)
    for x, y in ((12, 7), (6, 9), (10, 9)):
        f.fruit(x, y, 2.0, 22, 10, shine=23)

    def wire(u, t):  # trama do arame
        return 2 if (int((u + 1) * 5) + int(t * 2)) % 2 == 0 else None
    grid = vase(f.done(), [(0, 3.2), (5, 5.2)], (5, 4, 3), 2, paint=wire)
    return item('fruteira-f1-2', grid)


def estrela3():
    """Fruteira de madeira com maçãs, bananas e uvas."""
    f = Fruits()
    f.grapes(12, 7)
    f.banana(7, 8, 8, 22, tilt=-0.4)
    f.fruit(5, 11, 2.0, 14, 13, shine=15)  # maçã vermelha
    f.fruit(9, 11, 2.0, 18, 17, shine=6)  # maçã verde
    f.fruit(13, 11, 1.9, 14, 13, shine=15)
    grid = vase(f.done(), [(0, 3.5), (1.5, 5), (3, 6)], (10, 9, 8), 7)
    return item('fruteira-f1-3', grid)


def estrela4():
    """Fruteira de dois andares, de metal, com frutas nos dois."""
    low = Fruits()
    low.banana(10, 10, 8, 22, tilt=-0.5)
    low.fruit(6, 12, 1.9, 14, 13, shine=15)
    low.fruit(12, 12, 1.9, 22, 10, shine=23)
    top = Fruits()
    top.grapes(8, 2)
    top.fruit(11, 4, 1.8, 18, 17, shine=6)
    grid = vase(low.done(), [(0, 4.5), (1.2, 6)], (5, 4, 3), 3)
    upper = vase(top.done(), [(0, 3.2), (1, 4.2)], (5, 4, 3), 3, base=7)
    for y in range(6, BASE - 5):  # haste no meio, atrás das frutas de baixo
        if not grid[y][CX]:
            grid[y][CX] = 4
            for x in (CX - 1, CX + 1):
                if not grid[y][x]:
                    grid[y][x] = OUTLINE
    for y in range(H):
        for x in range(W):
            if upper[y][x]:
                grid[y][x] = upper[y][x]
    return item('fruteira-f1-4', grid)


def estrela5():
    """Fruteira de cristal com pé, com abacaxi, uvas e manga."""
    f = Fruits()
    for x0, x1, top in ((8, 9, 1), (9, 10, 0), (10, 11, 1)):  # coroa do abacaxi
        f.head(lambda x, y, x0=x0, x1=x1, top=top: x0 <= x < x1 and top <= y < 4, 17)
    f.head(lambda x, y: ((x - 9.5) / 2) ** 2 + ((y - 6.5) / 2.6) ** 2 <= 1, 22)  # abacaxi
    for x, y in ((9, 5), (8, 6), (10, 6), (9, 7), (8, 8), (10, 8)):
        f.grid[y][x] = 10  # gomos
    f.grapes(5, 7)
    f.head(lambda x, y: ((x - 13.5) / 2.3) ** 2 + ((y - 8.5) / 1.6) ** 2 <= 1, 14)  # manga
    f.grid[8][14] = 22
    f.grid[8][15] = 22

    def sparkle(u, t):  # lapidação do cristal
        return 6 if t > 2 and (int((u + 1) * 4) + int(t)) % 3 == 0 else None
    grid = vase(f.done(), [(0, 2.6), (0.8, 2.6), (1, 1), (2.5, 1), (3, 3), (5, 5.6)],
                (6, 21, 5), 21, paint=sparkle)
    return item('fruteira-f1-5', grid)


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(lambda back, m=model: m(), OUT, with_back=False)
