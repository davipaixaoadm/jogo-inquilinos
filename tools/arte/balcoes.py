"""
Balcões de 1 a 5 estrelas (itens balcao-f1-1 a balcao-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/balcoes.py

1 tile, portas e gavetas viradas para a frente (face +y); de costas aparece o
fundo do móvel. Têm tampo (`a.surface`, a altura dele em px): o micro-ondas e
outros itens pequenos ficam em cima. Por isso o tampo fica livre.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


def counter(a, c, top, h=13):
    """Corpo do balcão e o tampo em cima (de h a h + 1). Devolve o corpo."""
    body = a.box(0.12, 0.88, 0.16, 0.84, 0, h, *c)
    a.box(0.10, 0.90, 0.14, 0.86, h, h + 1, *top)
    a.surface = h + 1
    return body


def estrela1(back=False):
    """Banquinho de plástico vermelho fazendo as vezes de balcão."""
    a = Art('balcao-f1-1', 1, 1, 10, back=back)
    for x in (0.24, 0.70):  # pés
        for y in (0.24, 0.70):
            a.box(x, x + 0.06, y, y + 0.06, 0, 9, 13, 13, 12)
    a.box(0.20, 0.80, 0.20, 0.80, 9, 10, 14, 13, 12)  # assento
    a.surface = 10
    return a


def estrela2(back=False):
    """Mesinha de apoio de madeira com toalha xadrez."""
    a = Art('balcao-f1-2', 1, 1, 11, back=back)
    for x in (0.18, 0.76):  # pés
        for y in (0.18, 0.76):
            a.box(x, x + 0.06, y, y + 0.06, 0, 9, 9, 8, 7)
    cloth = a.box(0.12, 0.88, 0.12, 0.88, 8, 11, 6, 6, 5, over=1.0)  # toalha
    for k, x in enumerate((0.18, 0.30, 0.42, 0.54, 0.66, 0.78)):  # xadrez
        for h in (8.8, 10.2):
            if (k + (h > 9)) % 2 == 0:
                a.line((x, 0.88, h - 0.5), (x + 0.10, 0.88, h - 0.5), 13, cloth)
                a.line((x, 0.88, h), (x + 0.10, 0.88, h), 13, cloth)
                a.line((0.88, x, h - 0.5), (0.88, x + 0.10, h - 0.5), 12, cloth)
                a.line((0.88, x, h), (0.88, x + 0.10, h), 12, cloth)
    a.surface = 11
    return a


def estrela3(back=False):
    """Balcão de madeira com gaveta e 2 portas."""
    a = Art('balcao-f1-3', 1, 1, 14, back=back)
    body = counter(a, (9, 8, 7), (10, 9, 8))
    if not back:
        a.line((0.14, 0.84, 10), (0.86, 0.84, 10), 7, body)  # gaveta
        a.line((0.44, 0.84, 11.5), (0.56, 0.84, 11.5), 5, body)
        a.line((0.50, 0.84, 0.5), (0.50, 0.84, 9.5), 7, body)  # 2 portas
        for x in (0.44, 0.56):
            a.dot((x, 0.84, 7.5), 5, body)
    return a


def estrela4(back=False):
    """Balcão cinza com nichos e pratos guardados."""
    a = Art('balcao-f1-4', 1, 1, 14, back=back)
    body = counter(a, (5, 4, 3), (3, 3, 2))
    if not back:
        a.rect_y(0.16, 0.84, 0.84, 1, 5.5, 2, body)  # nichos
        a.rect_y(0.16, 0.84, 0.84, 7, 12, 2, body)
        for h in (7.4, 8.2, 9.0):  # pratos guardados
            a.line((0.22, 0.84, h), (0.40, 0.84, h), 6, body)
        a.rect_y(0.56, 0.74, 0.84, 1, 3.5, 19, body)  # potes
        a.rect_y(0.60, 0.70, 0.84, 3.5, 4.2, 6, body)
    return a


def estrela5(back=False):
    """Balcão de madeira escura com tampo de quartzo branco e 3 gavetas."""
    a = Art('balcao-f1-5', 1, 1, 14, back=back)
    a.box(0.16, 0.84, 0.20, 0.80, 0, 1, 2, 2, 2)  # rodapé recuado
    body = a.box(0.12, 0.88, 0.16, 0.84, 1, 13, 8, 7, 7)
    a.box(0.10, 0.90, 0.14, 0.86, 13, 14, 6, 6, 5)  # quartzo
    a.surface = 14
    if not back:
        for h in (5, 9):  # 3 gavetas
            a.line((0.14, 0.84, h), (0.86, 0.84, h), 7, body)
        for h in (3.4, 7.4, 11.4):  # puxadores
            a.line((0.40, 0.84, h), (0.60, 0.84, h), 4, body)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
