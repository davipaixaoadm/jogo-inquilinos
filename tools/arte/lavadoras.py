"""
Máquinas de lavar de 1 a 5 estrelas (itens maquina-lavar-f1-1 a
maquina-lavar-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/lavadoras.py

Ocupam 1 tile, encostadas no fundo (y baixo). A frente (painel, porta ou
tampa) é a face +y; as costas mostram as mangueiras e o fundo da máquina.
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


def hoses(a, x=0.40, y=0.16, h=6):
    """Mangueiras de entrada e de saída atrás da máquina (só de costas)."""
    if not a.back:
        return
    a.line((x, y, h), (x, y - 0.06, h - 4), 3)
    a.line((x + 0.20, y, h + 2), (x + 0.20, y - 0.06, h - 3), 4)


def porthole(a, owner, y, h, r=4.2, ring=5, glass=2, clothes=None):
    """Porta redonda de vidro na frente (plano y), com o aro e o reflexo."""
    a.spot((0.50, y, h), r, r, ring, owner)
    a.spot((0.50, y, h), r - 1.2, r - 1.2, glass, owner)
    if clothes is not None:
        a.spot((0.52, y, h - 1.2), r - 2.2, 1.2, clothes, owner)
    a.dot((0.42, y, h + 1.8), 21, owner)


def estrela1(back=False):
    """Tanquinho de plástico que só bate a roupa, com tampa azul rachada e a
    mangueira solta no chão."""
    a = Art('maquina-lavar-f1-1', 1, 1, 14, back=back)
    body = a.box(0.24, 0.76, 0.26, 0.78, 0, 11, *BRANCO, inset=-0.03)
    a.line((0.22, 0.80, 9.5), (0.78, 0.80, 9.5), 5, body)  # borda do cesto
    a.spot((0.40, 0.80, 4), 1.4, 1.0, 5, body)  # encardido
    lid = a.box(0.24, 0.76, 0.34, 0.80, 11, 11.6, 21, 21, 20)  # tampa azul
    a.line((0.34, 0.80, 11.6), (0.52, 0.52, 11.6), 2, lid)  # rachadura
    a.line((0.52, 0.52, 11.6), (0.60, 0.44, 11.6), 2, lid)
    panel = a.box(0.28, 0.72, 0.22, 0.34, 11, 13.2, *BRANCO)  # timer
    a.spot((0.50, 0.34, 12.1), 1.2, 1.0, 20, panel)
    a.line((0.78, 0.66, 2), (0.92, 0.80, 0.4), 3)  # mangueira solta
    a.line((0.92, 0.80, 0.4), (0.92, 0.96, 0.4), 3)
    hoses(a, 0.36, 0.23)
    return a


def estrela2(back=False):
    """Lavadora automática de 8 kg, branca, de abertura em cima, com painel
    de botões."""
    a = Art('maquina-lavar-f1-2', 1, 1, 18, back=back)
    a.box(0.16, 0.84, 0.24, 0.80, 0, 1, 3, 3, 3)  # base
    body = a.box(0.12, 0.88, 0.20, 0.84, 1, 14, *BRANCO)
    a.line((0.16, 0.84, 2.2), (0.84, 0.84, 2.2), 4, body)  # rodapé
    lid = a.box(0.16, 0.84, 0.36, 0.80, 14, 14.4, 6, 6, 5)  # tampa
    a.line((0.40, 0.80, 14.2), (0.60, 0.80, 14.2), 4, lid)  # pegador
    panel = a.box(0.12, 0.88, 0.20, 0.34, 14, 17.5, *BRANCO)
    a.spot((0.26, 0.34, 15.8), 1.4, 1.2, 4, panel)  # botão de girar
    for x in (0.48, 0.58, 0.68):
        a.dot((x, 0.34, 15.8), 3, panel)
    a.dot((0.80, 0.34, 15.8), 19, panel)
    hoses(a)
    return a


def estrela3(back=False):
    """Lavadora de 12 kg de abertura em cima, tampa de vidro, painel
    digital e cesto de inox."""
    a = Art('maquina-lavar-f1-3', 1, 1, 18, back=back)
    a.box(0.16, 0.84, 0.24, 0.80, 0, 1, 3, 3, 3)
    body = a.box(0.12, 0.88, 0.20, 0.84, 1, 14, *BRANCO)
    a.line((0.16, 0.84, 2.2), (0.84, 0.84, 2.2), 4, body)  # rodapé
    lid = a.box(0.16, 0.84, 0.36, 0.80, 14, 14.4, 19, 19, 19)  # tampa de vidro
    a.spot((0.50, 0.58, 14.4), 3.4, 1.8, 4, lid)  # cesto de inox
    a.spot((0.50, 0.58, 14.4), 2.0, 1.0, 5, lid)
    a.line((0.22, 0.42, 14.4), (0.34, 0.42, 14.4), 21, lid)  # reflexo
    panel = a.box(0.12, 0.88, 0.20, 0.34, 14, 17.5, *BRANCO)
    a.rect_y(0.40, 0.66, 0.34, 15, 16.6, 2, panel)  # visor
    a.dot((0.46, 0.34, 15.6), 18, panel)
    a.dot((0.54, 0.34, 15.6), 18, panel)
    a.spot((0.24, 0.34, 15.8), 1.4, 1.2, 4, panel)
    hoses(a)
    return a


def frontal(a, c, h0, h1, door, panel_c=2, clothes=None, foot=True):
    """Máquina de abertura frontal: corpo, painel em cima e a porta redonda."""
    if foot:
        a.box(0.16, 0.84, 0.22, 0.78, h0, h0 + 1, 2, 2, 2)
        h0 += 1
    body = a.box(0.12, 0.88, 0.18, 0.82, h0, h1, *c)
    a.rect_y(0.16, 0.84, 0.82, h1 - 2.4, h1 - 0.6, panel_c, body)  # painel
    a.rect_y(0.18, 0.34, 0.82, h1 - 2.2, h1 - 0.8, c[0], body)  # gaveta do sabão
    a.dot((0.66, 0.82, h1 - 1.5), 21, body)
    a.dot((0.74, 0.82, h1 - 1.5), 18, body)
    porthole(a, body, 0.82, (h0 + h1 - 2.4) / 2, ring=door, clothes=clothes)
    return body


def estrela4(back=False):
    """Lava e seca de 11 kg de abertura frontal, cinza grafite, com porta de
    vidro e painel digital."""
    a = Art('maquina-lavar-f1-4', 1, 1, 16, back=back)
    frontal(a, (4, 3, 2), 0, 15, door=5, clothes=20)
    hoses(a, 0.40, 0.18)
    return a


def estrela5(back=False):
    """Torre de lavadora e secadora de abertura frontal, em inox escovado,
    com portas de vidro escuro, painel touch e Wi-Fi."""
    a = Art('maquina-lavar-f1-5', 1, 1, 30, back=back)
    inox = (5, 5, 4)
    low = frontal(a, inox, 0, 14.5, door=3, clothes=13)
    high = frontal(a, inox, 14.5, 29, door=3, clothes=6, foot=False)
    a.dot((0.80, 0.82, 27.5), 20, high)  # Wi-Fi
    hoses(a, 0.40, 0.18)
    if back:
        a.spot((0.50, 0.18, 23), 2.0, 2.0, 3, high)  # saída de ar da secadora
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
