"""
TVs de 1 a 5 estrelas (itens tv-f1-1 a tv-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/tvs.py

A TV é um item pequeno: fica no chão ou em cima de um tampo (o rack, em
racks.py). As de tubo e a LCD de 32" ocupam 1 tile; as de 50" e 65", 2 tiles
de largura (x) e 1 de fundo (y). A tela fica virada para a frente (face +y);
de costas aparecem o fundo da TV e os cabos.
"""
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

PRETO = (2, 2, 1)  # plástico preto das TVs de tela fina


def bands(a, owner, x0, x1, y, h0, h1, colors):
    """Tela em faixas horizontais, de cima para baixo: [(fração da altura, cor)]."""
    top = h1
    for frac, c in colors:
        bottom = max(h0, top - (h1 - h0) * frac)
        a.rect_y(x0, x1, y, bottom, top, c, owner)
        top = bottom


def static(a, owner, x0, x1, y, h0, h1, seed=1):
    """Chuvisco: pontos cinza ao acaso."""
    rnd = random.Random(seed)
    a.rect_y(x0, x1, y, h0, h1, 4, owner)
    h = h0
    while h <= h1:
        x = x0
        while x <= x1:
            a.dot((x, y, h), rnd.choice((3, 5, 5, 6)), owner)
            x += 1 / 16
        h += 0.5


def slim(a, x0, x1, y0, y1, h0, h1, screen=0.4):
    """TV de tela fina: o painel preto. Devolve o painel e a moldura da tela."""
    p = a.box(x0, x1, y0, y1, h0, h1, *PRETO)
    a.line((x0 + 0.04, y0, h0 + 1.5), (x1 - 0.04, y0, h0 + 1.5), 3, p)  # cabos (costas)
    return p, (x0 + 0.04, x1 - 0.04, y1, h0 + screen + 0.4, h1 - screen)


def estrela1(back=False):
    """TV de tubo de 14 polegadas, chiando, com antena de palha de aço."""
    a = Art('tv-f1-1', 1, 1, 19, back=back)
    a.box(0.26, 0.74, 0.16, 0.32, 1.5, 8, 4, 3, 2, inset=0.03)  # tubo (costas)
    tv = a.box(0.16, 0.84, 0.30, 0.74, 0, 10, 4, 3, 2)
    if not back:
        static(a, tv, 0.20, 0.62, 0.74, 1.6, 8.6)
        a.dot((0.72, 0.74, 7.5), 5, tv)  # botões
        a.dot((0.72, 0.74, 5.5), 5, tv)
        a.line((0.68, 0.74, 2.5), (0.78, 0.74, 2.5), 2, tv)  # alto-falante
    for tip in ((0.24, 0.44, 18), (0.70, 0.30, 18)):  # antena
        a.line((0.50, 0.50, 10), tip, 4)
        a.spot(tip, 1.3, 1.0, 5)
    a.line((0.50, 0.24, 2), (0.50, 0.10, 0), 2)  # fio (costas)
    return a


def estrela2(back=False):
    """TV de tubo de 29 polegadas, de tela plana."""
    a = Art('tv-f1-2', 1, 1, 13, back=back)
    a.box(0.16, 0.82, 0.18, 0.34, 2, 11, 3, 3, 2, inset=0.04)  # tubo (costas)
    tv = a.box(0.06, 0.94, 0.34, 0.84, 0, 13, 5, 4, 3)
    if not back:
        # jogo de futebol: torcida, gramado listrado, linha do meio e a bola
        bands(a, tv, 0.12, 0.80, 0.84, 2, 11.6,
              [(0.22, 3), (0.26, 17), (0.26, 18), (0.26, 17)])
        for x in (0.18, 0.32, 0.50, 0.66):
            a.dot((x, 0.84, 10.6), 13 if x < 0.4 else 20, tv)
        a.line((0.46, 0.84, 2.2), (0.46, 0.84, 9.3), 6, tv)
        a.dot((0.60, 0.84, 5), 6, tv)
        a.dot((0.88, 0.84, 2.6), 13, tv)  # luz de ligada
    a.line((0.50, 0.20, 3), (0.50, 0.10, 0), 2)  # fio (costas)
    return a


