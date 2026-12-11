"""
Fogões de 1 a 5 estrelas (itens fogao-f1-1 a fogao-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/fogoes.py

Ocupam 1 tile, encostados no fundo (y baixo). A frente (forno, botões) é a
face +y, como nas geladeiras. As costas mostram o cano do gás ou o cabo.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.

# Bocas de um fogão de 4: centros no topo, entre x 0.15-0.85 e y 0.18-0.82.
FOUR = [(0.33, 0.36), (0.67, 0.36), (0.33, 0.64), (0.67, 0.64)]


def burner(a, x, y, h, owner, ring=2, cap=4, big=1.0):
    """Boca a gás: anel escuro com a tampinha no meio."""
    a.spot((x, y, h), 1.9 * big, 1.0 * big, ring, owner)
    a.dot((x, y, h), cap, owner)


def grate(a, owner, x0, x1, y0, y1, h, c):
    """Grade sobre as bocas: uma cruz de barras em cada metade."""
    for y in (y0 + (y1 - y0) * 0.28, y0 + (y1 - y0) * 0.72):
        a.line((x0, y, h), (x1, y, h), c, owner)
    for x in (x0 + (x1 - x0) * 0.28, x0 + (x1 - x0) * 0.72):
        a.line((x, y0, h), (x, y1, h), c, owner)


def gas_pipe(a, owner, x, y, h):
    """Cano do gás nas costas: sai do fogão e desce até o chão."""
    a.line((x, y, h), (x, y, 1), 2, owner)
    a.dot((x, y, h), 1, owner)


def estrela1(back=False):
    """Fogareiro de 2 bocas: em cima de um caixote de feira, com o botijão do
    lado e a mangueira solta. Ferrugem no fogareiro."""
    a = Art('fogao-f1-1', 1, 1, 10, back=back)
    crate = a.box(0.12, 0.66, 0.20, 0.80, 0, 7, 10, 9, 8)
    for h in (2.3, 4.7):  # vãos entre as ripas
        a.line((0.12, 0.80, h), (0.66, 0.80, h), 7, crate)
        a.line((0.66, 0.20, h), (0.66, 0.80, h), 7, crate)
        a.line((0.12, 0.20, h), (0.66, 0.20, h), 7, crate)
        a.line((0.12, 0.20, h), (0.12, 0.80, h), 7, crate)
    stove = a.box(0.18, 0.62, 0.28, 0.74, 7, 8.5, 3, 2, 2)
    burner(a, 0.40, 0.40, 8.5, stove, ring=1, cap=3, big=0.8)
    burner(a, 0.40, 0.62, 8.5, stove, ring=1, cap=3, big=0.8)
    a.dot((0.24, 0.66, 8.5), 9, stove)  # ferrugem
    a.dot((0.56, 0.32, 8.5), 9, stove)
    a.dot((0.30, 0.74, 7.7), 1, stove)  # botões
    a.dot((0.50, 0.74, 7.7), 1, stove)
    tank = a.box(0.72, 0.94, 0.42, 0.66, 0, 6.5, 14, 13, 12, inset=0.03)
    a.line((0.72, 0.66, 1.5), (0.94, 0.66, 1.5), 12, tank)  # base
    a.line((0.94, 0.42, 1.5), (0.94, 0.66, 1.5), 12, tank)
    a.box(0.79, 0.87, 0.50, 0.58, 6.5, 8, 3, 2, 2)  # registro
    a.line((0.79, 0.58, 7.5), (0.62, 0.60, 7.8), 1)  # mangueira
    return a


def front_panel(a, owner, knobs, knob, band, x0=0.22, x1=0.78):
    """Faixa de controle na frente do fogão (plano y = FRONT), com os botões."""
    a.rect_y(0.15, 0.85, FRONT, 10.8, 12.6, band, owner)
    for i in range(knobs):
        x = x0 + (x1 - x0) * i / (knobs - 1)
        a.dot((x, FRONT, 11.8), knob, owner)


FRONT = 0.82


def oven(a, owner, seam, window, handle, x0=0.30, x1=0.70, h0=4, h1=7.5):
    """Porta do forno desenhada na frente: emenda em cima, visor e puxador."""
    a.line((0.16, FRONT, 10.3), (0.84, FRONT, 10.3), seam, owner)
    a.rect_y(x0, x1, FRONT, h0, h1, window, owner)
    a.line((0.28, FRONT, 9), (0.72, FRONT, 9), handle, owner)


def estrela2(back=False):
    """Fogão simples: 4 bocas, branco, forno sem visor, botões pretos."""
    a = Art('fogao-f1-2', 1, 1, 14, back=back)
    for x in (0.18, 0.76):
        for y in (0.22, 0.72):
            a.box(x, x + 0.06, y, y + 0.06, 0, 1.5, 2, 2, 2)
    body = a.box(0.15, 0.85, 0.18, 0.82, 1.5, 13, 6, 5, 4)
    for x, y in FOUR:
        a.spot((x, y, 13), 1.6, 0.9, 2, body)
        a.dot((x, y, 13), 3, body)
    front_panel(a, body, 4, 2, band=4)
    a.line((0.28, FRONT, 9), (0.72, FRONT, 9), 3, body)  # puxador
    gas_pipe(a, body, 0.70, 0.18, 6)
    return a


def estrela3(back=False):
    """Fogão de 4 bocas com tampa de vidro levantada, bocas com grade preta
    e forno com visor."""
    a = Art('fogao-f1-3', 1, 1, 24, back=back)
    a.box(0.16, 0.84, 0.20, 0.80, 0, 1.5, 2, 2, 2)  # rodapé
    body = a.box(0.15, 0.85, 0.18, 0.82, 1.5, 13, 6, 5, 4)
    for x, y in FOUR:
        a.spot((x, y, 13), 2.0, 1.1, 2, body)
        a.dot((x, y, 13), 4, body)
    lid = a.box(0.15, 0.85, 0.16, 0.19, 13, 23, 6, 21, 20)  # tampa de vidro
    a.line((0.24, 0.19, 15), (0.40, 0.19, 21.5), 6, lid)  # reflexo
    a.line((0.31, 0.19, 15), (0.43, 0.19, 19.5), 6, lid)
    front_panel(a, body, 4, 2, band=4)
    oven(a, body, seam=4, window=2, handle=3)
    a.dot((0.36, FRONT, 6.8), 4, body)  # brilho no visor
    gas_pipe(a, body, 0.70, 0.18, 6)
    return a


def estrela4(back=False):
    """Fogão inox de 5 bocas: grade de ferro preta, boca tripla no meio,
    tampa de vidro preta, forno com visor grande e puxador de barra."""
    a = Art('fogao-f1-4', 1, 1, 25, back=back)
    a.box(0.13, 0.87, 0.18, 0.80, 0, 1.5, 2, 2, 2)  # rodapé
    body = a.box(0.12, 0.88, 0.16, 0.82, 1.5, 13.5, 5, 4, 3)
    # grade de ferro: um campo escuro no topo, com as bocas
    h = 13.5
    y = 0.22
    while y <= 0.78:
        a.line((0.18, y, h), (0.82, y, h), 2, body)
        y += 0.02
    for x, yy in [(0.31, 0.33), (0.69, 0.33), (0.31, 0.67), (0.69, 0.67)]:
        a.dot((x, yy, h), 4, body)
    a.spot((0.50, 0.50, h), 1.2, 0.7, 3, body)  # boca tripla
    a.dot((0.50, 0.50, h), 5, body)
    lid = a.box(0.12, 0.88, 0.14, 0.17, h, 24.5, 3, 2, 1)  # tampa de vidro preta
    a.line((0.22, 0.17, 16), (0.38, 0.17, 23), 3, lid)  # reflexo
    front_panel(a, body, 5, 1, 3, 0.20, 0.80)
    a.rect_y(0.26, 0.74, FRONT, 3.8, 7.6, 2, body)  # visor grande
    a.line((0.30, FRONT, 7), (0.38, FRONT, 7), 3, body)  # brilho no visor
    a.box(0.22, 0.78, FRONT, 0.85, 8.6, 9.4, 6, 6, 5)  # puxador de barra
    a.line((0.88, 0.30, 3), (0.88, 0.50, 12), 5, body)  # brilho do inox
    gas_pipe(a, body, 0.72, 0.16, 6)
    a.rect_y(0.25, 0.55, 0.16, 9, 11, 3, body)  # saída de ar
    return a


def estrela5(back=False):
    """Fogão de indução: topo de vidro preto com as zonas marcadas, laterais
    de inox escuro, painel de toque com luz azul, forno de vidro preto."""
    a = Art('fogao-f1-5', 1, 1, 15, back=back)
    a.box(0.11, 0.89, 0.16, 0.80, 0, 1.5, 1, 1, 1)  # rodapé
    body = a.box(0.10, 0.90, 0.14, 0.82, 1.5, 14, 2, 4, 3)
    for x, y in FOUR:
        a.spot((x, y, 14), 2.0, 1.1, 3, body)
        a.spot((x, y, 14), 1.1, 0.55, 2, body)
    a.line((0.40, 0.79, 14), (0.60, 0.79, 14), 21, body)  # painel de toque
    a.line((0.12, 0.20, 14), (0.30, 0.20, 14), 3, body)  # reflexo no vidro
    a.rect_y(0.12, 0.88, FRONT, 11, 12.8, 1, body)  # faixa de controle
    a.line((0.40, FRONT, 12), (0.60, FRONT, 12), 21, body)  # visor azul
    a.rect_y(0.14, 0.86, FRONT, 3, 9.8, 2, body)  # porta de vidro preto
    a.line((0.20, FRONT, 4), (0.30, FRONT, 9), 3, body)  # reflexo
    a.box(0.22, 0.78, FRONT, 0.85, 8.8, 9.6, 6, 5, 4)  # puxador claro
    a.line((0.90, 0.30, 3), (0.90, 0.50, 12), 4, body)  # brilho do inox
    a.rect_y(0.22, 0.78, 0.14, 8, 11, 3, body)  # saída de ar
    a.line((0.70, 0.14, 4), (0.70, 0.14, 1), 1, body)  # cabo
    return a


if __name__ == '__main__':
    for level in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(level, OUT)
