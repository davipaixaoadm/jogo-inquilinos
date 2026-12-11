"""
Livros de 1 a 5 estrelas (itens livros-f1-1 a livros-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/livros.py

Item pequeno de 1 tile: fica no chão ou em cima de um tampo. As lombadas
ficam viradas para a frente (face +y); de costas aparece o lado das páginas.
Um livro tem 1 ou 2 px de grossura: como caixa, viraria só contorno. Então a
pilha (ou a fileira) é uma caixa só, e cada livro é pintado pixel a pixel
nas faces dela (`picture`, do porta_retratos.py).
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
PAGES = 23


def faces(a, back, part, box, front=None, side=None, rear=None, rear_side=None):
    """Pinta as faces que aparecem da caixa `box` = (x0, x1, y0, y1, h0, h1):
    de frente, a face +y (`front`) e a +x (`side`); de costas, a -y (`rear`)
    e a -x (`rear_side`). Cada pintura é `paint(u, v)`, como em `picture`."""
    x0, x1, y0, y1, h0, h1 = box
    if back:
        x0, x1, y0, y1 = 1 - x1, 1 - x0, 1 - y1, 1 - y0
        front, side = rear, rear_side
    if front:
        picture(a, part, 'y', y1, x0, x1, h0, h1, front)
    if side:
        picture(a, part, 'x', x1, y0, y1, h0, h1, side)


def bands(colors):
    """Pintura em faixas de baixo para cima (um livro por faixa)."""
    return lambda u, v: colors[min(len(colors) - 1, int(v * len(colors)))]


def columns(colors):
    """Pintura em colunas da esquerda para a direita (um livro de pé por coluna)."""
    return lambda u, v: colors[min(len(colors) - 1, int(u * len(colors)))]


def pages(edge, n):
    """Páginas vistas de lado, com a capa de cada livro marcando a divisão."""
    return lambda u, v: edge if int(v * n * 2) % 2 == 1 and int(v * n * 2) < n * 2 - 1 else PAGES


def estrela1(back=False):
    """Pilha de revistas velhas e gibis amarrados com barbante."""
    a = Art('livros-f1-1', 1, 1, 1, back=back)
    box = (0.30, 0.70, 0.36, 0.64, 0, 4)
    p = a.box(*box, 21, 20, PAGES)
    a.rect_top(0.33, 0.67, 0.39, 0.46, 4, 13, p)  # título da revista de cima
    spines = [20, 22, 13, 18]
    faces(a, back, p, box, front=bands(spines), side=pages(10, 4),
          rear=pages(10, 4), rear_side=bands(spines[::-1]))
    a.line((0.56, 0.64, 0.3), (0.56, 0.64, 4), 11, p)  # barbante
    a.line((0.56, 0.36, 4), (0.56, 0.64, 4), 11, p)
    return a


def estrela2(back=False):
    """Pilha de livros didáticos usados, um com a capa rasgada."""
    a = Art('livros-f1-2', 1, 1, 1, back=back)
    big = (0.28, 0.72, 0.34, 0.66, 0, 3)
    p = a.box(*big, 20, 19, PAGES)
    faces(a, back, p, big, front=bands([20, 13]), side=pages(13, 2),
          rear=pages(13, 2), rear_side=bands([20, 13]))
    top = (0.32, 0.66, 0.37, 0.62, 3, 4.6)  # o de cima, menor e verde
    q = a.box(*top, 18, 17, PAGES)
    faces(a, back, q, top, front=lambda u, v: 6 if 0.2 < u < 0.4 else 17)
    a.rect_top(0.32, 0.43, 0.37, 0.47, 4.6, PAGES, q)  # canto da capa rasgado
    return a


def estrela3(back=False):
    """Livros de pé, de cores variadas, entre dois apoios de madeira."""
    a = Art('livros-f1-3', 1, 1, 2, back=back)
    a.box(0.26, 0.32, 0.36, 0.64, 0, 5, 10, 9, 8)  # apoio da esquerda
    tall = (0.32, 0.50, 0.38, 0.62, 0, 6.5)
    low = (0.50, 0.66, 0.38, 0.62, 0, 5.5)
    for box, spines, cover in ((tall, [20, 13, 22], 13), (low, [18, 15, 5], 5)):
        p = a.box(*box, PAGES, PAGES, cover)
        faces(a, back, p, box, front=columns(spines), rear=columns([PAGES, 11] * 2))
    a.box(0.66, 0.72, 0.36, 0.64, 0, 5, 10, 9, 8)  # apoio da direita
    return a


def estrela4(back=False):
    """Coleção de capa dura, azul e preta, entre apoios de metal."""
    a = Art('livros-f1-4', 1, 1, 3, back=back)
    a.box(0.25, 0.29, 0.35, 0.65, 0, 5.5, 5, 4, 3)  # apoio de metal
    box = (0.29, 0.71, 0.37, 0.63, 0, 7)
    p = a.box(*box, PAGES, PAGES, 19)

    def spines(u, v):  # azul e preto alternados, com duas faixas douradas
        if 0.15 < v < 0.25 or 0.75 < v < 0.85:
            return 22
        return 19 if int(u * 6) % 2 == 0 else 2
    faces(a, back, p, box, front=spines, rear=columns([PAGES, 11] * 3))
    a.box(0.71, 0.75, 0.35, 0.65, 0, 5.5, 5, 4, 3)
    return a


def estrela5(back=False):
    """Enciclopédia de capa de couro com letras douradas, entre apoios de mármore."""
    a = Art('livros-f1-5', 1, 1, 4, back=back)
    left = (0.20, 0.27, 0.34, 0.66, 0, 6)
    m = a.box(*left, 6, 5, 4)  # mármore
    faces(a, back, m, left, side=lambda u, v: 3 if abs(u - v) < 0.12 else 0,
          rear_side=lambda u, v: 3 if abs(u - v) < 0.12 else 0)
    box = (0.27, 0.73, 0.36, 0.64, 0, 8)
    p = a.box(*box, PAGES, PAGES, 12)

    def spines(u, v):  # couro vinho e vermelho, alternados, com filetes dourados
        if 0.12 < v < 0.24 or 0.7 < v < 0.82:
            return 22
        return 12 if int(u * 5) % 2 == 0 else 13
    faces(a, back, p, box, front=spines, rear=columns([PAGES, 11] * 4))
    right = (0.73, 0.80, 0.34, 0.66, 0, 6)
    m2 = a.box(*right, 6, 5, 4)
    faces(a, back, m2, right, side=lambda u, v: 3 if abs(u - (1 - v)) < 0.12 else 0,
          rear_side=lambda u, v: 3 if abs(u - (1 - v)) < 0.12 else 0)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