def estrela3(back=False):
    """TV LCD de 32 polegadas no pé."""
    a = Art('tv-f1-3', 1, 1, 12, back=back)
    a.box(0.32, 0.68, 0.34, 0.62, 0, 0.7, *PRETO)  # pé
    a.box(0.46, 0.54, 0.40, 0.48, 0.7, 2.5, *PRETO)
    tv, (x0, x1, y, h0, h1) = slim(a, 0.04, 0.96, 0.40, 0.50, 2.5, 12)
    if not back:
        # telejornal: fundo azul, apresentador e a faixa da notícia
        a.rect_y(x0, x1, y, h0, h1, 19, tv)
        a.rect_y(0.42, 0.58, y, h0 + 1.6, h0 + 4.6, 3, tv)
        a.spot((0.50, y, h0 + 5.6), 1.4, 1.4, 24, tv)
        a.rect_y(x0, x1, y, h0, h0 + 1.6, 6, tv)
        a.rect_y(x0, x0 + 0.20, y, h0, h0 + 1.6, 13, tv)
    return a


def estrela4(back=False):
    """Smart TV LED de 50 polegadas nos pés, com barra de som."""
    a = Art('tv-f1-4', 2, 1, 18, back=back)
    for x in (0.30, 1.64):  # pés
        a.box(x, x + 0.06, 0.38, 0.56, 0, 3, *PRETO)
    tv, (x0, x1, y, h0, h1) = slim(a, 0.18, 1.82, 0.40, 0.48, 3, 18, screen=0.3)
    if not back:
        # jogo: céu, sol e morros
        bands(a, tv, x0, x1, y, h0, h1, [(0.45, 20), (0.25, 21), (0.15, 18), (0.15, 17)])
        a.spot((1.40, y, h1 - 3), 1.6, 1.6, 22, tv)
        a.spot((0.70, y, h0 + 4), 3.0, 1.4, 18, tv)
        a.rect_y(0.98, 1.06, y, h0 + 2.4, h0 + 4.2, 13, tv)  # personagem
        a.dot((1.02, y, h0 + 4.8), 24, tv)
    bar = a.box(0.55, 1.45, 0.56, 0.72, 0, 1, *PRETO)  # barra de som
    a.line((0.60, 0.72, 0.5), (1.40, 0.72, 0.5), 3, bar)
    return a


def estrela5(back=False):
    """Smart TV OLED de 65 polegadas num pedestal de metal, com barra de
    som."""
    a = Art('tv-f1-5', 2, 1, 19, back=back)
    a.box(0.70, 1.30, 0.28, 0.60, 0, 0.6, 3, 3, 2)  # base do pedestal
    a.box(0.95, 1.05, 0.32, 0.40, 0.6, 3.5, 3, 3, 2)
    tv, (x0, x1, y, h0, h1) = slim(a, 0.10, 1.90, 0.30, 0.35, 3, 19, screen=0.2)
    if not back:
        # filme: pôr do sol no mar
        bands(a, tv, x0, x1, y, h0, h1,
              [(0.30, 13), (0.22, 14), (0.18, 15), (0.30, 19)])
        a.spot((1.00, y, h0 + 5.0), 2.4, 1.8, 22, tv)
        a.rect_y(x0, x1, y, h0, h0 + 4.4, 19, tv)  # o mar cobre o sol
        a.rect_y(0.80, 1.20, y, h0 + 1.2, h0 + 1.6, 22, tv)  # reflexo no mar
        a.rect_y(0.88, 1.12, y, h0 + 2.4, h0 + 2.8, 22, tv)
    bar = a.box(0.60, 1.40, 0.62, 0.76, 0, 1, *PRETO)  # barra de som
    a.line((0.64, 0.76, 0.5), (1.36, 0.76, 0.5), 3, bar)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
