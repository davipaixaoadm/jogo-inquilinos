"""
Mesas de cabeceira de 1 a 5 estrelas (itens mesa-cabeceira-f1-1 a
mesa-cabeceira-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/cabeceiras.py

Ocupam 1 tile e são menores que a cômoda. A gaveta fica na frente (face +y);
as costas mostram o fundo do móvel. Da ★★ à ★★★★★, cada uma combina com a
cômoda do mesmo nível.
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
    """Caixote de feira virado de lado, com um livro dentro, copo de
    requeijão com água e o celular carregando em cima."""
    a = Art('mesa-cabeceira-f1-1', 1, 1, 13, back=back)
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
    a.box(0.58, 0.68, 0.34, 0.44, 9, 11.4, 21, 21, 20)  # copo de requeijão
    a.dot((0.63, 0.39, 11.4), 6)
    phone = a.box(0.28, 0.44, 0.46, 0.70, 9, 9.4, 2, 2, 1)  # celular
    a.dot((0.36, 0.58, 9.4), 20, phone)
    a.line((0.36, 0.46, 9.2), (0.36, BACK, 9.1), 6)  # fio do carregador
    a.line((0.36, BACK, 9.1), (0.36, BACK - 0.04, 2), 6)
    return a


def estrela2(back=False):
    """Mesa de cabeceira de MDP branca com gaveta e nicho, e um
    despertador em cima."""
    a = Art('mesa-cabeceira-f1-2', 1, 1, 13, back=back)
    a.box(X0 + 0.04, X1 - 0.04, BACK + 0.04, FRONT - 0.04, 0, 0.8, 3, 3, 3)  # rodapé
    body = a.box(X0, X1, BACK, FRONT, 0.8, 10.5, 6, 5, 4)
    a.rect_y(X0 + 0.05, X1 - 0.05, FRONT, 1.4, 6.8, 3, body)  # nicho
    a.rect_y(0.30, 0.35, FRONT, 1.4, 5.2, 13, body)  # livros no nicho
    a.rect_y(0.36, 0.41, FRONT, 1.4, 4.6, 19, body)
    across(a, body, 7.4, 4)
    a.line((0.46, FRONT, 9), (0.54, FRONT, 9), 2, body)  # puxador
    clock = a.box(0.28, 0.46, 0.40, 0.52, 10.5, 12.6, 13, 12, 12)  # despertador
    a.dot((0.37, 0.52, 11.6), 6, clock)
    back_panel(a, body, 1.2, 10, 10)
    return a


def estrela3(back=False):
    """Mesa de cabeceira de pinus com 2 gavetas, pés torneados, toalhinha de
    crochê e abajur de cúpula de tecido."""
    a = Art('mesa-cabeceira-f1-3', 1, 1, 20, back=back)
    legs(a, 2, (10, 10, 9), s=0.08)
    body = a.box(X0, X1, BACK, FRONT, 2, 10, 11, 10, 9)
    top = a.box(X0 - 0.02, X1 + 0.02, BACK - 0.02, FRONT + 0.02, 10, 11, 11, 10, 9)
    across(a, body, 6, 9)
    for h in (4, 8):
        a.dot((0.50, FRONT, h), 5, body)
    a.rect_top(0.26, 0.60, 0.42, 0.70, 11, 6, top)  # toalhinha
    a.box(0.56, 0.70, 0.32, 0.46, 11, 12.4, 10, 9, 8)  # abajur
    a.box(0.62, 0.64, 0.38, 0.40, 12.4, 15, 9, 8, 8)
    a.box(0.50, 0.76, 0.26, 0.52, 15, 19.4, 23, 23, 22, inset=0.04)
    back_panel(a, body, 2.5, 9.5, 8)
    return a


def estrela4(back=False):
    """Mesa de cabeceira laqueada cinza com pés palito, gaveta com puxador
    cava, nicho, luminária de LED e carregador sem fio."""
    a = Art('mesa-cabeceira-f1-4', 1, 1, 16, back=back)
    legs(a, 3, (10, 9, 8), s=0.05, inset=0, d=0.05)
    body = a.box(X0, X1, BACK, FRONT, 3, 10.5, 5, 4, 3)
    a.rect_y(X0 + 0.05, X1 - 0.05, FRONT, 3.6, 6.6, 3, body)  # nicho
    across(a, body, 10, 2)  # cava da gaveta
    a.box(0.58, 0.72, 0.32, 0.46, 10.5, 11.1, 3, 3, 2)  # luminária de LED
    a.box(0.59, 0.71, 0.33, 0.45, 11.1, 15.1, 23, 23, 22)
    a.rect_top(0.26, 0.48, 0.46, 0.68, 10.5, 6, body)  # carregador sem fio
    a.rect_top(0.30, 0.44, 0.50, 0.64, 10.5, 2, body)  # celular
    a.dot((0.37, 0.57, 10.5), 20, body)
    back_panel(a, body, 3.5, 9.5, 4)
    return a


def estrela5(back=False):
    """Mesa de cabeceira de madeira maciça escura entalhada, tampo de
    mármore, puxador dourado, abajur de cristal e um vaso de flores."""
    a = Art('mesa-cabeceira-f1-5', 1, 1, 21, back=back)
    legs(a, 2, (8, 8, 7), s=0.08)
    body = a.box(X0, X1, BACK, FRONT, 2, 9.6, 8, 8, 7)
    a.box(X0 - 0.03, X1 + 0.03, BACK - 0.03, FRONT + 0.03, 9.6, 10.8, 6, 6, 5)  # mármore
    across(a, body, 6.4, 7, X0 + 0.06, X1 - 0.06)
    for x in (X0 + 0.05, X1 - 0.05):  # entalhe: colunas dos lados
        a.line((x, FRONT, 2.4), (x, FRONT, 9.2), 9, body)
    for h in (4.4, 8.0):  # puxadores dourados
        a.line((0.46, FRONT, h), (0.54, FRONT, h), 22, body)
    a.box(0.28, 0.46, 0.30, 0.48, 10.8, 11.4, 22, 22, 11)  # abajur de cristal
    crystal = a.box(0.33, 0.41, 0.35, 0.43, 11.4, 15, 6, 21, 5)
    a.dot((0.37, 0.43, 13), 6, crystal)
    a.box(0.24, 0.50, 0.26, 0.52, 15, 19.6, 6, 6, 5, inset=0.04)
    a.box(0.60, 0.70, 0.50, 0.60, 10.8, 12.6, 21, 20, 19)  # vaso de vidro
    a.spot((0.65, 0.55, 14), 1.8, 1.4, 17)  # folhas
    for x, y, h in ((0.62, 0.53, 14.8), (0.68, 0.57, 14.2), (0.64, 0.58, 15.4)):
        a.dot((x, y, h), 13)  # flores
    back_panel(a, body, 2.5, 9.2, 7)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
