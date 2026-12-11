"""
Micro-ondas de 1 a 5 estrelas (itens micro-ondas-f1-1 a micro-ondas-f1-5 do
catálogo, fabricante 1). Rode da raiz do repositório:
python3 tools/arte/micro_ondas.py

O micro-ondas vem com o móvel embaixo (banquinho, fruteira, balcão ou torre),
em 1 tile, encostado no fundo (y baixo). A porta fica na frente (face +y);
as costas mostram o fundo do micro-ondas e do móvel.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


def microwave(a, c, x0, x1, y0, y1, h0, h1, window=2, panel=None, door=None):
    """Micro-ondas: caixa com a porta (vidro) à esquerda e o painel à direita,
    na frente (plano y1). Devolve a caixa."""
    m = a.box(x0, x1, y0, y1, h0, h1, *c)
    split = x0 + (x1 - x0) * 0.72  # onde acaba a porta e começa o painel
    if door is not None:
        a.rect_y(x0 + 0.03, split - 0.02, y1, h0 + 0.6, h1 - 0.6, door, m)
    a.rect_y(x0 + 0.12, split - 0.10, y1, h0 + 2, h1 - 1.8, window, m)  # vidro
    a.line((split, y1, h0 + 0.6), (split, y1, h1 - 0.6), c[2], m)
    if panel is not None:
        a.rect_y(split + 0.03, x1 - 0.03, y1, h1 - 2.2, h1 - 0.8, panel, m)
    a.dot(((x0 + x1) / 2, y0, (h0 + h1) / 2), c[2], m)  # grade de ventilação (costas)
    return m, split


def estrela1(back=False):
    """Micro-ondas velho e amarelado, de botão de girar, com a porta presa
    com fita, em cima de um banquinho de plástico vermelho."""
    a = Art('micro-ondas-f1-1', 1, 1, 18, back=back)
    for x in (0.24, 0.70):  # pés do banquinho
        for y in (0.24, 0.70):
            a.box(x, x + 0.06, y, y + 0.06, 0, 9, 13, 13, 12)
    a.box(0.20, 0.80, 0.20, 0.80, 9, 10, 14, 13, 12)  # assento
    m, split = microwave(a, (23, 23, 11), 0.16, 0.84, 0.26, 0.72, 10, 17)
    for h in (15.2, 12.6):  # botões de girar
        a.spot((split + 0.10, 0.72, h), 1.0, 1.0, 4, m)
    a.line((split - 0.04, 0.72, 12.4), (split + 0.02, 0.72, 15), 11, m)  # fita na porta
    return a


def estrela2(back=False):
    """Micro-ondas branco de 20 litros com painel de botões, numa mesinha
    de madeira com toalha xadrez."""
    a = Art('micro-ondas-f1-2', 1, 1, 19, back=back)
    for x in (0.18, 0.76):  # pés da mesinha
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
    m, split = microwave(a, (6, 5, 4), 0.16, 0.84, 0.24, 0.72, 11, 18, window=3, panel=5)
    for h in (13.2, 14.6):
        a.line((split + 0.05, 0.72, h), (0.80, 0.72, h), 4, m)  # botões
    return a


def counter(a, c, top, h=13, drawer=True):
    """Balcão embaixo do micro-ondas, com tampo. Devolve o corpo."""
    body = a.box(0.12, 0.88, 0.16, 0.84, 0, h, *c)
    a.box(0.10, 0.90, 0.14, 0.86, h, h + 1, *top)
    if drawer:
        a.line((0.14, 0.84, h - 3), (0.86, 0.84, h - 3), c[2], body)
        a.line((0.44, 0.84, h - 1.5), (0.56, 0.84, h - 1.5), 5, body)
    return body


def estrela3(back=False):
    """Micro-ondas de inox espelhado de 30 litros, painel digital, num
    balcão de madeira com gaveta e porta."""
    a = Art('micro-ondas-f1-3', 1, 1, 21, back=back)
    body = counter(a, (9, 8, 7), (10, 9, 8))
    a.line((0.50, 0.84, 0.5), (0.50, 0.84, 9.5), 7, body)  # 2 portas
    for x in (0.44, 0.56):
        a.dot((x, 0.84, 7.5), 5, body)
    m, split = microwave(a, (5, 4, 3), 0.18, 0.82, 0.24, 0.70, 14, 20.4,
                         window=3, panel=2, door=4)
    a.line((0.26, 0.70, 15.4), (0.36, 0.70, 18.8), 6, m)  # porta espelhada
    a.dot((split + 0.08, 0.70, 18.9), 18, m)
    a.dot((split + 0.13, 0.70, 18.9), 18, m)
    return a


def estrela4(back=False):
    """Micro-ondas preto com grill e painel touch, esquentando um prato,
    num balcão cinza com nichos."""
    a = Art('micro-ondas-f1-4', 1, 1, 21, back=back)
    body = counter(a, (5, 4, 3), (3, 3, 2), drawer=False)
    a.rect_y(0.16, 0.84, 0.84, 1, 5.5, 2, body)  # nichos
    a.rect_y(0.16, 0.84, 0.84, 7, 12, 2, body)
    for h in (7.4, 8.2, 9.0):  # pratos guardados
        a.line((0.22, 0.84, h), (0.40, 0.84, h), 6, body)
    m, split = microwave(a, (2, 2, 1), 0.18, 0.82, 0.24, 0.70, 14, 20.4,
                         window=23, panel=2)
    a.spot((0.38, 0.70, 15.8), 2.0, 0.6, 6, m)  # prato girando
    a.dot((split + 0.08, 0.70, 18.9), 20, m)
    a.dot((split + 0.13, 0.70, 18.9), 20, m)
    a.dot((split + 0.10, 0.70, 16.6), 3, m)
    return a


def estrela5(back=False):
    """Torre quente de madeira escura com micro-ondas e forno elétrico de
    embutir em inox, gaveta embaixo e porta em cima."""
    a = Art('micro-ondas-f1-5', 1, 1, 31, back=back)
    body = a.box(0.10, 0.90, 0.12, 0.84, 0, 30.5, 8, 7, 7)
    for h in (5.6, 22.2):
        a.line((0.12, 0.84, h), (0.88, 0.84, h), 7, body)
    a.line((0.40, 0.84, 3.6), (0.60, 0.84, 3.6), 5, body)  # puxadores
    a.line((0.40, 0.84, 23.6), (0.60, 0.84, 23.6), 5, body)
    oven = a.box(0.16, 0.84, 0.82, 0.86, 7, 14.4, 5, 5, 4)  # forno de embutir
    a.rect_y(0.24, 0.76, 0.86, 7.8, 12, 2, oven)
    a.line((0.22, 0.86, 13.2), (0.78, 0.86, 13.2), 6, oven)
    mw = a.box(0.16, 0.84, 0.82, 0.86, 15.4, 21.2, 5, 5, 4)  # micro-ondas
    a.rect_y(0.22, 0.58, 0.86, 16.2, 20.4, 2, mw)
    a.rect_y(0.64, 0.80, 0.86, 19, 20.4, 2, mw)
    a.dot((0.68, 0.86, 19.6), 20, mw)
    a.dot((0.74, 0.86, 19.6), 20, mw)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
