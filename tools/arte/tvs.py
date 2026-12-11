"""
TVs de 1 a 5 estrelas (itens tv-f1-1 a tv-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/tvs.py

A TV vem com o móvel embaixo (tábua, rack ou painel): 2 tiles de largura (x)
e 1 de fundo (y). A tela fica virada para a frente (face +y); de costas
aparecem o fundo da TV, os cabos e o fundo do móvel.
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
    """TV de tubo de 14 polegadas, chiando, com antena de palha de aço, em
    cima de uma tábua apoiada em tijolos."""
    a = Art('tv-f1-1', 2, 1, 26, back=back)
    for x0 in (0.28, 1.42):  # duas pilhas de 2 tijolos
        for h in (0, 3):
            a.box(x0, x0 + 0.30, 0.32, 0.72, h, h + 3, 14, 13, 12)
    plank = a.box(0.12, 1.88, 0.22, 0.80, 6, 7, 10, 9, 8)
    a.line((0.20, 0.80, 6.5), (1.80, 0.80, 6.5), 9, plank)
    a.box(0.72, 1.20, 0.16, 0.32, 8.5, 15, 4, 3, 2, inset=0.03)  # tubo (costas)
    tv = a.box(0.62, 1.30, 0.30, 0.74, 7, 17, 4, 3, 2)
    if not back:
        static(a, tv, 0.66, 1.08, 0.74, 8.6, 15.6)
        a.dot((1.18, 0.74, 14.5), 5, tv)  # botões
        a.dot((1.18, 0.74, 12.5), 5, tv)
        a.line((1.14, 0.74, 9.5), (1.24, 0.74, 9.5), 2, tv)  # alto-falante
    a.line((0.30, 0.30, 7), (0.30, 0.30, 7), 2)
    for tip in ((0.70, 0.44, 25), (1.16, 0.30, 25)):  # antena
        a.line((0.96, 0.50, 17), tip, 4)
        a.spot(tip, 1.3, 1.0, 5)
    a.line((0.96, 0.24, 9), (0.96, 0.10, 6), 2)  # fio (costas)
    return a


def estrela2(back=False):
    """TV de tubo de 29 polegadas, de tela plana, num rack de MDP com
    aparelho de DVD."""
    a = Art('tv-f1-2', 2, 1, 21, back=back)
    rack = a.box(0.10, 1.90, 0.20, 0.86, 0, 7, 10, 9, 8)
    for x in (0.70, 1.30):  # 3 vãos
        a.line((x, 0.86, 0.5), (x, 0.86, 6.5), 8, rack)
    a.rect_y(0.74, 1.26, 0.86, 1, 6, 7, rack)  # vão aberto
    a.rect_y(0.78, 1.22, 0.86, 1.5, 2.8, 2, rack)  # DVD
    a.dot((1.10, 0.86, 2), 17, rack)
    for x in (0.64, 1.36):  # puxadores
        a.line((x, 0.86, 3.5), (x, 0.86, 4.5), 7, rack)
    a.box(0.52, 1.18, 0.18, 0.34, 9, 18, 3, 3, 2, inset=0.04)  # tubo (costas)
    tv = a.box(0.40, 1.30, 0.34, 0.84, 7, 20, 5, 4, 3)
    if not back:
        # jogo de futebol: torcida, gramado listrado, linha do meio e a bola
        bands(a, tv, 0.46, 1.14, 0.84, 9, 18.6,
              [(0.22, 3), (0.26, 17), (0.26, 18), (0.26, 17)])
        for x in (0.52, 0.66, 0.84, 1.00):
            a.dot((x, 0.84, 17.6), 13 if x < 0.7 else 20, tv)
        a.line((0.80, 0.84, 9.2), (0.80, 0.84, 16.3), 6, tv)
        a.dot((0.94, 0.84, 12), 6, tv)
        a.dot((1.22, 0.84, 9.6), 13, tv)  # luz de ligada
    a.box(1.46, 1.70, 0.56, 0.66, 7, 7.5, *PRETO)  # controle remoto
    a.line((0.85, 0.20, 10), (0.85, 0.18, 2), 2)  # fio (costas)
    return a


def estrela3(back=False):
    """TV LCD de 32 polegadas no pé, num rack baixo de madeira com 2
    portas."""
    a = Art('tv-f1-3', 2, 1, 21, back=back)
    for x in (0.16, 1.78):
        for y in (0.28, 0.76):
            a.box(x, x + 0.06, y, y + 0.06, 0, 1, 7, 7, 7)
    rack = a.box(0.10, 1.90, 0.24, 0.86, 1, 6.5, 9, 8, 7)
    a.line((1.00, 0.86, 1.5), (1.00, 0.86, 6), 7, rack)  # 2 portas
    for x in (0.92, 1.08):
        a.line((x, 0.86, 3.6), (x, 0.86, 4.4), 11, rack)
    a.box(0.82, 1.18, 0.36, 0.62, 6.5, 7.2, *PRETO)  # pé
    a.box(0.96, 1.04, 0.40, 0.48, 7.2, 9, *PRETO)
    tv, (x0, x1, y, h0, h1) = slim(a, 0.36, 1.64, 0.40, 0.50, 9, 20)
    if not back:
        # telejornal: fundo azul, apresentador e a faixa da notícia
        a.rect_y(x0, x1, y, h0, h1, 19, tv)
        a.rect_y(0.92, 1.08, y, h0 + 1.8, h0 + 5.4, 3, tv)
        a.spot((1.00, y, h0 + 6.6), 1.4, 1.4, 24, tv)
        a.rect_y(x0, x1, y, h0, h0 + 1.8, 6, tv)
        a.rect_y(x0, x0 + 0.24, y, h0, h0 + 1.8, 13, tv)
    return a


def estrela4(back=False):
    """Smart TV LED de 50 polegadas nos pés, com barra de som e videogame,
    num rack branco com nichos."""
    a = Art('tv-f1-4', 2, 1, 25, back=back)
    rack = a.box(0.04, 1.96, 0.22, 0.86, 0, 6, 6, 5, 4)
    a.rect_y(0.12, 0.70, 0.86, 1, 5, 2, rack)  # nichos
    a.rect_y(1.30, 1.88, 0.86, 1, 5, 2, rack)
    a.rect_y(1.40, 1.72, 0.86, 1.5, 2.8, 6, rack)  # videogame
    a.dot((1.46, 0.86, 2.2), 21, rack)
    a.rect_y(0.22, 0.40, 0.86, 3.5, 4.5, 3, rack)  # filmes
    a.line((0.72, 0.86, 3), (1.28, 0.86, 3), 4, rack)  # gavetas
    a.line((0.94, 0.86, 4.5), (1.06, 0.86, 4.5), 3, rack)
    for x in (0.30, 1.64):  # pés da TV
        a.box(x, x + 0.06, 0.38, 0.56, 6, 9, *PRETO)
    tv, (x0, x1, y, h0, h1) = slim(a, 0.18, 1.82, 0.40, 0.48, 9, 24, screen=0.3)
    if not back:
        # jogo: céu, sol e morros
        bands(a, tv, x0, x1, y, h0, h1, [(0.45, 20), (0.25, 21), (0.15, 18), (0.15, 17)])
        a.spot((1.40, y, h1 - 3), 1.6, 1.6, 22, tv)
        a.spot((0.70, y, h0 + 4), 3.0, 1.4, 18, tv)
        a.rect_y(0.98, 1.06, y, h0 + 2.4, h0 + 4.2, 13, tv)  # personagem
        a.dot((1.02, y, h0 + 4.8), 24, tv)
    bar = a.box(0.55, 1.45, 0.56, 0.72, 6, 7, *PRETO)  # barra de som
    a.line((0.60, 0.72, 6.5), (1.40, 0.72, 6.5), 3, bar)
    a.box(1.56, 1.76, 0.62, 0.76, 6, 6.6, 6, 5, 4)  # controle do videogame
    return a


def estrela5(back=False):
    """Smart TV OLED de 65 polegadas num painel de madeira ripada, com rack
    suspenso, barra de som, fita de LED e um vaso de planta."""
    a = Art('tv-f1-5', 2, 1, 30, back=back)
    wall = a.box(0.02, 1.98, 0.02, 0.12, 0, 30, 10, 9, 8)  # painel ripado
    if not back:
        x = 0.12
        while x < 1.96:
            a.line((x, 0.12, 0.5), (x, 0.12, 29.5), 8, wall)
            x += 0.12
    rack = a.box(0.12, 1.88, 0.12, 0.64, 4, 8.5, 8, 7, 7)  # rack suspenso
    for x in (0.70, 1.30):
        a.line((x, 0.64, 4.5), (x, 0.64, 8), 7, rack)
    a.line((0.16, 0.64, 4.6), (1.84, 0.64, 4.6), 23, rack)  # fita de LED
    tv, (x0, x1, y, h0, h1) = slim(a, 0.16, 1.84, 0.12, 0.17, 12, 27, screen=0.2)
    if not back:
        # filme: pôr do sol no mar
        bands(a, tv, x0, x1, y, h0, h1,
              [(0.30, 13), (0.22, 14), (0.18, 15), (0.30, 19)])
        a.spot((1.00, y, h0 + 5.0), 2.4, 1.8, 22, tv)
        a.rect_y(x0, x1, y, h0, h0 + 4.4, 19, tv)  # o mar cobre o sol
        a.rect_y(0.80, 1.20, y, h0 + 1.2, h0 + 1.6, 22, tv)  # reflexo no mar
        a.rect_y(0.88, 1.12, y, h0 + 2.4, h0 + 2.8, 22, tv)
    bar = a.box(0.60, 1.40, 0.18, 0.34, 8.5, 9.5, *PRETO)  # barra de som
    a.line((0.64, 0.34, 9), (1.36, 0.34, 9), 3, bar)
    a.box(1.60, 1.76, 0.30, 0.46, 8.5, 11, 3, 2, 2, inset=0.02)  # vaso de planta
    a.spot((1.68, 0.38, 13), 2.0, 1.8, 17)
    a.spot((1.66, 0.38, 14), 1.0, 1.0, 18)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
