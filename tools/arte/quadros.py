"""
Quadros de parede de 1 a 5 estrelas (itens quadro-f1-1 a quadro-f1-5 do
catálogo, fabricante 1). Rode da raiz do repositório:
python3 tools/arte/quadros.py

Item da camada da parede: fica pendurado na parede do fundo, no tile
encostado nela. O desenho já vem na altura em que o quadro fica (de uns
16 px do chão para cima, acima de uma cômoda), colado no plano y = 0 do
tile, que é a parede. Na direção 1 o jogo espelha a arte e o quadro vai para
a outra parede. Só tem desenho de frente. Os de 3 estrelas para cima ocupam
2 tiles de parede. A pintura é feita pixel a pixel na face (`picture`).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402
from porta_retratos import picture  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


def canvas(a, x0, x1, h0, h1, colors, paint, depth=0.05, side=0.0, rim=0.0):
    """Peça pendurada na parede (de y = 0 a `depth`), com `paint(u, v)` na
    frente, dentro da borda (`side` em tiles, `rim` em px)."""
    p = a.box(x0, x1, 0, depth, h0, h1, *colors)
    picture(a, p, 'y', depth, x0 + side, x1 - side, h0 + rim, h1 - rim, paint)
    return p


def inside(u, v, u0, u1, v0, v1):
    return u0 <= u <= u1 and v0 <= v <= v1


def estrela1(back=False):
    """Pôster de show desbotado, preso com fita crepe e com a ponta dobrada."""
    a = Art('quadro-f1-1', 1, 1, 29)

    def poster(u, v):
        if u > 0.8 and v < 0.15 and (u - 0.8) * 1.6 > v:  # ponta dobrada
            return 6
        if (u < 0.14 or u > 0.86) and v > 0.88:  # fita crepe
            return 23
        if 0.72 < v < 0.86 and 0.15 < u < 0.85:  # nome da banda
            return 22
        if (u - 0.5) ** 2 + ((v - 0.42) * 0.8) ** 2 < 0.06:  # o cantor, de longe
            return 15
        return 3
    canvas(a, 0.22, 0.78, 16, 28, (5, 4, 3), poster, depth=0.02)
    return a


def estrela2(back=False):
    """Quadro de feira com cachoeira e moldura de plástico dourado."""
    a = Art('quadro-f1-2', 1, 1, 29)

    def waterfall(u, v):
        if 0.42 < u < 0.6 and v < 0.8:  # a queda d'água
            return 6 if int(v * 12) % 3 else 21
        if v > 0.8:
            return 21  # céu
        if v < 0.2:
            return 20  # lago
        return 17 if u < 0.42 else 16  # mato
    canvas(a, 0.2, 0.8, 16, 27, (22, 22, 10), waterfall, side=0.1, rim=1.6)
    return a


def estrela3(back=False):
    """Tela grande sem moldura com pintura abstrata colorida."""
    a = Art('quadro-f1-3', 2, 1, 30)

    def abstract(u, v):
        if (u - 0.3) ** 2 + ((v - 0.55) * 0.55) ** 2 < 0.03:
            return 14
        if inside(u, v, 0.55, 0.85, 0.15, 0.65):
            return 20
        if abs(v - (0.85 - u * 0.5)) < 0.06:
            return 22
        if inside(u, v, 0.08, 0.3, 0.05, 0.25):
            return 2
        return 6
    canvas(a, 0.25, 1.75, 15, 29, (5, 5, 4), abstract, depth=0.06)
    return a


def estrela4(back=False):
    """Três telas lado a lado com o pôr do sol na praia."""
    a = Art('quadro-f1-4', 2, 1, 29)
    x0, x1 = 0.2, 1.8

    def sunset(u, v):  # o desenho todo, de x0 a x1; cada tela pinta o seu pedaço
        if (u - 0.55) ** 2 + ((v - 0.45) * 0.5) ** 2 < 0.004:
            return 23  # o sol
        if inside(u, v, 0.08, 0.1, 0.0, 0.75) or (abs(v - 0.75) < 0.05 and 0.02 < u < 0.18):
            return 2  # o coqueiro
        if v < 0.15:
            return 11  # areia
        if v < 0.4:
            return 20  # mar
        return 22 if v < 0.55 else 14 if v < 0.75 else 19
    for p0, p1 in ((0.2, 0.68), (0.76, 1.24), (1.32, 1.8)):
        def part(u, v, p0=p0, p1=p1):
            return sunset((p0 + (p1 - p0) * u - x0) / (x1 - x0), v)
        canvas(a, p0, p1, 16, 28, (5, 5, 4), part, depth=0.05)
    return a


def estrela5(back=False):
    """Pintura a óleo de paisagem, com moldura dourada trabalhada e luz de galeria."""
    a = Art('quadro-f1-5', 2, 1, 33)

    def landscape(u, v):
        if inside(u, v, 0.62, 0.72, 0.25, 0.38):
            return 13 if v > 0.33 else 6  # a casinha
        if (u - 0.25) ** 2 + ((v - 0.5) * 0.7) ** 2 < 0.012:
            return 16  # a árvore
        if inside(u, v, 0.245, 0.255, 0.2, 0.42):
            return 8
        if v > 0.6:
            return 21 if v > 0.75 else 23  # céu
        if v > 0.42:
            return 16 if (u * 3 + v) % 1 < 0.5 else 17  # morros
        return 18 if v > 0.2 else 17  # campo
    f = canvas(a, 0.18, 1.82, 14, 30, (22, 22, 10), landscape, depth=0.07, side=0.14, rim=2.2)

    def carving(u, v):  # o entalhe da moldura: pontinhos escuros na borda
        edge = u < 0.08 or u > 0.92 or v < 0.12 or v > 0.88
        return 10 if edge and (round(u * 24) + round(v * 8)) % 3 == 0 else 0
    picture(a, f, 'y', 0.07, 0.18, 1.82, 14, 30, carving)
    a.box(0.85, 1.15, 0.04, 0.16, 31, 32.2, 22, 10, 10)  # luz de galeria
    a.line((1.0, 0.02, 30), (1.0, 0.08, 31), 10)  # braço
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(lambda back, m=model: m(), OUT, with_back=False)
