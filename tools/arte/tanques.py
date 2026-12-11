"""
Tanques de 1 a 5 estrelas (itens tanque-f1-1 a tanque-f1-5 do catálogo,
fabricante 1). Rode da raiz do repositório: python3 tools/arte/tanques.py

Ocupam 1 tile, encostados no fundo (y baixo), com a torneira na parede.
Em cima, a cuba fica atrás e o esfregador na frente (face +y); as costas
mostram a coluna ou o fundo do gabinete e o cano.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

TOP = 14  # altura da borda do tanque
CROMO = (5, 4, 3)


def top(a, owner, inside=3, wall=4, ridge=3, h=TOP):
    """Em cima: a cuba atrás (com o ralo) e o esfregador de frisos na frente."""
    a.rect_top(0.18, 0.82, 0.16, 0.46, h, inside, owner)
    a.rect_top(0.18, 0.82, 0.16, 0.20, h, wall, owner)
    shade = inside - 1 if inside not in (2, 7) else inside
    a.line((0.18, 0.22, h), (0.82, 0.22, h), shade, owner)  # sombra da borda
    a.dot((0.50, 0.34, h), 2, owner)
    for y in (0.56, 0.74):  # frisos com folga entre eles
        a.line((0.20, y, h), (0.80, y, h), ridge, owner)


def tap(a, c=CROMO, h=18, reach=0.20):
    """Torneira de parede, em cima da cuba."""
    a.box(0.43, 0.57, 0.02, 0.12, h - 2, h, *c)
    a.box(0.44, 0.56, 0.10, 0.12 + reach, h - 1.2, h, *c)


def pipe(a, x=0.50, y=0.12, h=10):
    """Cano de esgoto descendo atrás (só aparece de costas)."""
    if not a.back:
        return
    a.line((x, y, h), (x, y, 1), 6)
    a.line((x + 0.03, y, h), (x + 0.03, y, 1), 5)


def cabinet(a, c, h=12, plinth=(2, 2, 2)):
    """Gabinete embaixo do tanque, com rodapé. Devolve o corpo."""
    a.box(0.14, 0.86, 0.14, 0.78, 0, 1, *plinth)
    return a.box(0.10, 0.90, 0.10, 0.80, 1, h, *c)


def doors(a, owner, c, handle, h0=1.5, h1=11.5):
    """Duas portas na frente do gabinete."""
    a.line((0.50, 0.80, h0), (0.50, 0.80, h1), c, owner)
    for x in (0.44, 0.56):
        a.line((x, 0.80, h1 - 2.4), (x, 0.80, h1 - 0.8), handle, owner)


def estrela1(back=False):
    """Tanque de cimento rachado, com esfregador, torneira de plástico
    pingando e um balde vermelho embaixo."""
    a = Art('tanque-f1-1', 1, 1, 18, back=back)
    cim = (5, 4, 3)
    a.box(0.28, 0.72, 0.16, 0.60, 0, 9.5, *cim)  # coluna
    body = a.box(0.10, 0.90, 0.10, 0.82, 9.5, TOP, *cim)
    top(a, body, inside=3, ridge=3)
    a.line((0.30, 0.82, 13.6), (0.38, 0.82, 11.4), 2, body)  # rachadura
    a.line((0.38, 0.82, 11.4), (0.34, 0.82, 10), 2, body)
    a.spot((0.70, 0.82, 11), 1.6, 1.0, 11, body)  # encardido
    tap(a, c=(6, 5, 4))
    a.dot((0.50, 0.31, 15.8), 21)  # pingo
    a.dot((0.50, 0.31, 14.8), 21)
    bucket = a.box(0.56, 0.84, 0.62, 0.90, 0, 4.2, 13, 13, 12, inset=-0.02)  # balde
    a.spot((0.70, 0.76, 4.2), 1.6, 0.8, 12, bucket)
    a.line((0.54, 0.76, 4.2), (0.70, 0.92, 6), 2)  # alça
    a.line((0.70, 0.92, 6), (0.86, 0.76, 4.2), 2)
    a.spot((0.60, 0.92, 3.6), 1.0, 1.6, 23)  # pano no balde
    pipe(a, h=9.5)
    return a


def estrela2(back=False):
    """Tanque de plástico branco com coluna, esfregador, torneira de metal e
    uma barra de sabão."""
    a = Art('tanque-f1-2', 1, 1, 18, back=back)
    white = (6, 5, 4)
    a.box(0.36, 0.64, 0.22, 0.56, 0, 10, *white, inset=-0.03)  # coluna
    body = a.box(0.12, 0.88, 0.12, 0.80, 10, TOP, *white, inset=-0.02)
    top(a, body, inside=4, wall=5, ridge=4)
    a.box(0.58, 0.78, 0.58, 0.74, TOP, TOP + 1, 21, 20, 19, outline=False)  # sabão
    tap(a)
    pipe(a)
    return a


def estrela3(back=False):
    """Tanque de mármore sintético com gabinete de aço branco de 2 portas e
    um frasco de amaciante."""
    a = Art('tanque-f1-3', 1, 1, 18, back=back)
    cab = cabinet(a, (6, 5, 4))
    doors(a, cab, 4, 3)
    body = a.box(0.08, 0.92, 0.08, 0.84, 12, TOP, 24, 24, 11)  # bege
    top(a, body, inside=11, wall=24, ridge=11)
    a.line((0.12, 0.84, 13.4), (0.30, 0.84, 12.6), 11, body)  # veio
    a.box(0.83, 0.91, 0.12, 0.22, TOP, 16.6, 20, 19, 19)  # amaciante
    a.dot((0.87, 0.17, 17.2), 6)
    tap(a)
    pipe(a)
    return a


def estrela4(back=False):
    """Tanque de inox com gabinete grafite, torneira alta e dispenser de
    sabão líquido."""
    a = Art('tanque-f1-4', 1, 1, 21, back=back)
    cab = cabinet(a, (4, 3, 2))
    doors(a, cab, 2, 5)
    a.line((0.12, 0.80, 11.4), (0.88, 0.80, 11.4), 2, cab)  # puxador perfil
    body = a.box(0.08, 0.92, 0.08, 0.84, 12.5, TOP, 5, 5, 4)
    top(a, body, inside=2, wall=4, ridge=3)
    a.box(0.44, 0.56, 0.06, 0.16, TOP, 19.5, *CROMO)  # torneira alta
    a.box(0.45, 0.55, 0.10, 0.34, 18.3, 19.5, *CROMO)
    a.box(0.80, 0.90, 0.12, 0.24, TOP, 16.8, 6, 5, 4)  # dispenser
    a.box(0.83, 0.87, 0.16, 0.20, 16.8, 18, 2, 2, 2)
    pipe(a)
    return a


def estrela5(back=False):
    """Bancada de lavanderia de quartzo com cuba funda de inox, ducha
    extensível preta, gaveta e cesto de roupa embutido."""
    a = Art('tanque-f1-5', 1, 1, 23, back=back)
    cab = cabinet(a, (9, 8, 7))
    a.rect_y(0.14, 0.86, 0.80, 1.6, 8.6, 7, cab)  # vão do cesto
    a.rect_y(0.20, 0.80, 0.80, 1.8, 7.2, 11, cab)  # cesto de vime
    for h in (3.2, 4.6, 6):
        a.line((0.20, 0.80, h), (0.80, 0.80, h), 10, cab)
    a.line((0.12, 0.80, 9.4), (0.88, 0.80, 9.4), 7, cab)  # gaveta
    a.line((0.44, 0.80, 10.6), (0.56, 0.80, 10.6), 22, cab)
    body = a.box(0.08, 0.92, 0.08, 0.84, 12.5, TOP, 6, 6, 5)  # quartzo
    a.rect_top(0.16, 0.84, 0.14, 0.48, TOP, 4, body)  # borda de inox
    top(a, body, inside=3, wall=5, ridge=5)
    black = (2, 2, 1)
    a.box(0.45, 0.55, 0.06, 0.14, TOP, 22, *black)  # ducha extensível
    a.box(0.46, 0.54, 0.10, 0.36, 20.8, 22, *black)
    a.box(0.46, 0.54, 0.30, 0.38, 17.5, 21, *black)
    for h in (15.5, 17, 18.5, 20):  # mola
        a.dot((0.56, 0.11, h), 4)
    pipe(a)
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
