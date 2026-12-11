"""
Porta-retratos de 1 a 5 estrelas (itens porta-retrato-f1-1 a
porta-retrato-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/porta_retratos.py

Item pequeno de 1 tile: fica no chão ou em cima de um tampo. A foto fica
virada para a frente (face +y); de costas aparece o fundo da moldura com o
pezinho que segura ela em pé. A foto é pintada pixel a pixel na face da
moldura (`picture`), com uma função que diz a cor em cada ponto (u, v).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


def picture(a, owner, axis, k, lo, hi, h0, h1, paint):
    """Pinta a face da peça `owner` no plano `axis` = k ('y': face +y, de lo
    a hi em x; 'x': face +x, de lo a hi em y), de h0 a h1. `paint(u, v)` diz
    a cor de cada pixel: u de 0 (esquerda na tela) a 1, v de 0 (embaixo) a 1;
    0 deixa como está."""
    for py in range(a.R):
        for px in range(a.W):
            if a.owner[py][px] != owner:
                continue
            s = (px + 0.5 - a.d * 16) / 16  # x - y
            x, y = (k + s, k) if axis == 'y' else (k, k - s)
            h = a.h + (x + y) * 8 - (py + 0.5)
            t = x if axis == 'y' else y
            if lo <= t <= hi and h0 <= h <= h1:
                u = (t - lo) / (hi - lo)
                c = paint(u if axis == 'y' else 1 - u, (h - h0) / (h1 - h0))
                if c:
                    a.color[py][px] = c


def frame(a, x0, x1, y0, y1, h0, h1, colors, paint, back, leg=7, side=0.13, rim=2.2):
    """Moldura em pé de frente para +y, com o pezinho atrás (cor `leg`) e a
    foto `paint` (ver `picture`) dentro da borda."""
    if leg:
        mid = (x0 + x1) / 2
        a.poly_x([(y0, h0 + (h1 - h0) * 0.6), (y0 - 0.24, h0), (y0 - 0.16, h0),
                  (y0, h0 + (h1 - h0) * 0.6 - 2.5)], mid, leg)
    f = a.box(x0, x1, y0, y1, h0, h1, *colors)
    if not back:
        picture(a, f, 'y', y1, x0 + side, x1 - side, h0 + rim, h1 - rim, paint)
    return f


def box2(u, v, u0, u1, v0, v1):
    return u0 <= u <= u1 and v0 <= v <= v1


def estrela1(back=False):
    """Foto 10×15 numa moldura de plástico com o vidro rachado."""
    a = Art('porta-retrato-f1-1', 1, 1, 13, back=back)

    def photo(u, v):  # foto desbotada de alguém de blusa vermelha; a racha
        if abs((1 - u) - v * 0.9) < 0.12 and v > 0.45:
            return 6
        if box2(u, v, 0.35, 0.65, 0.62, 0.8):
            return 24
        if box2(u, v, 0.2, 0.8, 0, 0.55):
            return 15
        return 23
    frame(a, 0.22, 0.78, 0.46, 0.53, 0, 12, (21, 20, 19), photo, back, leg=19)
    return a


def estrela2(back=False):
    """Porta-retrato de madeira clara com foto da família na praia."""
    a = Art('porta-retrato-f1-2', 1, 1, 14, back=back)

    def photo(u, v):  # céu, mar e areia, com três pessoas
        for u0, shirt, top in ((0.05, 13, 0.62), (0.4, 22, 0.62), (0.75, 19, 0.45)):
            if box2(u, v, u0, u0 + 0.2, top - 0.15, top):
                return 24
            if box2(u, v, u0, u0 + 0.2, 0.1, top - 0.15):
                return shirt
        return 21 if v > 0.62 else 20 if v > 0.45 else 23
    frame(a, 0.18, 0.82, 0.46, 0.53, 0, 13, (11, 10, 9), photo, back, leg=9)
    return a


def estrela3(back=False):
    """Porta-retrato duplo de madeira escura, aberto como um livro."""
    a = Art('porta-retrato-f1-3', 1, 1, 13, back=back)
    s, L, t = 0.22, 0.56, 0.06  # canto da dobra (atrás), tamanho e espessura
    side, rim, h1 = 0.1, 2.0, 12
    along_x = a.box(s, s + L, s, s + t, 0, h1, 8, 7, 7)  # na tela, a da direita
    along_y = a.box(s, s + t, s, s + L, 0, h1, 8, 7, 7)  # a da esquerda
    if not back:
        def kid(u, v):  # criança de camiseta vermelha no parquinho
            if box2(u, v, 0.35, 0.65, 0.6, 0.78):
                return 24
            if box2(u, v, 0.3, 0.7, 0.25, 0.6):
                return 13
            return 21 if v > 0.4 else 17

        def dog(u, v):  # o cachorro caramelo no sofá
            if box2(u, v, 0.55, 0.85, 0.45, 0.7) or box2(u, v, 0.15, 0.8, 0.25, 0.5):
                return 10
            if box2(u, v, 0.62, 0.72, 0.58, 0.64):
                return 1
            return 15 if v > 0.4 else 13
        picture(a, along_x, 'y', s + t, s + t + side, s + L - side, rim, h1 - rim, kid)
        picture(a, along_y, 'x', s + t, s + t + side, s + L - side, rim, h1 - rim, dog)
    return a


def estrela4(back=False):
    """Porta-retrato digital de 7 polegadas, que troca as fotos sozinho."""
    a = Art('porta-retrato-f1-4', 1, 1, 13, back=back)
    a.box(0.38, 0.62, 0.32, 0.50, 0, 1.5, 3, 2, 2)  # pé

    def photo(u, v):  # pôr do sol no mar
        if (u - 0.62) ** 2 + ((v - 0.42) * 1.4) ** 2 < 0.05:
            return 23
        return 19 if v > 0.72 else 14 if v > 0.5 else 22 if v > 0.38 else 20
    frame(a, 0.14, 0.86, 0.46, 0.53, 1, 12.5, (2, 2, 1), photo, back, leg=0,
          side=0.1, rim=2.0)
    return a


def estrela5(back=False):
    """Porta-retrato de prata trabalhada com foto de casamento em preto e branco."""
    a = Art('porta-retrato-f1-5', 1, 1, 16, back=back)

    def photo(u, v):  # noiva de branco e noivo de terno, em tons de cinza
        if box2(u, v, 0.12, 0.38, 0.66, 0.82) or box2(u, v, 0.62, 0.88, 0.72, 0.88):
            return 5
        if box2(u, v, 0.02, 0.5, 0, 0.66):
            return 6
        if box2(u, v, 0.7, 0.8, 0.45, 0.72):
            return 6  # camisa
        if box2(u, v, 0.55, 0.95, 0, 0.72):
            return 2
        return 3
    f = frame(a, 0.16, 0.84, 0.46, 0.55, 0, 15, (6, 5, 4), photo, back, leg=12,
              side=0.17, rim=3.0)
    if back:
        picture(a, f, 'y', 1 - 0.46, 0.24, 0.76, 2.5, 12.5, lambda u, v: 12)  # veludo (de costas, o fundo vira a face +y)
    else:
        def ornaments(u, v):  # bolinhas na borda de prata
            edge = u < 0.17 or u > 0.83 or v < 0.17 or v > 0.83
            return 4 if edge and (round(u * 8) + round(v * 12)) % 3 == 0 else 0
        picture(a, f, 'y', 0.55, 0.16, 0.84, 0, 15, ornaments)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
