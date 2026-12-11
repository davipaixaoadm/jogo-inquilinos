"""
Ares-condicionados de 1 a 5 estrelas (itens ar-condicionado-f1-1 a
ar-condicionado-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/ar_condicionado.py

Ocupam 1 tile e ficam no chão (nada pendurado na parede, que flutuaria no
meio do quarto): o ar de janela vai num caixote ou num suporte, os outros
são de piso. A frente (grade, painel) é a face +y; as costas mostram a
serpentina, a grade de trás ou a mangueira.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

BRANCO = (6, 5, 4)


def louvers(a, owner, x0, x1, y, h0, h1, c, step=2.0):
    """Aletas horizontais (grade de saída de ar) na frente."""
    h = h0
    while h <= h1 + 1e-9:
        a.line((x0, y, h), (x1, y, h), c, owner)
        h += step


def fins(a, owner, x0, x1, y, h0, h1, c, step=0.12):
    """Serpentina ou grade de trás (plano y das costas): só aparece de costas."""
    if not a.back:
        return
    x = x0
    while x <= x1 + 1e-9:
        a.line((x, y, h0), (x, y, h1), c, owner)
        x += step


def cord(a, x, y, h):
    """Fio de tomada saindo de trás até o chão (só de costas)."""
    if not a.back:
        return
    a.line((x, y, h), (x, y - 0.06, 0.4), 2)


def window_unit(a, c, x0, x1, y0, y1, h0, h1, grille, knob):
    """Ar de janela: caixa com a grade à esquerda e os botões à direita."""
    body = a.box(x0, x1, y0, y1, h0, h1, *c)
    split = x0 + (x1 - x0) * 0.62
    louvers(a, body, x0 + 0.04, split - 0.02, y1, h0 + 1.5, h1 - 1.5, grille)
    a.line((split + 0.02, y1, h0 + 1), (split + 0.02, y1, h1 - 1), grille, body)
    for h in (h1 - 3, h0 + 3):  # botões de girar
        a.spot(((split + x1) / 2 + 0.02, y1, h), 1.2, 1.0, knob, body)
    fins(a, body, x0 + 0.06, x1 - 0.06, y0, h0 + 1, h1 - 1, c[2] - 1)
    return body


def estrela1(back=False):
    """Ar de janela velho e amarelado, apoiado num caixote, com fita crepe
    e um pote de sorvete pegando a água."""
    a = Art('ar-condicionado-f1-1', 1, 1, 18, back=back)
    wood = (10, 9, 8)
    crate = a.box(0.20, 0.80, 0.22, 0.74, 0, 7, *wood)  # caixote
    for h in (2.4, 4.8):  # vãos entre as ripas
        a.line((0.22, 0.74, h), (0.78, 0.74, h), 7, crate)
        a.line((0.80, 0.24, h), (0.80, 0.72, h), 7, crate)
    old = (5, 4, 3)
    body = window_unit(a, old, 0.14, 0.86, 0.18, 0.84, 7, 17, 3, 2)
    a.spot((0.44, 0.84, 9), 1.6, 0.9, 11, body)  # amarelado
    a.spot((0.40, 0.50, 17), 2.4, 1.2, 11, body)
    a.line((0.16, 0.84, 15.6), (0.30, 0.84, 12.8), 23, body)  # fita crepe
    a.line((0.17, 0.84, 15.9), (0.31, 0.84, 13.1), 23, body)
    for h in (5.6, 4.0):  # pingando
        a.dot((0.32, 0.90, h), 21)
    a.box(0.22, 0.44, 0.82, 0.98, 0, 2.4, 21, 6, 5)  # pote de sorvete com água
    cord(a, 0.70, 0.18, 9)
    return a


def estrela2(back=False):
    """Ar de janela branco de 7.500 BTUs num suporte de ferro, com grade e
    botões de girar."""
    a = Art('ar-condicionado-f1-2', 1, 1, 19, back=back)
    iron = (2, 2, 2)
    for x in (0.20, 0.74):  # pés do suporte
        for y in (0.24, 0.70):
            a.box(x, x + 0.06, y, y + 0.06, 0, 7, *iron)
    a.box(0.18, 0.82, 0.24, 0.76, 3, 3.6, *iron)  # travessa
    a.box(0.18, 0.82, 0.22, 0.78, 7, 8, *iron)  # quadro
    body = window_unit(a, BRANCO, 0.14, 0.86, 0.18, 0.84, 8, 18, 4, 3)
    a.dot((0.76, 0.84, 12.4), 20, body)  # etiqueta
    cord(a, 0.70, 0.18, 10)
    return a


def estrela3(back=False):
    """Ar-condicionado portátil branco com rodinhas, painel digital e
    mangueira de saída."""
    a = Art('ar-condicionado-f1-3', 1, 1, 27, back=back)
    for x in (0.26, 0.68):  # rodinhas
        for y in (0.30, 0.68):
            a.box(x, x + 0.06, y, y + 0.06, 0, 1, 2, 2, 2)
    body = a.box(0.22, 0.78, 0.26, 0.76, 1, 21, *BRANCO)
    louvers(a, body, 0.28, 0.72, 0.76, 17, 19.5, 4, step=1.25)  # saída de ar
    a.rect_y(0.40, 0.60, 0.76, 13.6, 15, 2, body)  # visor
    a.dot((0.45, 0.76, 14.6), 21, body)
    a.dot((0.50, 0.76, 14.6), 21, body)
    a.dot((0.56, 0.76, 14.6), 18, body)
    a.line((0.26, 0.76, 6), (0.74, 0.76, 6), 4, body)  # tanque de água
    hose = (5, 4, 3)  # mangueira sanfonada que sobe para a janela
    a.box(0.40, 0.60, 0.10, 0.26, 12, 16, *hose)
    up = a.box(0.40, 0.60, 0.04, 0.16, 12, 26, *hose)
    for h in (14, 16, 18, 20, 22, 24):
        a.line((0.40, 0.16, h), (0.60, 0.16, h), 3, up)
        a.line((0.60, 0.04, h), (0.60, 0.16, h), 2, up)
    fins(a, body, 0.28, 0.72, 0.26, 3, 9, 4)  # filtro de trás
    cord(a, 0.70, 0.26, 4)
    return a


def tower(a, c, h, outlet, louver, base):
    """Torre de piso: pedestal, corpo alto e a saída de ar vertical."""
    a.box(0.32, 0.68, 0.34, 0.68, 0, 1.5, *base)  # rodapé recuado
    body = a.box(0.28, 0.72, 0.30, 0.72, 1.5, h, *c)
    a.rect_y(0.38, 0.62, 0.72, 9, h - 7, outlet, body)
    louvers(a, body, 0.38, 0.62, 0.72, 10, h - 8, louver)  # aletas
    a.rect_y(0.42, 0.58, 0.72, h - 4.6, h - 3.4, 2, body)  # visor
    for h0 in (3.5, 5.5):  # entrada de ar embaixo
        a.line((0.34, 0.72, h0), (0.66, 0.72, h0), louver, body)
    fins(a, body, 0.34, 0.66, 0.30, 4, h - 6, louver if louver != c[1] else c[2])
    cord(a, 0.62, 0.30, 4)
    return body


def estrela4(back=False):
    """Ar-condicionado de torre branco e inverter, com aletas verticais e
    painel digital."""
    a = Art('ar-condicionado-f1-4', 1, 1, 31, back=back)
    body = tower(a, BRANCO, 30, 3, 5, (2, 2, 2))
    a.dot((0.46, 0.72, 26.3), 21, body)
    a.dot((0.52, 0.72, 26.3), 21, body)
    return a


def estrela5(back=False):
    """Ar-condicionado de torre preto, com luz de LED azul,
    purificador de ar e Wi-Fi."""
    a = Art('ar-condicionado-f1-5', 1, 1, 33, back=back)
    body = tower(a, (3, 2, 2), 32, 1, 3, (2, 2, 2))
    for x in (0.34, 0.66):  # LED azul dos lados da saída
        a.line((x, 0.72, 8), (x, 0.72, 25), 21, body)
    a.dot((0.46, 0.72, 28.3), 21, body)
    a.dot((0.52, 0.72, 28.3), 21, body)
    a.dot((0.56, 0.72, 28.3), 18, body)  # purificador ligado
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
