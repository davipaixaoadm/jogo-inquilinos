"""
Mesas e cadeiras de 1 a 5 estrelas, em conjuntos do mesmo nível (itens
mesa-f1-1 a mesa-f1-5 e cadeira-f1-1 a cadeira-f1-5 do catálogo, fabricante 1).
Rode da raiz do repositório: python3 tools/arte/mesas.py

Ocupam 1 tile. A mesa é simétrica: sai só de frente e gira em 2 posições.
Ela tem tampo (`a.surface`, a altura dele em px): o abajur, a TV pequena e o
micro-ondas ficam em cima. Por isso o tampo fica livre.
A cadeira tem o encosto atrás (y baixo) e o assento virado para a frente
(face +y); de costas, o encosto fica virado para a câmera. O avatar senta
nela: `a.seat` é a altura do assento em px (o topo dele, arredondado para cima)
e `a.sitter` é onde começa o lugar dele (x0, y0): o que fica fora dele, do lado
da câmera, tampa o avatar sentado (`frontCover`: o braço de perto; `backCover`:
o encosto e o braço de perto).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from arte import Art, build  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'apps', 'client', 'src', 'furniture')

# Cores (índices da paleta): 1 contorno; 2-6 cinzas a branco; 7-11 madeiras;
# 12-15 vermelhos; 16-18 verdes; 19-21 azuis; 22 dourado; 23 creme; 24 pele.


def legs(a, x0, x1, y0, y1, h, s, top, left, right):
    """Quatro pés quadrados, nos cantos do retângulo."""
    for x in (x0, x1 - s):
        for y in (y0, y1 - s):
            a.box(x, x + s, y, y + s, 0, h, top, left, right)


# Mesas -----------------------------------------------------------------------

def mesa1(back=False):
    """Mesa de plástico de bar, branca encardida, marca de copo e um pé rachado."""
    a = Art('mesa-f1-1', 1, 1, 12, back=back)
    legs(a, 0.14, 0.86, 0.14, 0.86, 10.5, 0.10, 6, 6, 5)
    top = a.box(0.10, 0.90, 0.10, 0.90, 10.5, 12, 6, 5, 4)
    a.spot((0.34, 0.62, 12), 2.4, 1.2, 23, top)  # encardido
    a.spot((0.62, 0.36, 12), 2.0, 1.0, 4, top)  # marca de copo
    a.spot((0.62, 0.36, 12), 1.0, 0.5, 6, top)
    a.line((0.81, 0.86, 9), (0.83, 0.86, 4), 3)  # rachadura no pé da frente
    a.surface = 12
    return a


def mesa2(back=False):
    """Mesa de cozinha de fórmica: pés de ferro, tampo vermelho, borda de alumínio."""
    a = Art('mesa-f1-2', 1, 1, 12, back=back)
    legs(a, 0.14, 0.86, 0.14, 0.86, 10.5, 0.06, 4, 3, 2)
    top = a.box(0.10, 0.90, 0.10, 0.90, 10.5, 12, 14, 5, 4)
    a.dot((0.22, 0.80, 12), 6, top)  # lascado
    a.dot((0.78, 0.20, 12), 15, top)  # brilho
    a.dot((0.74, 0.24, 12), 15, top)
    a.surface = 12
    return a


def mesa3(back=False):
    """Mesa de madeira de pinus: pés quadrados, tampo envernizado, toalhinha de crochê."""
    a = Art('mesa-f1-3', 1, 1, 12, back=back)
    legs(a, 0.12, 0.88, 0.12, 0.88, 10, 0.09, 10, 9, 8)
    a.box(0.13, 0.87, 0.13, 0.87, 9, 10.5, 10, 9, 8)  # saia
    top = a.box(0.08, 0.92, 0.08, 0.92, 10.5, 12, 11, 10, 9)
    for y in (0.24, 0.78):  # veios
        a.line((0.12, y, 12), (0.88, y, 12), 10, top)
    a.box(0.34, 0.66, 0.34, 0.66, 12, 12.1, 6, 6, 6, outline=False)  # toalhinha
    for x, y in ((0.40, 0.40), (0.60, 0.40), (0.40, 0.60), (0.60, 0.60), (0.50, 0.50)):
        a.dot((x, y, 12.1), 5)
    a.surface = 12
    return a


def mesa4(back=False):
    """Mesa de jantar com tampo de vidro e base de aço escovado."""
    a = Art('mesa-f1-4', 1, 1, 12, back=back)
    legs(a, 0.12, 0.88, 0.12, 0.88, 11, 0.06, 5, 4, 3)
    a.box(0.12, 0.88, 0.12, 0.88, 10.3, 11, 4, 3, 3)  # moldura de aço
    glass = a.box(0.06, 0.94, 0.06, 0.94, 11, 12, 21, 20, 20)
    a.line((0.16, 0.70, 12), (0.36, 0.88, 12), 6, glass)  # reflexos
    a.line((0.24, 0.64, 12), (0.40, 0.78, 12), 6, glass)
    a.surface = 12
    return a


def mesa5(back=False):
    """Mesa de madeira maciça escura: tampo grosso encerado e caminho de mesa."""
    a = Art('mesa-f1-5', 1, 1, 13, back=back)
    legs(a, 0.10, 0.90, 0.10, 0.90, 10.5, 0.12, 8, 7, 7)
    a.box(0.11, 0.89, 0.11, 0.89, 9.5, 11, 8, 7, 7)  # saia
    top = a.box(0.06, 0.94, 0.06, 0.94, 11, 13, 9, 8, 7)
    for y in (0.20, 0.82):  # veios
        a.line((0.10, y, 13), (0.90, y, 13), 8, top)
    a.box(0.06, 0.94, 0.40, 0.60, 13, 13.1, 23, 23, 23, outline=False)  # caminho de mesa
    a.surface = 13
    return a


# Cadeiras --------------------------------------------------------------------

def cadeira1(back=False):
    """Cadeira de plástico de bar, branca encardida, com braços e encosto vazado."""
    a = Art('cadeira-f1-1', 1, 1, 16, back=back)
    a.seat = 8
    a.sitter = (0.29, 0.30)  # entre os braços, na frente do encosto
    legs(a, 0.26, 0.74, 0.30, 0.74, 6.5, 0.07, 6, 5, 4)
    seat = a.box(0.24, 0.76, 0.28, 0.76, 6.5, 7.5, 6, 5, 4)
    a.spot((0.42, 0.56, 7.5), 1.8, 0.9, 23, seat)  # encardido
    rest = a.box(0.24, 0.76, 0.24, 0.30, 7.5, 15, 6, 6, 5)
    for y in (0.24, 0.30):  # vão do encosto, dos dois lados
        a.rect_y(0.34, 0.66, y, 10.5, 11.5, 3, rest)
    for x in (0.24, 0.71):  # braços
        a.box(x, x + 0.05, 0.30, 0.70, 10.2, 11, 6, 5, 4)
        a.box(x, x + 0.05, 0.64, 0.70, 7.5, 10.2, 6, 5, 4)
    return a


def cadeira2(back=False):
    """Cadeira de ferro com assento e encosto de vinil vermelho (conjunto de fórmica)."""
    a = Art('cadeira-f1-2', 1, 1, 15, back=back)
    a.seat = 8
    a.sitter = (0.25, 0.32)
    legs(a, 0.27, 0.73, 0.31, 0.73, 6.5, 0.05, 4, 3, 2)
    a.box(0.25, 0.75, 0.29, 0.76, 6.5, 8, 14, 13, 12, inset=0.02)
    for x in (0.29, 0.67):  # hastes do encosto
        a.box(x, x + 0.04, 0.27, 0.31, 8, 11, 4, 3, 2)
    a.box(0.25, 0.75, 0.26, 0.32, 10.5, 14.5, 14, 13, 12, inset=0.01)
    return a


def cadeira3(back=False):
    """Cadeira de madeira de pinus com encosto de ripas e assento reto."""
    a = Art('cadeira-f1-3', 1, 1, 16, back=back)
    a.seat = 8
    a.sitter = (0.25, 0.34)
    for x in (0.26, 0.66):
        a.box(x, x + 0.08, 0.66, 0.74, 0, 6.5, 10, 9, 8)  # pés da frente
        a.box(x, x + 0.08, 0.26, 0.34, 0, 15.5, 10, 9, 8)  # pés de trás, até o encosto
    a.box(0.25, 0.75, 0.30, 0.76, 6.5, 7.5, 11, 10, 9)
    # Ripas: o topo no tom escuro, o dos pés (no claro, de costas, parece o
    # assento aparecendo nas costas de quem senta).
    for h0 in (9, 11.5, 14):
        a.box(0.27, 0.73, 0.27, 0.32, h0, h0 + 1.2, 9, 10, 9)
    return a


def cadeira4(back=False):
    """Cadeira estofada em tecido cinza, pés de madeira clara e encosto alto."""
    a = Art('cadeira-f1-4', 1, 1, 17, back=back)
    a.seat = 8
    a.sitter = (0.24, 0.33)
    legs(a, 0.27, 0.73, 0.29, 0.73, 6, 0.06, 11, 10, 9)
    a.box(0.24, 0.76, 0.28, 0.76, 6, 8.2, 5, 4, 3, inset=0.03)
    rest = a.box(0.24, 0.76, 0.24, 0.33, 8, 16.5, 5, 4, 3, inset=0.02)
    a.line((0.30, 0.33, 15.5), (0.70, 0.33, 15.5), 4, rest)  # costura
    a.line((0.30, 0.24, 15.5), (0.70, 0.24, 15.5), 3, rest)
    return a


def cadeira5(back=False):
    """Cadeira de madeira maciça escura, estofada em couro caramelo, com botões."""
    a = Art('cadeira-f1-5', 1, 1, 18, back=back)
    a.seat = 9
    a.sitter = (0.22, 0.34)
    legs(a, 0.24, 0.76, 0.28, 0.76, 6, 0.08, 8, 7, 7)
    a.box(0.22, 0.78, 0.28, 0.78, 6, 8.5, 11, 10, 9, inset=0.03)
    frame = a.box(0.22, 0.78, 0.22, 0.31, 8.5, 17.5, 8, 7, 7)
    a.line((0.30, 0.22, 11), (0.70, 0.22, 11), 7, frame)  # moldura (costas)
    pad = a.box(0.26, 0.74, 0.31, 0.34, 9.5, 16.5, 11, 10, 9)
    for x in (0.38, 0.62):
        a.dot((x, 0.34, 13), 8, pad)
    a.dot((0.50, 0.34, 15), 8, pad)
    a.dot((0.50, 0.34, 11), 8, pad)
    return a


if __name__ == '__main__':
    for model in (mesa1, mesa2, mesa3, mesa4, mesa5):
        build(model, OUT, with_back=False)
    for model in (cadeira1, cadeira2, cadeira3, cadeira4, cadeira5):
        build(model, OUT)
