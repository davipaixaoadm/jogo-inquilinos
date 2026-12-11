"""
Ventiladores de 1 a 5 estrelas (itens ventilador-f1-1 a ventilador-f1-5 do
catálogo, fabricante 1). Rode da raiz do repositório:
python3 tools/arte/ventiladores.py

Ocupam 1 tile, no chão. A grade redonda fica virada para a frente (face +y);
de costas aparece o motor atrás da grade.

A grade é um disco no plano y (`disc_y`), com as pás e os aros pintados em
cima; o ventilador sem pás é um anel (`ring_y`).
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


def ring(a, owner, cx, y, ch, rx, rh, c, n=64):
    """Aro pintado no disco."""
    pts = [(cx + rx * math.cos(2 * math.pi * k / n), y, ch + rh * math.sin(2 * math.pi * k / n))
           for k in range(n + 1)]
    for p, q in zip(pts, pts[1:]):
        a.line(p, q, c, owner)


def blades(a, owner, cx, y, ch, rx, rh, c, n, width=0.35, start=0.3, skip=()):
    """Pás: n fatias do disco, a partir do centro, menos as de `skip`."""
    for k in range(n):
        if k in skip:
            continue
        mid = start + 2 * math.pi * k / n
        t = mid - width
        while t <= mid + width:
            a.line((cx, y, ch), (cx + rx * math.cos(t), y, ch + rh * math.sin(t)), c, owner)
            t += 0.05


def fan_head(a, cx, y, ch, rx, rh, back, blade, rim, hub, n=3, skip=(), grid=None):
    """Grade redonda com as pás, o aro e o miolo. Devolve a grade."""
    head = a.disc_y(cx, y, ch, rx, rh, back)
    blades(a, head, cx, y, ch, rx * 0.8, rh * 0.8, blade, n, skip=skip)
    if grid is not None:  # anel do meio da grade
        ring(a, head, cx, y, ch, rx * 0.5, rh * 0.5, grid)
    ring(a, head, cx, y, ch, rx * 0.9, rh * 0.9, rim)
    a.spot((cx, y, ch), 1.2, 1.2, hub, head)
    return head


def stand(a, ch, base, pole, motor, h_base=1.4):
    """Pé de coluna: base, haste e o motor atrás da grade."""
    a.box(0.28, 0.72, 0.30, 0.70, 0, h_base, *base, inset=0.04)
    a.box(0.45, 0.55, 0.45, 0.55, h_base, ch - 3, *pole)
    return a.box(0.43, 0.57, 0.46, 0.56, ch - 3.5, ch + 2.5, *motor)


def estrela1(back=False):
    """Ventilador de mesa velho num banquinho de plástico, com a grade
    amarrada com arame e uma pá quebrada."""
    a = Art('ventilador-f1-1', 1, 1, 22, back=back)
    red = (14, 13, 12)
    a.box(0.22, 0.78, 0.22, 0.78, 0, 8, *red, inset=0.05)  # banquinho
    a.box(0.36, 0.64, 0.36, 0.64, 8, 9.2, 5, 4, 3)  # base
    a.box(0.47, 0.53, 0.44, 0.50, 9.2, 13, 4, 4, 3)  # haste
    a.box(0.43, 0.57, 0.44, 0.56, 12.5, 17.5, 5, 4, 3)  # motor
    head = fan_head(a, 0.50, 0.58, 15, 0.29, 5.5, 3, 21, 5, 2, n=3, skip=(2,))
    a.line((0.30, 0.60, 13), (0.36, 0.60, 18.5), 9, head)  # arame
    a.line((0.31, 0.60, 13), (0.37, 0.60, 18.5), 10, head)
    a.dot((0.40, 0.64, 9.2), 3)  # botão
    a.dot((0.48, 0.64, 9.2), 3)
    return a


def estrela2(back=False):
    """Ventilador de coluna branco de 6 pás, com 3 velocidades."""
    a = Art('ventilador-f1-2', 1, 1, 30, back=back)
    white = (6, 5, 4)
    base = a.box(0.28, 0.72, 0.30, 0.70, 0, 1.4, *white, inset=0.04)
    for x in (0.40, 0.48, 0.56):  # botões
        a.dot((x, 0.66, 1.2), 3, base)
    stand(a, 22, white, white, white, h_base=1.4)
    fan_head(a, 0.50, 0.58, 22, 0.36, 6.5, 4, 6, 6, 20, n=6, grid=5)
    return a


def estrela3(back=False):
    """Ventilador de coluna preto de 40 cm, oscilante, com grade cromada,
    pás transparentes e timer."""
    a = Art('ventilador-f1-3', 1, 1, 31, back=back)
    black = (3, 2, 2)
    base = a.box(0.28, 0.72, 0.30, 0.70, 0, 1.6, *black, inset=0.04)
    a.dot((0.44, 0.66, 1.4), 21, base)  # luz do timer
    a.dot((0.52, 0.66, 1.4), 18, base)
    stand(a, 23, black, black, black, h_base=1.6)
    fan_head(a, 0.50, 0.58, 23, 0.38, 7, 2, 21, 5, 3, n=5, grid=4)
    return a


def estrela4(back=False):
    """Ventilador de coluna retrô de metal verde-menta, com grade cromada e
    botões de tecla."""
    a = Art('ventilador-f1-4', 1, 1, 31, back=back)
    mint = (18, 17, 16)
    base = a.box(0.28, 0.72, 0.30, 0.70, 0, 2.2, *mint, inset=0.06)
    for x in (0.40, 0.47, 0.54, 0.61):  # teclas
        a.dot((x, 0.66, 2.0), 6, base)
    stand(a, 23, mint, (5, 4, 3), mint, h_base=2.2)
    fan_head(a, 0.50, 0.58, 23, 0.38, 7, 3, 17, 5, 22, n=4, grid=5)
    return a


def estrela5(back=False):
    """Ventilador sem pás, de anel, com purificador de ar, controle remoto e
    Wi-Fi."""
    a = Art('ventilador-f1-5', 1, 1, 31, back=back)
    body = a.box(0.38, 0.62, 0.40, 0.62, 0, 13, 5, 4, 3, inset=0.0)  # base
    a.line((0.40, 0.62, 3), (0.60, 0.62, 3), 3, body)  # filtro
    a.line((0.40, 0.62, 5), (0.60, 0.62, 5), 3, body)
    a.line((0.40, 0.62, 7), (0.60, 0.62, 7), 3, body)
    a.dot((0.46, 0.62, 10.5), 21, body)  # visor
    a.dot((0.52, 0.62, 10.5), 21, body)
    loop = a.ring_y(0.50, 0.51, 21.5, 0.32, 8.5, 0.50, 4)  # anel
    ring(a, loop, 0.50, 0.51, 21.5, 0.27, 7.2, 6, n=48)  # brilho
    return a


if __name__ == '__main__':
    for model in (estrela1, estrela2, estrela3, estrela4, estrela5):
        build(model, OUT)
