"""
Mesas de cabeceira de 1 a 5 estrelas (itens mesa-cabeceira-f1-1 a
mesa-cabeceira-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/cabeceiras.py

Ocupam 1 tile e são menores que a cômoda. A gaveta fica na frente (face +y);
as costas mostram o fundo do móvel. Da ★★ à ★★★★★, cada uma combina com a
cômoda do mesmo nível.

Têm tampo (`a.surface`, a altura dele em px): o abajur e outros itens
pequenos vão em cima, como móveis à parte.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

# Corpo: de x 0.20 a 0.80, de y 0.24 (fundo) a 0.74 (frente).
X0, X1 = 0.20, 0.80
BACK, FRONT = 0.24, 0.74


def across(a, owner, h, c, x0=X0 + 0.02, x1=X1 - 0.02):
    """Emenda horizontal na frente."""
    a.line((x0, FRONT, h), (x1, FRONT, h), c, owner)


def legs(a, h, c, s=0.06, inset=0.02, d=0.0):
    """Quatro pés nos cantos."""
    for x in (X0 + d, X1 - s - d):
        for y in (BACK + d, FRONT - s - d):
            a.box(x, x + s, y, y + s, 0, h, *c, inset=inset)


def back_panel(a, owner, h0, h1, c):
    """Fundo do móvel (plano y = BACK): só aparece de costas.

    Só desenha de costas: de frente, a borda do fundo vazaria pelas quinas
    de cima e da direita (fica a menos de 1 px da superfície)."""
    if not a.back:
        return
    a.rect_y(X0 + 0.04, X1 - 0.04, BACK, h0, h1, c, owner)


def estrela1(back=False):
    """Caixote de feira virado de lado, com um livro dentro."""
    a = Art('mesa-cabeceira-f1-1', 1, 1, 9, back=back)
    a.surface = 9
    wood = (11, 10, 9)
    a.box(X0, X1, BACK, FRONT, 0, 0.8, *wood)  # fundo do caixote (no chão)
    a.box(X0, X1, BACK, FRONT, 8.2, 9, *wood)  # lado de cima
    sides = [a.box(x0, x1, BACK, FRONT, 0.8, 8.2, *wood)
             for x0, x1 in ((X0, X0 + 0.05), (X1 - 0.05, X1))]
    bottom = a.box(X0 + 0.05, X1 - 0.05, BACK, BACK + 0.05, 0.8, 8.2, *wood)
    for h in (3.2, 5.8):  # vãos entre as ripas
        a.line((X1, BACK + 0.02, h), (X1, FRONT - 0.02, h), 8, sides[1])
        a.line((X0 + 0.07, BACK + 0.05, h), (X1 - 0.07, BACK + 0.05, h), 9, bottom)
        a.line((X0 + 0.02, BACK, h), (X1 - 0.02, BACK, h), 8, bottom)  # (costas)
    a.box(0.30, 0.62, 0.36, 0.66, 0.8, 2.0, 19, 6, 19)  # livro deitado
    return a


def estrela2(back=False):
    """Mesa de cabeceira de MDP branca com gaveta e nicho com livros."""
    a = Art('mesa-cabeceira-f1-2', 1, 1, 11, back=back)
    a.surface = 10
    a.box(X0 + 0.04, X1 - 0.04, BACK + 0.04, FRONT - 0.04, 0, 0.8, 3, 3, 3)  # rodapé
    body = a.box(X0, X1, BACK, FRONT, 0.8, 10.5, 6, 5, 4)
    a.rect_y(X0 + 0.05, X1 - 0.05, FRONT, 1.4, 6.8, 3, body)  # nicho
    a.rect_y(0.30, 0.35, FRONT, 1.4, 5.2, 13, body)  # livros no nicho
    a.rect_y(0.36, 0.41, FRONT, 1.4, 4.6, 19, body)
    across(a, body, 7.4, 4)
    a.line((0.46, FRONT, 9), (0.54, FRONT, 9), 2, body)  # puxador
    back_panel(a, body, 1.2, 10, 10)
    return a


def estrela3(back=False):
    """Mesa de cabeceira de pinus com 2 gavetas, pés torneados e toalhinha
    de crochê."""
    a = Art('mesa-cabeceira-f1-3', 1, 1, 11, back=back)
    a.surface = 11
    legs(a, 2, (10, 10, 9), s=0.08)
    body = a.box(X0, X1, BACK, FRONT, 2, 10, 11, 10, 9)
    top = a.box(X0 - 0.02, X1 + 0.02, BACK - 0.02, FRONT + 0.02, 10, 11, 11, 10, 9)
    across(a, body, 6, 9)
    for h in (4, 8):
        a.dot((0.50, FRONT, h), 5, body)
    a.rect_top(0.26, 0.60, 0.42, 0.70, 11, 6, top)  # toalhinha
    back_panel(a, body, 2.5, 9.5, 8)
    return a


def estrela4(back=False):
    """Mesa de cabeceira laqueada cinza com pés palito, gaveta com puxador
    cava e nicho."""
    a = Art('mesa-cabeceira-f1-4', 1, 1, 11, back=back)
    a.surface = 10
    legs(a, 3, (10, 9, 8), s=0.05, inset=0, d=0.05)
    body = a.box(X0, X1, BACK, FRONT, 3, 10.5, 5, 4, 3)
    a.rect_y(X0 + 0.05, X1 - 0.05, FRONT, 3.6, 6.6, 3, body)  # nicho
    across(a, body, 10, 2)  # cava da gaveta
    back_panel(a, body, 3.5, 9.5, 4)
    return a


def estrela5(back=False):
    """Mesa de cabeceira de madeira maciça escura entalhada, tampo de
    mármore e puxadores dourados."""
    a = Art('mesa-cabeceira-f1-5', 1, 1, 11, back=back)
    a.surface = 11
    legs(a, 2, (8, 8, 7), s=0.08)
    body = a.box(X0, X1, BACK, FRONT, 2, 9.6, 8, 8, 7)
    a.box(X0 - 0.03, X1 + 0.03, BACK - 0.03, FRONT + 0.03, 9.6, 10.8, 6, 6, 5)  # mármore
    across(a, body, 6.4, 7, X0 + 0.06, X1 - 0.06)
    for x in (X0 + 0.05, X1 - 0.05):  # entalhe: colunas dos lados
        a.line((x, FRONT, 2.4), (x, FRONT, 9.2), 9, body)
    for h in (4.4, 8.0):  # puxadores dourados
        a.line((0.46, FRONT, h), (0.54, FRONT, h), 22, body)
    back_panel(a, body, 2.5, 9.2, 7)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
