"""
Estantes de 1 a 5 estrelas (itens estante-f1-1 a estante-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/estantes.py

Ocupam 2 tiles de largura (x) e 1 de fundo (y), são altas e rasas e ficam
encostadas no fundo (y baixo). As prateleiras ficam abertas para a frente
(face +y); as costas mostram o fundo da estante (ou a armação, nas que não
têm fundo).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

X0, X1 = 0.06, 1.94
MID = 1.0  # divisória do meio
BACK, FRONT = 0.12, 0.52
SHELVES = (7, 13.5, 20)  # altura de cima de cada prateleira do meio


def case(a, c, h1=27.5, side=0.05, base=1.0, back=True, mid=True):
    """Caixa da estante: laterais, divisória, base, tampo e fundo."""
    a.box(X0, X0 + side, BACK, FRONT, 0, h1, *c)
    a.box(X1 - side, X1, BACK, FRONT, 0, h1, *c)
    if mid:
        a.box(MID - side / 2, MID + side / 2, BACK + 0.03, FRONT, base, h1, *c)
    a.box(X0 + side, X1 - side, BACK, FRONT, 0, base, *c)
    a.box(X0, X1, BACK, FRONT, h1, h1 + 0.8, *c)
    if back:
        a.box(X0 + side, X1 - side, BACK, BACK + 0.03, base, h1, c[1], c[1], c[2])


def shelf(a, c, h, x0=X0 + 0.05, x1=X1 - 0.05, t=0.7):
    """Prateleira: tábua cuja face de cima fica na altura h."""
    return a.box(x0, x1, BACK + 0.03, FRONT, h - t, h, *c)


def books(a, x0, x1, h0, h1, colors, y0=BACK + 0.06, y1=FRONT - 0.04):
    """Fileira de livros em pé: um bloco com a lombada de cada um."""
    n = len(colors)
    w = (x1 - x0) / n
    b = a.box(x0, x1, y0, y1, h0, h1, colors[0], colors[0], colors[-1])
    for i, c in enumerate(colors):
        a.rect_y(x0 + i * w, x0 + (i + 1) * w, y1, h0, h1, c, b)
        a.rect_top(x0 + i * w, x0 + (i + 1) * w, y0, y1, h1, c, b)
    return b


def lying(a, x0, x1, h, colors):
    """Pilha de livros deitados, cada um um pouco menor."""
    for k, c in enumerate(colors):
        a.box(x0 + k * 0.02, x1 - k * 0.03, 0.20, 0.46, h + k * 0.9, h + (k + 1) * 0.9, c, c, c)


def plant(a, x, y, h, pot=(3, 3, 2), leaves=17, light=18, size=1.8):
    """Vasinho com planta."""
    a.box(x - 0.07, x + 0.07, y - 0.07, y + 0.07, h, h + 2.2, *pot, inset=0.01)
    a.spot((x, y, h + 3.6), size + 0.6, size, leaves)
    a.spot((x - 0.03, y, h + 4.2), size - 0.6, size - 0.6, light)


def estrela1(back=False):
    """Estante de aço cinza de 5 prateleiras, enferrujada, com caixas de
    papelão, livros empilhados, caixa de ferramentas e latas de tinta."""
    a = Art('estante-f1-1', 2, 1, 28, back=back)
    steel = (5, 4, 3)
    for x in (X0, MID - 0.025, X1 - 0.05):  # colunas de cantoneira
        for y in (BACK, FRONT - 0.05):
            post = a.box(x, x + 0.05, y, y + 0.05, 0, 27, 4, 3, 2)
            for h in (3, 10, 17, 24):
                a.dot((x + 0.025, y + 0.05, h), 2, post)  # furos
    for h in (1.2, 7.5, 14, 20.5, 27):
        s = a.box(X0, X1, BACK, FRONT, h - 0.6, h, *steel)
    a.spot((0.40, FRONT, 26.6), 1.4, 0.5, 9, s)  # ferrugem
    a.spot((1.50, FRONT, 13.6), 1.2, 0.5, 9)
    for x0, x1, hh in ((0.14, 0.62, 5.2), (1.08, 1.48, 4.4)):  # caixas de papelão
        b = a.box(x0, x1, 0.18, 0.48, 1.2, 1.2 + hh, 11, 10, 9)
        a.line(((x0 + x1) / 2, 0.18, 1.2 + hh), ((x0 + x1) / 2, 0.48, 1.2 + hh), 23, b)
    a.box(1.58, 1.82, 0.24, 0.44, 1.2, 4.4, 5, 4, 3, inset=0.01)  # lata de tinta
    a.rect_y(1.58, 1.82, 0.44, 2.2, 3.4, 19, None)
    lying(a, 0.16, 0.66, 7.5, (13, 19, 16, 23))  # livros deitados
    tool = a.box(1.10, 1.62, 0.22, 0.44, 7.5, 10, 13, 13, 12)  # caixa de ferramentas
    a.line((1.10, 0.44, 9.2), (1.62, 0.44, 9.2), 12, tool)
    a.box(1.30, 1.42, 0.31, 0.35, 10, 10.8, 2, 2, 2)
    a.box(0.16, 0.46, 0.20, 0.46, 14, 16.4, 11, 10, 9)  # caixinha
    a.box(0.58, 0.82, 0.24, 0.44, 14, 17.2, 5, 4, 3, inset=0.01)  # lata de tinta
    a.rect_y(0.58, 0.82, 0.44, 15, 16.2, 13, None)
    radio = a.box(1.14, 1.70, 0.22, 0.44, 14, 17, 3, 3, 2)  # rádio velho
    a.spot((1.30, 0.44, 15.5), 1.2, 1.2, 4, radio)
    a.line((1.44, 0.44, 15.5), (1.62, 0.44, 15.5), 22, radio)
    a.line((1.66, 0.30, 17), (1.80, 0.28, 20), 4)  # antena
    a.box(0.20, 0.80, 0.18, 0.48, 20.5, 25.2, 11, 10, 9)  # caixa de cima
    a.box(1.20, 1.32, 0.26, 0.38, 20.5, 22, 2, 2, 2)  # fita isolante
    a.box(1.44, 1.80, 0.22, 0.44, 20.5, 22.6, 11, 10, 9)
    return a


def estrela2(back=False):
    """Estante de MDP amadeirada com 2 vãos e 4 prateleiras, livros,
    porta-retrato, troféu e um vasinho."""
    a = Art('estante-f1-2', 2, 1, 29, back=back)
    wood = (10, 9, 8)
    case(a, wood)
    for h in SHELVES:
        shelf(a, wood, h)
    books(a, 0.14, 0.74, 1, 5.6, [13, 19, 23, 16, 12, 20])
    a.box(1.10, 1.46, 0.20, 0.44, 1, 3.4, 6, 5, 4)  # caixa de fotos
    books(a, 1.54, 1.86, 1, 5.2, [19, 14, 6])
    frame = a.box(0.18, 0.36, 0.30, 0.34, 7, 10.8, 7, 7, 7)  # porta-retrato
    if not back:
        a.rect_y(0.21, 0.33, 0.34, 7.6, 10.2, 21, frame)
        a.dot((0.27, 0.34, 9), 24, frame)
    books(a, 0.46, 0.90, 7, 11.4, [19, 20, 6, 14])
    books(a, 1.08, 1.86, 7, 11.6, [12, 22, 16, 13, 19, 23, 16])
    plant(a, 0.30, 0.32, 13.5)
    books(a, 0.56, 0.90, 13.5, 17.2, [12, 22, 16])
    a.box(1.30, 1.54, 0.24, 0.42, 13.5, 15.1, 22, 22, 11)  # troféu
    a.box(1.38, 1.46, 0.30, 0.36, 15.1, 18, 22, 22, 11)
    books(a, 0.14, 0.50, 20, 24.6, [23, 13, 20])
    lying(a, 1.12, 1.56, 20, (19, 6, 13))
    plant(a, 1.70, 0.32, 20, pot=(6, 5, 4), size=1.6)
    return a


def estrela3(back=False):
    """Estante de nichos branca (4 colunas e 4 andares), com cestos de tecido
    coloridos, livros, caixa de som e plantas."""
    a = Art('estante-f1-3', 2, 1, 32, back=back)
    white = (6, 5, 4)
    case(a, white, mid=False)
    cols = (0.53, 1.00, 1.47)
    for h in (7.4, 14.2, 21):
        shelf(a, white, h)
    for x in cols:
        a.box(x - 0.025, x + 0.025, BACK + 0.03, FRONT, 1, 27.5, *white)
    cells = [(0.11, 0.505), (0.555, 0.975), (1.025, 1.445), (1.495, 1.89)]
    floors = (1, 7.4, 14.2, 21)
    baskets = {(0, 0): 20, (3, 0): 15, (1, 1): 18, (2, 2): 23, (0, 3): 15, (3, 2): 20}
    for (i, j), c in baskets.items():  # cestos de tecido
        x0, x1 = cells[i]
        b = a.box(x0 + 0.03, x1 - 0.03, BACK + 0.06, FRONT - 0.02, floors[j],
                  floors[j] + 4.8, c, c, c)
        a.line(((x0 + x1) / 2 - 0.06, FRONT - 0.02, floors[j] + 3.8),
               ((x0 + x1) / 2 + 0.06, FRONT - 0.02, floors[j] + 3.8), 2, b)  # alça
    books(a, 0.60, 0.94, 1, 5.6, [13, 19, 12, 22])
    books(a, 1.06, 1.42, 1, 5.2, [16, 23, 20])
    books(a, 0.14, 0.48, 7.4, 11.8, [16, 22, 19])
    a.box(1.08, 1.40, 0.24, 0.42, 7.4, 9.2, 3, 3, 2)  # caixa de som
    a.spot((1.24, 0.42, 8.3), 0.8, 0.8, 4)
    books(a, 1.52, 1.86, 7.4, 11.4, [14, 6, 13])
    plant(a, 0.32, 0.32, 14.2, pot=(6, 5, 4))
    books(a, 0.58, 0.94, 14.2, 18.4, [20, 12, 23])
    plant(a, 0.78, 0.32, 21, pot=(14, 13, 12))
    books(a, 1.06, 1.42, 21, 24.6, [19, 16, 13])
    a.box(1.54, 1.84, 0.24, 0.42, 21, 22.4, 22, 22, 11)  # caixinha dourada
    plant(a, 1.60, 0.32, 28.3, pot=(6, 5, 4), size=2.0)  # planta em cima
    return a


def estrela4(back=False):
    """Estante industrial de ferro preto com prateleiras de madeira, discos
    de vinil, toca-discos, globo, câmera antiga e uma planta pendente."""
    a = Art('estante-f1-4', 2, 1, 30, back=back)
    iron = (2, 2, 1)
    wood = (10, 9, 8)
    for x in (X0, X1 - 0.05):
        for y in (BACK, FRONT - 0.05):
            a.box(x, x + 0.05, y, y + 0.05, 0, 28, *iron)
    for h0, h1 in ((2, 9), (16, 23)):  # X de travamento atrás
        a.line((X0 + 0.05, BACK, h0), (X1 - 0.05, BACK, h1), 2)
        a.line((X1 - 0.05, BACK, h0), (X0 + 0.05, BACK, h1), 2)
    for h in (2, 9, 16, 23, 28.6):
        a.box(X0, X1, BACK, FRONT, h - 0.9, h, *wood)
    books(a, 0.14, 0.86, 2, 6.8, [2, 13, 2, 19, 2, 22, 2, 16])  # discos de vinil
    a.box(1.10, 1.60, 0.20, 0.46, 2, 3.4, 9, 8, 7)  # toca-discos
    a.spot((1.30, 0.33, 3.4), 2.2, 1.0, 2)
    a.dot((1.30, 0.33, 3.4), 13)
    a.box(1.66, 1.84, 0.24, 0.42, 2, 5, 2, 2, 1)  # caixinha de som
    books(a, 0.14, 0.70, 9, 13.2, [12, 23, 16, 19, 6])
    a.box(1.30, 1.40, 0.28, 0.38, 9, 9.6, 22, 22, 11)  # globo
    a.box(1.34, 1.36, 0.32, 0.34, 9.6, 10.6, 22, 22, 11)
    a.spot((1.35, 0.33, 12.6), 2.2, 2.2, 20)
    a.spot((1.33, 0.33, 13.2), 1.0, 1.0, 17)
    a.box(0.18, 0.46, 0.22, 0.42, 16, 17.4, 6, 5, 4)  # câmera antiga
    a.box(0.26, 0.38, 0.42, 0.46, 16.3, 17.1, 2, 2, 2)
    books(a, 1.00, 1.86, 16, 20.4, [6, 13, 20, 2, 22, 16])
    a.box(0.22, 0.42, 0.22, 0.40, 23, 25.2, 6, 5, 4, inset=0.01)  # planta pendente
    for x, h in ((0.24, 26), (0.36, 25.4), (0.20, 22), (0.40, 21.4), (0.28, 19.6),
                 (0.42, 18.4), (0.24, 17.2)):
        a.spot((x, FRONT, h), 1.3, 1.0, 17 if h > 21 else 16)
    a.spot((0.32, 0.31, 26.6), 1.8, 1.3, 18)
    lying(a, 1.20, 1.70, 23, (7, 23))
    a.box(1.36, 1.52, 0.28, 0.40, 24.8, 26.2, 6, 5, 4)  # caneca
    return a


def estrela5(back=False):
    """Estante biblioteca de madeira maciça escura, com portas de vidro, luz
    de LED embaixo de cada prateleira, livros encadernados, vaso de porcelana
    e relógio de mesa."""
    a = Art('estante-f1-5', 2, 1, 30, back=back)
    wood = (8, 8, 7)
    case(a, wood, base=1.5)
    a.box(X0 - 0.03, X1 + 0.03, BACK - 0.03, FRONT + 0.03, 28.3, 29.3, *wood)  # cornija
    for h in SHELVES:
        shelf(a, wood, h)
    bound = [12, 16, 19, 12, 7, 16, 19, 12]  # encadernados: vinho, verde, azul, couro
    books(a, 0.13, 0.94, 1.5, 6, bound)
    books(a, 1.06, 1.87, 1.5, 6, bound[::-1])
    books(a, 0.13, 0.70, 7, 11.6, bound[1:7])
    a.box(0.76, 0.92, 0.24, 0.42, 7, 8.6, 22, 22, 11)  # caixa dourada
    books(a, 1.06, 1.87, 7, 11.4, bound[2:])
    a.box(0.18, 0.32, 0.26, 0.40, 13.5, 17.4, 6, 6, 5, inset=0.02)  # vaso de porcelana
    a.dot((0.25, 0.40, 15.4), 20)
    books(a, 0.40, 0.94, 13.5, 18, bound[3:])
    books(a, 1.06, 1.56, 13.5, 17.8, bound[:5])
    a.box(1.62, 1.84, 0.26, 0.40, 13.5, 14.6, 22, 22, 11)  # relógio de mesa
    a.box(1.66, 1.80, 0.28, 0.36, 14.6, 17.2, 7, 7, 7)
    books(a, 0.13, 0.60, 20, 24.6, bound[:5])
    lying(a, 0.66, 0.92, 20, (7, 12))
    books(a, 1.06, 1.87, 20, 24.4, bound[1:])
    if not back:
        for h in SHELVES + (27.5,):  # LED embaixo de cada prateleira
            a.line((X0 + 0.06, FRONT, h - 0.9), (X1 - 0.06, FRONT, h - 0.9), 23)
    # portas de vidro: só o caixilho e os reflexos aparecem
    y = FRONT + 0.02
    for x in (X0 + 0.02, MID - 0.03, MID + 0.03, X1 - 0.02):
        a.line((x, y, 1.6), (x, y, 27.4), 7)
    for h in (1.6, 27.4):
        a.line((X0 + 0.02, y, h), (X1 - 0.02, y, h), 7)
    for x in (MID - 0.08, MID + 0.08):
        a.line((x, y, 13), (x, y, 15.4), 22)  # puxadores
    for x in (0.30, 1.30):
        a.line((x, y, 17), (x + 0.10, y, 24), 21)  # reflexos
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
