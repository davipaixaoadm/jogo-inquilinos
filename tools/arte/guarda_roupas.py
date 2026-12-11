"""
Guarda-roupas de 1 a 5 estrelas (itens guarda-roupa-f1-1 a guarda-roupa-f1-5
do catálogo, fabricante 1). Rode da raiz do repositório:
python3 tools/arte/guarda_roupas.py

Ocupam 2 tiles de largura (x) e 1 de fundo (y), encostados no fundo (y baixo).
A frente (portas) é a face +y; as costas mostram o fundo do móvel.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

# Corpo: de x 0.04 a 1.96, de y 0.10 (fundo) a 0.78 (frente).
FRONT = 0.78
BACK = 0.10


def seam(a, owner, x, h0, h1, c):
    """Emenda vertical entre portas, no plano da frente."""
    a.line((x, FRONT, h0), (x, FRONT, h1), c, owner)


def across(a, owner, h, c, x0=0.06, x1=1.94):
    """Emenda horizontal na frente (entre portas e gavetas)."""
    a.line((x0, FRONT, h), (x1, FRONT, h), c, owner)


def frame(a, owner, x0, x1, h0, h1, c):
    """Retângulo de linhas na frente (almofada da porta, moldura)."""
    across(a, owner, h0, c, x0, x1)
    across(a, owner, h1, c, x0, x1)
    seam(a, owner, x0, h0, h1, c)
    seam(a, owner, x1, h0, h1, c)


def back_panel(a, owner, h0, h1, c, planks=(), plank=None):
    """Fundo do móvel (plano y = BACK): só aparece de costas."""
    a.rect_y(0.12, 1.88, BACK, h0, h1, c, owner)
    for h in planks:
        a.line((0.12, BACK, h), (1.88, BACK, h), plank, owner)


def estrela1(back=False):
    """Guarda-roupa de TNT: armação de cano aparecendo em cima, tecido azul
    desbotado e vincado, zíper em U com a manga de uma camisa presa."""
    a = Art('guarda-roupa-f1-1', 2, 1, 30, back=back)
    for x in (0.08, 1.88):  # pés da armação
        for y in (0.14, 0.72):
            a.box(x, x + 0.04, y, y + 0.04, 0, 2, 4, 3, 2)
    body = a.box(0.06, 1.94, 0.12, 0.76, 2, 28, 21, 20, 19, inset=0.04)
    # armação de cano marcando o tecido em cima
    for y in (0.17, 0.71):
        a.line((0.12, y, 28), (1.88, y, 28), 5, body)
    for x in (0.12, 1.88):
        a.line((x, 0.17, 28), (x, 0.71, 28), 5, body)
    f = 0.76
    # vincos: o tecido cai dos cantos da armação
    for x0, x1 in ((0.12, 0.30), (1.88, 1.70)):
        a.line((x0, f, 26.5), (x1, f, 21), 19, body)
    for x in (0.22, 0.86, 1.14, 1.80):
        a.line((x, f, 3), (x + 0.04, f, 7), 19, body)
    a.line((0.34, f, 24), (1.66, f, 24), 4, body)  # zíper em U
    a.line((0.34, f, 24), (0.34, f, 5), 4, body)
    a.line((1.66, f, 24), (1.66, f, 5), 4, body)
    a.dot((1.66, f, 14), 6, body)  # puxador do zíper
    a.spot((1.68, f, 19), 1.2, 1.6, 13, body)  # manga presa no zíper
    a.spot((0.72, f, 16), 3.0, 2.0, 21, body)  # desbotado
    a.spot((1.28, f, 9), 2.4, 1.4, 21, body)
    a.spot((1.90, 0.40, 6), 1.4, 1.0, 3, body)  # sujeira
    a.line((0.10, 0.12, 15), (1.90, 0.12, 15), 19, body)  # costura (costas)
    return a


def estrela2(back=False):
    """Guarda-roupa de MDP branco de 2 portas, puxadores de plástico e uma
    porta que não fecha direito."""
    a = Art('guarda-roupa-f1-2', 2, 1, 33, back=back)
    for x in (0.10, 1.84):  # pezinhos
        for y in (0.14, 0.70):
            a.box(x, x + 0.06, y, y + 0.06, 0, 1.5, 2, 2, 2)
    body = a.box(0.04, 1.96, BACK, FRONT, 1.5, 32, 6, 5, 4)
    across(a, body, 3, 4)
    seam(a, body, 1.00, 3, 31, 2)  # vão da porta mal fechada
    seam(a, body, 1.03, 3, 31, 2)
    for x in (0.92, 1.12):  # puxadores
        a.line((x, FRONT, 16), (x, FRONT, 19), 3, body)
    back_panel(a, body, 3, 30.5, 10)  # fundo de eucatex
    return a


def estrela3(back=False):
    """Guarda-roupa de madeira com 3 portas, 2 gavetas e puxadores de metal."""
    a = Art('guarda-roupa-f1-3', 2, 1, 35, back=back)
    a.box(0.08, 1.92, 0.12, 0.76, 0, 2, 8, 7, 7)  # rodapé
    body = a.box(0.04, 1.96, BACK, FRONT, 2, 33.5, 10, 9, 8)
    a.box(0.02, 1.98, 0.08, 0.80, 33.5, 35, 10, 9, 8)  # moldura em cima
    across(a, body, 10.5, 8)
    for x in (0.68, 1.32):
        seam(a, body, x, 10.5, 33, 8)
    seam(a, body, 1.00, 2.5, 10.5, 8)
    for x in (0.62, 1.26, 1.38):  # puxadores das portas
        a.line((x, FRONT, 20), (x, FRONT, 22.5), 5, body)
    for x0 in (0.44, 1.44):  # puxadores das gavetas
        a.line((x0, FRONT, 6.5), (x0 + 0.12, FRONT, 6.5), 5, body)
    back_panel(a, body, 3, 32.5, 9, planks=(10, 17.5, 25), plank=8)
    return a


def estrela4(back=False):
    """Guarda-roupa de portas de correr: uma branca e uma de espelho, trilho e
    perfis de alumínio."""
    a = Art('guarda-roupa-f1-4', 2, 1, 36, back=back)
    a.box(0.06, 1.94, 0.12, 0.76, 0, 1.5, 2, 2, 2)  # rodapé
    body = a.box(0.04, 1.96, BACK, FRONT, 1.5, 34.5, 5, 4, 3)
    a.box(0.04, 1.96, BACK, 0.82, 34.5, 36, 5, 4, 3)  # tampo com o trilho
    plain = a.box(0.06, 1.02, FRONT, 0.80, 2, 34.5, 6, 6, 5)  # porta de trás do trilho
    mirror = a.box(0.98, 1.94, 0.80, 0.82, 2, 34.5, 5, 21, 4)  # porta da frente
    a.line((1.16, 0.82, 6), (1.40, 0.82, 16), 6, mirror)  # reflexos
    a.line((1.30, 0.82, 6), (1.62, 0.82, 19.5), 6, mirror)
    a.line((1.56, 0.82, 22), (1.78, 0.82, 31), 6, mirror)
    a.line((0.98, 0.82, 2.5), (0.98, 0.82, 34), 5, mirror)  # perfis
    a.line((1.94, 0.82, 2.5), (1.94, 0.82, 34), 4, mirror)
    a.line((0.92, 0.80, 2.5), (0.92, 0.80, 34), 4, plain)
    back_panel(a, body, 3, 33, 4)
    return a


def estrela5(back=False):
    """Guarda-roupa de madeira maciça escura: 4 portas com almofadas, gaveteiro
    embaixo, maleiro em cima e puxadores de couro."""
    a = Art('guarda-roupa-f1-5', 2, 1, 38, back=back)
    a.box(0.06, 1.94, 0.12, 0.76, 0, 2, 7, 7, 7)  # rodapé
    body = a.box(0.04, 1.96, BACK, FRONT, 2, 36.5, 9, 8, 7)
    a.box(0.02, 1.98, 0.08, 0.80, 36.5, 38, 8, 7, 7)  # moldura em cima
    across(a, body, 31, 7)  # maleiro
    seam(a, body, 1.00, 31, 36, 7)
    across(a, body, 11.5, 7)  # gaveteiro
    across(a, body, 7, 7)
    seam(a, body, 1.00, 2.5, 11.5, 7)
    xs = (0.04, 0.52, 1.00, 1.48, 1.96)
    for x in xs[1:-1]:
        seam(a, body, x, 11.5, 31, 7)
    for x0, x1 in zip(xs, xs[1:]):  # almofadas das portas
        frame(a, body, x0 + 0.10, x1 - 0.10, 14, 28.5, 7)
    for x in (0.46, 0.58, 1.42, 1.54):  # puxadores de couro
        a.line((x, FRONT, 19.5), (x, FRONT, 22.5), 11, body)
    for x0 in (0.44, 1.44):
        for h in (4.7, 9.2):
            a.line((x0, FRONT, h), (x0 + 0.12, FRONT, h), 11, body)
    back_panel(a, body, 3, 35.5, 8, planks=(10, 18, 26), plank=7)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
