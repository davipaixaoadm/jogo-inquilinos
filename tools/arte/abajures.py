"""
Abajures de 1 a 5 estrelas (itens abajur-f1-1 a abajur-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/abajures.py

Ocupam 1 tile, no meio dele, e são itens pequenos: vão no chão ou em cima de
um tampo (mesa de cabeceira, por exemplo). São redondos e simétricos, então
saem só de frente e no jogo giram em 2 posições.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


def shade(a, h0, h1, c, r=0.20, cx=0.50, cy=0.50, inset=0.07):
    """Cúpula: tronco mais estreito em cima."""
    return a.box(cx - r, cx + r, cy - r, cy + r, h0, h1, *c, inset=inset)


def estrela1():
    """Abajur velho de cúpula de pano amarelada e torta, com o fio emendado
    com fita isolante."""
    a = Art('abajur-f1-1', 1, 1, 12)
    a.box(0.40, 0.60, 0.40, 0.60, 0, 1, 4, 3, 3)  # base
    a.box(0.43, 0.57, 0.43, 0.57, 1, 6, 3, 3, 2)  # haste
    body = shade(a, 6, 11, (23, 23, 11), cx=0.53, inset=0.08)  # torta
    a.spot((0.56, 0.70, 8), 1.0, 1.0, 11, body)  # mancha
    a.line((0.50, 0.40, 0.4), (0.50, 0.08, 0.2), 2)  # fio
    a.dot((0.50, 0.22, 0.3), 1)  # fita isolante
    return a


def estrela2():
    """Abajur de base de cerâmica branca e cúpula de tecido bege."""
    a = Art('abajur-f1-2', 1, 1, 14)
    a.box(0.38, 0.62, 0.38, 0.62, 0, 4, 6, 5, 4, inset=0.03)  # base de cerâmica
    a.box(0.43, 0.57, 0.43, 0.57, 4, 8, 4, 4, 3)
    shade(a, 8, 13.5, (24, 24, 11))
    return a


def estrela3():
    """Abajur de madeira torneada com cúpula de linho cru."""
    a = Art('abajur-f1-3', 1, 1, 15)
    wood = (11, 10, 9)  # madeira clara, para aparecer em cima de tampo de madeira
    a.box(0.36, 0.64, 0.36, 0.64, 0, 1.2, 10, 9, 8)  # pé
    col = a.box(0.41, 0.59, 0.41, 0.59, 1.2, 9, *wood)  # coluna torneada
    for h in (3.2, 5.6):  # anéis
        a.line((0.41, 0.59, h), (0.59, 0.59, h), 9, col)
        a.line((0.59, 0.41, h), (0.59, 0.59, h), 8, col)
    body = shade(a, 8.5, 14.5, (6, 5, 4), r=0.22)
    a.line((0.30, 0.72, 9.2), (0.70, 0.72, 9.2), 4, body)  # barra da cúpula
    return a


def estrela4():
    """Luminária de LED cilíndrica branca, de luz quente e toque para
    acender."""
    a = Art('abajur-f1-4', 1, 1, 10)
    a.box(0.38, 0.62, 0.38, 0.62, 0, 1, 3, 3, 2)  # base
    body = a.box(0.39, 0.61, 0.39, 0.61, 1, 9.5, 23, 23, 22)  # luz quente
    a.line((0.40, 0.61, 2.2), (0.60, 0.61, 2.2), 6, body)  # anel de toque
    return a


def estrela5():
    """Abajur de cristal com base dourada e cúpula de seda."""
    a = Art('abajur-f1-5', 1, 1, 16)
    a.box(0.38, 0.62, 0.38, 0.62, 0, 1.2, 22, 22, 11)  # base dourada
    crystal = a.box(0.42, 0.58, 0.42, 0.58, 1.2, 6.5, 6, 21, 5, inset=-0.02)
    a.dot((0.46, 0.58, 4.4), 6, crystal)  # brilho
    a.box(0.43, 0.57, 0.43, 0.57, 6.5, 8.5, 22, 22, 11)
    shade(a, 8.5, 14.8, (6, 6, 5), r=0.24)
    a.box(0.48, 0.52, 0.48, 0.52, 14.8, 15.8, 22, 22, 11)  # pináculo
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(lambda back, m=model: m(), OUT, with_back=False)
