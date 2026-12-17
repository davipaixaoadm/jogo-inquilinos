import type { Tile } from './room';

/** Tiles que o móvel ocupa: `width` no eixo x e `depth` no eixo y. */
export interface Footprint {
  width: number;
  depth: number;
}

/**
 * Status do item: de 1 (pior) a 5 estrelas, contadas na região do fabricante
 * (ver docs/GDD.md).
 */
export type Stars = 1 | 2 | 3 | 4 | 5;

/** Categoria do item, como num inventário de bens. */
export type FurnitureCategory = 'moveis' | 'maquinas' | 'informatica' | 'veiculos' | 'estrutura';

export const CATEGORY_NAMES: Readonly<Record<FurnitureCategory, string>> = {
  moveis: 'Móveis e utensílios',
  maquinas: 'Máquinas e equipamentos',
  informatica: 'Equipamentos de informática',
  veiculos: 'Veículos',
  estrutura: 'Estrutura predial',
};

/**
 * Camada do item na sala. `object` é o normal: ocupa os tiles, o avatar não
 * passa e nenhum outro objeto fica ali. `floor` é o que fica no piso, como o
 * tapete: o avatar anda por cima e objetos ficam em cima dele, mas um item do
 * piso não fica em cima de outro. `wall` fica pendurado numa parede, um por
 * tile de parede: na borda de trás do tile, na direção 0 a do lado y − 1 (como
 * a parede da direita, y = 0), na 1 a do lado x − 1 (como a da esquerda,
 * x = 0). Não ocupa o piso (ver docs/GDD.md).
 */
export type FurnitureLayer = 'object' | 'floor' | 'wall';

/**
 * Onde o item da camada da parede pode ficar: numa parede sem vão (`wall`, o
 * quadro), num vão de porta (`opening`, a porta) ou numa parede de fora sem
 * vão (`outer`, a janela). Ver docs/GDD.md.
 */
export type WallMount = 'wall' | 'opening' | 'outer';

/** Local onde o item costuma ficar. */
export type FurnitureArea = 'sala' | 'cozinha' | 'quarto' | 'banheiro' | 'servico' | 'externo';

export const AREA_NAMES: Readonly<Record<FurnitureArea, string>> = {
  sala: 'Sala de estar',
  cozinha: 'Cozinha',
  quarto: 'Quarto',
  banheiro: 'Banheiro',
  servico: 'Área de serviço',
  externo: 'Área externa',
};

/**
 * Item do catálogo. Cada fabricante e cada nível de status é um item próprio,
 * com a própria arte (no cliente, com o mesmo id), e mais tarde preço e bônus
 * de aluguel.
 */
export interface FurnitureType {
  /** `<tipo>-f<fabricante>-<estrelas>`, por exemplo `fogao-f1-5`. */
  id: string;
  /** Nome genérico, para a busca: "Fogão" acha todos os fogões. */
  name: string;
  /** Nome detalhado: diz o que o item tem e justifica o status. */
  description: string;
  category: FurnitureCategory;
  stars: Stars;
  area: FurnitureArea;
  /** O fabricante N faz os itens da região N. */
  manufacturer: number;
  /** Preço na loja, em moedas (provisório, ver docs/GDD.md). */
  price: number;
  /** Tiles ocupados na direção 0 (como foi desenhado). */
  footprint: Footprint;
  /** Quantas posições o Girar tem: 4 se o móvel tem desenho de costas, senão 2. */
  directions: 2 | 4;
  layer: FurnitureLayer;
  /** Na camada da parede: numa parede (o quadro), num vão (a porta) ou numa de fora (a janela). */
  mount: WallMount;
  /** Tem tampo: itens pequenos (`fitsOnTop`) ficam em cima, um por tile. */
  hasTop: boolean;
  /** É pequeno: vai no chão ou em cima de um tampo (abajur, TV, micro-ondas). */
  fitsOnTop: boolean;
  /**
   * É assento (cadeira e sofá): tocar nele leva o avatar a sentar, virado para
   * a frente do móvel, num dos tiles dele.
   */
  seat: boolean;
  /**
   * É cama: tocar nela leva o avatar a deitar, com a cabeça no travesseiro
   * (o tile da cabeceira) e o corpo embaixo da coberta.
   */
  bed: boolean;
}

/**
 * Direção do móvel, girando 90° por vez (ver docs/GDD.md):
 * 0 é de frente, como foi desenhado; 1 é de frente girado (o desenho espelhado,
 * troca os eixos x e y); 2 é de costas (o desenho de costas); 3 é de costas
 * girado (o desenho de costas espelhado, troca os eixos).
 */
export type Direction = 0 | 1 | 2 | 3;

/** Móvel colocado numa sala. É isto que vai para o banco (fase 3). */
export interface PlacedFurniture {
  /** Id deste móvel na sala. */
  id: string;
  /** Id do tipo no catálogo. */
  type: string;
  /** Tile de trás do móvel (menor x e menor y que ele ocupa). */
  x: number;
  y: number;
  direction: Direction;
  /**
   * Id do móvel embaixo, quando este está em cima de um tampo. `x` e `y`
   * continuam sendo o tile da sala (dentro dos tiles do móvel de baixo).
   */
  on?: string;
}

/** O que todos os níveis de um tipo de item têm em comum. */
interface Kind {
  /** Começo do id, sem acento: `fogao`. */
  slug: string;
  name: string;
  category: FurnitureCategory;
  area: FurnitureArea;
  footprint: Footprint;
  /** 2 para móvel simétrico, sem desenho de costas (padrão: 4). */
  directions?: 2 | 4;
  /** Padrão: `object`. */
  layer?: FurnitureLayer;
  /** Padrão: `wall`. */
  mount?: WallMount;
  hasTop?: boolean;
  fitsOnTop?: boolean;
  seat?: boolean;
  bed?: boolean;
}

const CAMA: Kind = {
  slug: 'cama',
  name: 'Cama',
  category: 'moveis',
  area: 'quarto',
  footprint: { width: 1, depth: 2 },
  bed: true,
};
const GELADEIRA: Kind = {
  slug: 'geladeira',
  name: 'Geladeira',
  category: 'maquinas',
  area: 'cozinha',
  footprint: { width: 1, depth: 1 },
};
const FOGAO: Kind = {
  slug: 'fogao',
  name: 'Fogão',
  category: 'maquinas',
  area: 'cozinha',
  footprint: { width: 1, depth: 1 },
};
const GUARDA_ROUPA: Kind = {
  slug: 'guarda-roupa',
  name: 'Guarda-roupa',
  category: 'moveis',
  area: 'quarto',
  footprint: { width: 2, depth: 1 },
};
const SOFA: Kind = {
  slug: 'sofa',
  name: 'Sofá',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 2, depth: 1 },
  seat: true,
};
const PIA: Kind = {
  slug: 'pia',
  name: 'Pia da cozinha',
  category: 'estrutura',
  area: 'cozinha',
  footprint: { width: 2, depth: 1 },
};
const COMODA: Kind = {
  slug: 'comoda',
  name: 'Cômoda',
  category: 'moveis',
  area: 'quarto',
  footprint: { width: 1, depth: 1 },
  hasTop: true,
};
const MESA_CABECEIRA: Kind = {
  slug: 'mesa-cabeceira',
  name: 'Mesa de cabeceira',
  category: 'moveis',
  area: 'quarto',
  footprint: { width: 1, depth: 1 },
  hasTop: true,
};
const ABAJUR: Kind = {
  slug: 'abajur',
  name: 'Abajur',
  category: 'moveis',
  area: 'quarto',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  fitsOnTop: true,
};
const PLANTA: Kind = {
  slug: 'planta',
  name: 'Planta',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  fitsOnTop: true,
};
const PORTA_RETRATO: Kind = {
  slug: 'porta-retrato',
  name: 'Porta-retrato',
  category: 'moveis',
  area: 'quarto',
  footprint: { width: 1, depth: 1 },
  fitsOnTop: true,
};
const VASO_FLORES: Kind = {
  slug: 'vaso-flores',
  name: 'Vaso de flores',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  fitsOnTop: true,
};
const LIVROS: Kind = {
  slug: 'livros',
  name: 'Livros',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 1, depth: 1 },
  fitsOnTop: true,
};
const FRUTEIRA: Kind = {
  slug: 'fruteira',
  name: 'Fruteira',
  category: 'moveis',
  area: 'cozinha',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  fitsOnTop: true,
};
const QUADRO: Kind = {
  slug: 'quadro',
  name: 'Quadro',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  layer: 'wall',
};
const RELOGIO: Kind = {
  slug: 'relogio',
  name: 'Relógio',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  layer: 'wall',
};
/** Fica num vão de porta e abre quando o avatar passa (ver docs/GDD.md). */
const PORTA: Kind = {
  slug: 'porta',
  name: 'Porta',
  category: 'estrutura',
  area: 'sala',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  layer: 'wall',
  mount: 'opening',
};
/** Só vai nas paredes de fora (ver docs/GDD.md). */
const JANELA: Kind = {
  slug: 'janela',
  name: 'Janela',
  category: 'estrutura',
  area: 'sala',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  layer: 'wall',
  mount: 'outer',
};
const AR_CONDICIONADO: Kind = {
  slug: 'ar-condicionado',
  name: 'Ar-condicionado',
  category: 'maquinas',
  area: 'quarto',
  footprint: { width: 1, depth: 1 },
};
const VENTILADOR: Kind = {
  slug: 'ventilador',
  name: 'Ventilador',
  category: 'maquinas',
  area: 'quarto',
  footprint: { width: 1, depth: 1 },
};
/** Do 1 ao 4 vai em cima de um tampo; o 5 é a torre quente, no chão (ver os níveis). */
const MICRO_ONDAS: Kind = {
  slug: 'micro-ondas',
  name: 'Micro-ondas',
  category: 'maquinas',
  area: 'cozinha',
  footprint: { width: 1, depth: 1 },
  fitsOnTop: true,
};
const BALCAO: Kind = {
  slug: 'balcao',
  name: 'Balcão',
  category: 'moveis',
  area: 'cozinha',
  footprint: { width: 1, depth: 1 },
  hasTop: true,
};
const MAQUINA_LAVAR: Kind = {
  slug: 'maquina-lavar',
  name: 'Máquina de lavar',
  category: 'maquinas',
  area: 'servico',
  footprint: { width: 1, depth: 1 },
};
const TANQUE: Kind = {
  slug: 'tanque',
  name: 'Tanque',
  category: 'estrutura',
  area: 'servico',
  footprint: { width: 1, depth: 1 },
};
const MESA: Kind = {
  slug: 'mesa',
  name: 'Mesa',
  category: 'moveis',
  area: 'cozinha',
  footprint: { width: 1, depth: 1 },
  directions: 2,
  hasTop: true,
};
const CADEIRA: Kind = {
  slug: 'cadeira',
  name: 'Cadeira',
  category: 'moveis',
  area: 'cozinha',
  footprint: { width: 1, depth: 1 },
  seat: true,
};
const ESTANTE: Kind = {
  slug: 'estante',
  name: 'Estante',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 2, depth: 1 },
};
/** As TVs de tubo e a de 32" ocupam 1 tile (ver os níveis); as maiores, 2. */
const TV: Kind = {
  slug: 'tv',
  name: 'Televisão',
  category: 'maquinas',
  area: 'sala',
  footprint: { width: 2, depth: 1 },
  fitsOnTop: true,
};
const RACK: Kind = {
  slug: 'rack',
  name: 'Rack',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 2, depth: 1 },
  hasTop: true,
};
const TAPETE: Kind = {
  slug: 'tapete',
  name: 'Tapete',
  category: 'moveis',
  area: 'sala',
  footprint: { width: 2, depth: 3 },
  directions: 2,
  layer: 'floor',
};
const VASO: Kind = {
  slug: 'vaso',
  name: 'Vaso sanitário',
  category: 'estrutura',
  area: 'banheiro',
  footprint: { width: 1, depth: 1 },
};
const LAVATORIO: Kind = {
  slug: 'lavatorio',
  name: 'Pia do banheiro',
  category: 'estrutura',
  area: 'banheiro',
  footprint: { width: 1, depth: 1 },
};
const CHUVEIRO: Kind = {
  slug: 'chuveiro',
  name: 'Chuveiro',
  category: 'estrutura',
  area: 'banheiro',
  footprint: { width: 1, depth: 1 },
};

const ONE_TILE: LevelOptions = { footprint: { width: 1, depth: 1 } };
/** Quadro largo: 2 tiles de parede. */
const WIDE: LevelOptions = { footprint: { width: 2, depth: 1 } };

/** O que um nível pode ter diferente do tipo. */
type LevelOptions = Partial<Pick<FurnitureType, 'footprint' | 'fitsOnTop'>>;

/** Um nível: estrelas, preço, descrição e o que ele tem diferente do tipo. */
type Level = readonly [stars: Stars, price: number, description: string, options?: LevelOptions];

/** Os níveis de um tipo de item feitos por um fabricante, do pior para o melhor. */
function line(manufacturer: number, kind: Kind, levels: readonly Level[]): FurnitureType[] {
  const {
    slug,
    directions = 4,
    layer = 'object',
    mount = 'wall',
    hasTop = false,
    fitsOnTop = false,
    seat = false,
    bed = false,
    ...common
  } = kind;
  return levels.map(([stars, price, description, options]) => ({
    ...common,
    id: `${slug}-f${manufacturer}-${stars}`,
    description,
    stars,
    manufacturer,
    price,
    directions,
    layer,
    mount,
    hasTop,
    fitsOnTop,
    seat,
    bed,
    ...options,
  }));
}

/** Catálogo. Cada item tem a arte em `apps/client/src/furniture/<id>.json`. */
export const FURNITURE_TYPES: Readonly<Record<string, FurnitureType>> = Object.fromEntries(
  [
    // Fabricante 1: região 1 (Vila das Kitnets).
    ...line(1, CAMA, [
      [
        1,
        80,
        'Colchão de solteiro velho, fino e remendado, direto no chão, com travesseiro murcho',
      ],
      [
        2,
        300,
        'Cama de solteiro simples, estrado baixo de madeira, colchão fino de espuma e coberta',
      ],
      [
        3,
        600,
        'Cama de solteiro de madeira com cabeceira, colchão de espuma firme, lençol e coberta',
      ],
      [
        4,
        1400,
        'Cama box de solteiro, colchão de molas, cabeceira estofada com botões, edredom e manta',
      ],
      [
        5,
        2800,
        'Cama box de solteiro de couro, colchão de molas ensacadas, cabeceira alta estofada, edredom e almofadas',
      ],
    ]),
    ...line(1, GUARDA_ROUPA, [
      [1, 120, 'Guarda-roupa de TNT com armação de cano, tecido desbotado e zíper que emperra'],
      [
        2,
        450,
        'Guarda-roupa de MDP branco de 2 portas, puxadores de plástico e uma porta que não fecha direito',
      ],
      [3, 1100, 'Guarda-roupa de madeira com 3 portas, 2 gavetas e puxadores de metal'],
      [
        4,
        2400,
        'Guarda-roupa de portas de correr, uma delas de espelho, com trilho e perfis de alumínio',
      ],
      [
        5,
        4800,
        'Guarda-roupa de madeira maciça escura, 4 portas almofadadas, gaveteiro, maleiro e puxadores de couro',
      ],
    ]),
    ...line(1, COMODA, [
      [
        1,
        50,
        'Gaveteiro de plástico com 4 gavetas coloridas e rodinhas, uma delas emperrada meio aberta',
      ],
      [2, 250, 'Cômoda de MDP branca com 3 gavetas e puxadores de plástico'],
      [
        3,
        550,
        'Cômoda de madeira de pinus com 4 gavetas, puxadores de metal e toalhinha de crochê',
      ],
      [4, 1250, 'Cômoda laqueada cinza com 6 gavetas, puxador cava e pés palito'],
      [
        5,
        3100,
        'Cômoda de madeira maciça escura entalhada, tampo de mármore, puxadores dourados e espelho',
      ],
    ]),
    ...line(1, MESA_CABECEIRA, [
      [1, 25, 'Caixote de feira virado de lado, com um livro dentro'],
      [2, 120, 'Mesa de cabeceira de MDP branca com gaveta e nicho com livros'],
      [3, 300, 'Mesa de cabeceira de pinus com 2 gavetas, pés torneados e toalhinha de crochê'],
      [4, 700, 'Mesa de cabeceira laqueada cinza com pés palito, gaveta com puxador cava e nicho'],
      [
        5,
        1600,
        'Mesa de cabeceira de madeira maciça entalhada, tampo de mármore e puxadores dourados',
      ],
    ]),
    ...line(1, ABAJUR, [
      [
        1,
        15,
        'Abajur velho de cúpula de pano amarelada e torta, com o fio emendado com fita isolante',
      ],
      [2, 60, 'Abajur de base de cerâmica branca e cúpula de tecido bege'],
      [3, 150, 'Abajur de madeira torneada com cúpula de linho cru'],
      [4, 350, 'Luminária de LED cilíndrica branca, de luz quente e toque para acender'],
      [5, 1200, 'Abajur de cristal com base dourada e cúpula de seda'],
    ]),
    ...line(1, PLANTA, [
      [1, 10, 'Espada-de-são-jorge numa lata de leite em pó'],
      [2, 40, 'Samambaia num vaso de plástico marrom com pratinho'],
      [3, 120, 'Costela-de-adão num vaso de barro'],
      [4, 250, 'Suculentas variadas num vaso quadrado de cimento'],
      [5, 600, 'Orquídea branca num cachepô de cerâmica esmaltada'],
    ]),
    ...line(1, PORTA_RETRATO, [
      [1, 5, 'Foto 10×15 numa moldura de plástico azul com o vidro rachado'],
      [2, 30, 'Porta-retrato de madeira clara com foto da família na praia'],
      [3, 90, 'Porta-retrato duplo de madeira escura, com a criança e o cachorro'],
      [4, 300, 'Porta-retrato digital de 7 polegadas, que troca as fotos sozinho'],
      [5, 800, 'Porta-retrato de prata trabalhada com foto de casamento em preto e branco'],
    ]),
    ...line(1, VASO_FLORES, [
      [1, 5, 'Garrafa PET cortada com flores de plástico desbotadas'],
      [2, 35, 'Pote de vidro com margaridas'],
      [3, 100, 'Jarra de barro com girassóis'],
      [4, 280, 'Vaso alto de cerâmica branca com copos-de-leite'],
      [5, 700, 'Vaso de porcelana pintada à mão com buquê de rosas vermelhas'],
    ]),
    ...line(1, LIVROS, [
      [1, 5, 'Pilha de revistas velhas e gibis amarrados com barbante'],
      [2, 25, 'Pilha de livros didáticos usados, um com a capa rasgada'],
      [3, 80, 'Livros de pé de cores variadas, entre dois apoios de madeira'],
      [4, 220, 'Coleção de capa dura azul e preta, entre apoios de metal'],
      [5, 900, 'Enciclopédia de capa de couro com filetes dourados, entre apoios de mármore'],
    ]),
    ...line(1, QUADRO, [
      [1, 5, 'Pôster de show desbotado, preso com fita crepe e com a ponta dobrada'],
      [2, 40, 'Quadro de feira com cachoeira e moldura de plástico dourado'],
      [3, 150, 'Tela grande sem moldura com pintura abstrata colorida', WIDE],
      [4, 400, 'Três telas lado a lado com o pôr do sol na praia', WIDE],
      [
        5,
        1500,
        'Pintura a óleo de paisagem, com moldura dourada trabalhada e luz de galeria',
        WIDE,
      ],
    ]),
    ...line(1, RELOGIO, [
      [1, 10, 'Relógio de plástico de brinde do mercadinho, com propaganda no mostrador'],
      [2, 50, 'Relógio redondo de madeira com marcas grandes nas horas'],
      [3, 180, 'Relógio cuco de madeira entalhada, com passarinho, pêndulo e pinhas penduradas'],
      [4, 420, 'Relógio de sol com raios de metal dourado, estilo anos 60'],
      [5, 1300, 'Relógio de pêndulo antigo de madeira nobre, com porta de vidro e pêndulo dourado'],
    ]),
    ...line(1, PORTA, [
      [1, 120, 'Porta de compensado descascada, com trinco de ferrolho e marcas de chute'],
      [2, 300, 'Porta lisa de madeira pintada de branco, com maçaneta redonda'],
      [3, 650, 'Porta de madeira almofadada envernizada, com maçaneta de alavanca'],
      [4, 1400, 'Porta de madeira maciça com faixa de vidro canelado e fechadura dourada'],
      [5, 3200, 'Porta de madeira nobre ripada, com puxador comprido de inox e fechadura digital'],
    ]),
    ...line(1, JANELA, [
      [1, 150, 'Basculante de ferro enferrujado, com um vidro quebrado tampado com papelão'],
      [2, 350, 'Janela de madeira de duas folhas, com vidros quadriculados e tramela'],
      [3, 800, 'Janela de alumínio de correr, com duas folhas de vidro e grade de ferro', WIDE],
      [4, 1800, 'Janela de correr com veneziana branca e cortina de linho', WIDE],
      [
        5,
        4000,
        'Janela ampla de madeira nobre, com bandeira, vidro inteiriço e cortina de linho',
        WIDE,
      ],
    ]),
    ...line(1, AR_CONDICIONADO, [
      [
        1,
        100,
        'Ar de janela velho e amarelado, apoiado num caixote, com fita crepe e um pote de sorvete pegando a água',
      ],
      [
        2,
        700,
        'Ar de janela branco de 7.500 BTUs num suporte de ferro, com grade e botões de girar',
      ],
      [
        3,
        1600,
        'Ar-condicionado portátil branco com rodinhas, painel digital e mangueira de saída',
      ],
      [4, 3500, 'Ar-condicionado de torre branco e inverter, com aletas e painel digital'],
      [5, 8000, 'Ar-condicionado de torre preto, com luz de LED azul, purificador de ar e Wi-Fi'],
    ]),
    ...line(1, VENTILADOR, [
      [
        1,
        30,
        'Ventilador de mesa velho num banquinho de plástico, com a grade amarrada com arame e uma pá quebrada',
      ],
      [2, 150, 'Ventilador de coluna branco de 6 pás, com 3 velocidades'],
      [
        3,
        300,
        'Ventilador de coluna preto de 40 cm, oscilante, com grade cromada, pás transparentes e timer',
      ],
      [
        4,
        700,
        'Ventilador de coluna retrô de metal verde-menta, com grade cromada e botões de tecla',
      ],
      [5, 2800, 'Ventilador sem pás, de anel, com purificador de ar, controle remoto e Wi-Fi'],
    ]),
    ...line(1, GELADEIRA, [
      [1, 200, 'Frigobar velho, encardido e com ferrugem, gela pouco e faz barulho a noite toda'],
      [2, 900, 'Geladeira simples de 1 porta, branca, com congelador pequeno e degelo manual'],
      [3, 1900, 'Geladeira duplex branca, frost free, com freezer em cima e porta separada'],
      [4, 3800, 'Geladeira inverse inox frost free, freezer em gaveta embaixo e painel digital'],
      [
        5,
        7000,
        'Geladeira side by side em inox escuro, frost free, 2 portas lado a lado e água gelada na porta',
      ],
    ]),
    ...line(1, FOGAO, [
      [1, 70, 'Fogareiro de 2 bocas em cima de um caixote, ligado no botijão por mangueira solta'],
      [2, 400, 'Fogão simples de 4 bocas, branco, acendimento no fósforo e forno sem visor'],
      [3, 900, 'Fogão com tampa de vidro, 4 bocas, acendimento automático e forno com visor'],
      [
        4,
        1800,
        'Fogão inox de 5 bocas, grade de ferro, boca tripla chama, tampa de vidro e forno grande',
      ],
      [
        5,
        3900,
        'Fogão de indução, mesa de vidro, painel de toque e forno elétrico: aquece rápido e sem gás',
      ],
    ]),
    ...line(1, MICRO_ONDAS, [
      [1, 30, 'Micro-ondas velho e amarelado, de botão de girar, com a porta presa com fita'],
      [2, 250, 'Micro-ondas branco de 20 litros com painel de botões'],
      [3, 550, 'Micro-ondas de inox espelhado de 30 litros, com painel digital'],
      [4, 1100, 'Micro-ondas preto com grill e painel touch'],
      [
        5,
        4500,
        'Torre quente de madeira escura com micro-ondas e forno elétrico de embutir em inox',
        { fitsOnTop: false },
      ],
    ]),
    ...line(1, BALCAO, [
      [1, 10, 'Banquinho de plástico vermelho fazendo as vezes de balcão'],
      [2, 100, 'Mesinha de apoio de madeira com toalha xadrez'],
      [3, 250, 'Balcão de madeira com gaveta e 2 portas'],
      [4, 400, 'Balcão cinza com nichos e pratos guardados'],
      [5, 1200, 'Balcão de madeira escura com tampo de quartzo branco e 3 gavetas'],
    ]),
    ...line(1, MAQUINA_LAVAR, [
      [
        1,
        150,
        'Tanquinho de plástico que só bate a roupa, com a tampa rachada e a mangueira solta no chão',
      ],
      [2, 1100, 'Lavadora automática de 8 kg, branca, de abertura em cima e painel de botões'],
      [
        3,
        2000,
        'Lavadora de 12 kg de abertura em cima, tampa de vidro, painel digital e cesto de inox',
      ],
      [
        4,
        3500,
        'Lava e seca de 11 kg de abertura frontal, cinza grafite, porta de vidro e painel digital',
      ],
      [
        5,
        8000,
        'Torre de lavadora e secadora de abertura frontal em inox, com painel touch e Wi-Fi',
      ],
    ]),
    ...line(1, TANQUE, [
      [
        1,
        60,
        'Tanque de cimento rachado, com esfregador, torneira de plástico pingando e um balde embaixo',
      ],
      [
        2,
        300,
        'Tanque de plástico branco com coluna, esfregador, torneira de metal e sabão em barra',
      ],
      [3, 700, 'Tanque de mármore sintético com gabinete de aço branco de 2 portas e amaciante'],
      [4, 1500, 'Tanque de inox com gabinete grafite, torneira alta e dispenser de sabão líquido'],
      [
        5,
        3200,
        'Bancada de lavanderia de quartzo com cuba de inox, ducha extensível preta e cesto de roupa embutido',
      ],
    ]),
    ...line(1, PIA, [
      [
        1,
        100,
        'Pia de mármore sintético rachada, sem gabinete, com cortina de pano embaixo e torneira pingando',
      ],
      [2, 600, 'Pia de inox com gabinete de aço branco, 2 portas, gaveta e torneira simples'],
      [
        3,
        1300,
        'Pia de granito cinza com cuba de inox, gabinete de madeira com gavetas e escorredor de louça',
      ],
      [
        4,
        2800,
        'Pia de granito preto com cuba funda de inox, torneira gourmet e gabinete cinza com puxador perfil',
      ],
      [
        5,
        5500,
        'Pia de quartzo branco com cuba dupla de inox, torneira gourmet e gabinete de madeira maciça escura',
      ],
    ]),
    ...line(1, FRUTEIRA, [
      [1, 10, 'Bacia de plástico azul com bananas passadas'],
      [2, 40, 'Cesta de arame com laranjas e banana'],
      [3, 110, 'Fruteira de madeira com maçãs, banana e uvas'],
      [4, 260, 'Fruteira de metal de dois andares, com frutas nos dois'],
      [5, 650, 'Fruteira de cristal com pé, com abacaxi, uvas e manga'],
    ]),
    ...line(1, MESA, [
      [1, 60, 'Mesa de plástico de bar, branca encardida, com marca de copo e um pé rachado'],
      [2, 250, 'Mesa de cozinha de fórmica, pés de ferro, tampo vermelho e borda de alumínio'],
      [3, 500, 'Mesa de madeira de pinus, tampo envernizado e toalhinha de crochê no centro'],
      [4, 1150, 'Mesa de jantar com tampo de vidro temperado e base de aço escovado'],
      [5, 2300, 'Mesa de madeira maciça escura, tampo grosso encerado e caminho de mesa'],
    ]),
    ...line(1, CADEIRA, [
      [1, 25, 'Cadeira de plástico de bar, branca encardida, que balança quando a pessoa senta'],
      [2, 90, 'Cadeira de ferro com assento e encosto de vinil vermelho, do conjunto de fórmica'],
      [3, 180, 'Cadeira de madeira de pinus com encosto de ripas e assento reto'],
      [4, 450, 'Cadeira estofada em tecido cinza, pés de madeira clara e encosto alto'],
      [
        5,
        900,
        'Cadeira de madeira maciça escura estofada em couro caramelo, com botões no encosto',
      ],
    ]),
    ...line(1, SOFA, [
      [
        1,
        150,
        'Sofá velho de courino marrom, descascando, com espuma aparecendo e um assento afundado',
      ],
      [2, 700, 'Sofá de 2 lugares em tecido verde, braços retos, encosto fixo e pés de plástico'],
      [3, 1500, 'Sofá de 2 lugares em tecido azul, almofadas de encosto soltas e pés de madeira'],
      [
        4,
        3200,
        'Sofá retrátil e reclinável em suede cinza, assento fundo e encosto alto com pillow top',
      ],
      [
        5,
        6500,
        'Sofá de couro caramelo com base de madeira maciça, capitonê no encosto e manta de lã',
      ],
    ]),
    ...line(1, ESTANTE, [
      [
        1,
        50,
        'Estante de aço cinza enferrujada, com caixas de papelão, caixa de ferramentas e latas de tinta',
      ],
      [2, 300, 'Estante de MDP amadeirada com 2 vãos, livros, porta-retrato, troféu e um vasinho'],
      [
        3,
        700,
        'Estante de nichos branca, com cestos de tecido coloridos, livros, caixa de som e plantas',
      ],
      [
        4,
        1600,
        'Estante industrial de ferro preto e madeira, com discos de vinil, toca-discos, globo e planta pendente',
      ],
      [
        5,
        4200,
        'Estante de madeira maciça escura com portas de vidro, luz de LED e livros encadernados',
      ],
    ]),
    ...line(1, TV, [
      [1, 40, 'TV de tubo de 14 polegadas, chiando, com antena de palha de aço', ONE_TILE],
      [2, 250, 'TV de tubo de 29 polegadas, de tela plana', ONE_TILE],
      [3, 750, 'TV LCD de 32 polegadas no pé', ONE_TILE],
      [4, 2300, 'Smart TV LED de 50 polegadas nos pés, com barra de som'],
      [5, 5500, 'Smart TV OLED de 65 polegadas num pedestal de metal, com barra de som'],
    ]),
    ...line(1, RACK, [
      [1, 20, 'Tábua de madeira apoiada em duas pilhas de tijolos'],
      [2, 150, 'Rack de MDP com 3 vãos, 2 portas e aparelho de DVD'],
      [3, 350, 'Rack baixo de madeira com 2 portas e pés'],
      [4, 700, 'Rack branco com nichos, gavetas, videogame e filmes'],
      [5, 2000, 'Painel de madeira ripada com rack suspenso e fita de LED'],
    ]),
    ...line(1, TAPETE, [
      [1, 40, 'Tapete de retalhos desbotado, com a ponta desfiada e uma mancha de café'],
      [2, 200, 'Tapete felpudo cinza, macio, que solta pelo'],
      [3, 450, 'Tapete geométrico de losangos em bege e terracota'],
      [4, 1100, 'Tapete de sisal natural com borda de couro'],
      [5, 4000, 'Tapete persa de seda feito à mão, com medalhão dourado e franjas'],
    ]),
    ...line(1, VASO, [
      [
        1,
        80,
        'Vaso sem tampa, encardido, com caixa de descarga de plástico alta na parede e cordinha',
      ],
      [2, 350, 'Vaso branco com caixa acoplada e assento de plástico simples'],
      [3, 700, 'Vaso com caixa acoplada de duplo acionamento, capa felpuda azul na tampa e tapete'],
      [
        4,
        1500,
        'Vaso compacto de linhas retas, tampa com fechamento suave e ducha higiênica cromada',
      ],
      [
        5,
        3500,
        'Vaso suspenso com caixa embutida numa parede de pedra e placa de acionamento cromada',
      ],
    ]),
    ...line(1, LAVATORIO, [
      [
        1,
        60,
        'Lavatório lascado preso na parede, sem coluna, com sifão aparente e torneira de plástico',
      ],
      [2, 250, 'Lavatório de louça com coluna e torneira de metal simples'],
      [3, 600, 'Gabinete de MDF branco com 2 portas, cuba de louça embutida e torneira cromada'],
      [4, 1400, 'Gabinete suspenso cinza, bancada de granito preto, cuba de apoio e torneira alta'],
      [
        5,
        3000,
        'Bancada de madeira maciça escura com cuba de mármore esculpida, torneira alta e toalha',
      ],
    ]),
    ...line(1, CHUVEIRO, [
      [
        1,
        40,
        'Chuveiro elétrico velho num cano aparente, fiação exposta, azulejo encardido e cimento',
      ],
      [2, 250, 'Chuveiro elétrico simples, azulejo branco e cortina de plástico estampada'],
      [3, 900, 'Box de vidro temperado, chuveiro elétrico de 4 temperaturas e piso antiderrapante'],
      [
        4,
        2200,
        'Box de vidro, chuveiro a gás com ducha redonda cromada, misturador e nicho na parede',
      ],
      [
        5,
        5000,
        'Box de vidro alto, ducha de teto tipo chuva, ducha de mão, parede de pedra e deck',
      ],
    ]),
  ].map((type) => [type.id, type]),
);

export function furnitureType(id: string): FurnitureType {
  const type = FURNITURE_TYPES[id];
  if (!type) throw new Error(`Móvel desconhecido: ${id}`);
  return type;
}

/** Tiles ocupados na direção dada: as direções 1 e 3 trocam os eixos. */
export function rotatedFootprint(footprint: Footprint, direction: Direction): Footprint {
  return direction % 2 === 0 ? footprint : { width: footprint.depth, depth: footprint.width };
}

/** A direção vale para o tipo? (2 e 3 só para quem tem desenho de costas.) */
export function isDirection(type: FurnitureType, value: unknown): value is Direction {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < type.directions;
}

/** As outras direções do tipo, na ordem do Girar (90° por vez) a partir da atual. */
export function nextDirections(type: FurnitureType, direction: Direction): Direction[] {
  const next: Direction[] = [];
  for (let step = 1; step < type.directions; step++) {
    next.push(((direction + step) % type.directions) as Direction);
  }
  return next;
}

/** Footprint do móvel colocado, já girado. */
export function placedFootprint(placed: PlacedFurniture): Footprint {
  return rotatedFootprint(furnitureType(placed.type).footprint, placed.direction);
}

/** O móvel fica no piso (tapete): não bloqueia o avatar nem os objetos. */
export function isFloorItem(placed: PlacedFurniture): boolean {
  return furnitureType(placed.type).layer === 'floor';
}

/** O item fica pendurado na parede (quadro): não ocupa o piso. */
export function isWallItem(placed: PlacedFurniture): boolean {
  return furnitureType(placed.type).layer === 'wall';
}

/** O item é uma porta: fica num vão e abre quando o avatar passa. */
export function isDoor(placed: PlacedFurniture): boolean {
  const { layer, mount } = furnitureType(placed.type);
  return layer === 'wall' && mount === 'opening';
}

/** Todos os tiles que o móvel colocado ocupa. */
export function occupiedTiles(placed: PlacedFurniture): Tile[] {
  const { width, depth } = placedFootprint(placed);
  const tiles: Tile[] = [];
  for (let dy = 0; dy < depth; dy++) {
    for (let dx = 0; dx < width; dx++) tiles.push({ x: placed.x + dx, y: placed.y + dy });
  }
  return tiles;
}

/**
 * Texto sem acento, sem hífen e em minúsculas, para comparar na busca:
 * "microondas" acha "micro-ondas" e "guarda roupa" acha "guarda-roupa".
 */
function plain(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/-/g, '')
    .toLowerCase();
}

/**
 * Plural simples para singular: "fogoes" → "fogao", "ventiladores" →
 * "ventilador", "girassois" → "girassol", "camas" → "cama".
 */
function singular(word: string): string {
  if (/[ao]es$/.test(word)) return `${word.slice(0, -3)}ao`;
  if (word.length > 4 && /[oea]is$/.test(word)) return `${word.slice(0, -2)}l`;
  if (/[rz]es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1);
  return word;
}

/**
 * O item aparece na busca? Cada palavra tem que estar no nome, na descrição,
 * na categoria ou no local, sem ligar para acento, maiúscula ou plural. As
 * de até 2 letras ("ar", "tv") só contam no começo de uma palavra: "ar de
 * janela" não acha a janela da Sala de estar.
 */
export function matchesSearch(type: FurnitureType, query: string): boolean {
  const words = [type.name, type.description, CATEGORY_NAMES[type.category], AREA_NAMES[type.area]]
    .join(' ')
    .split(/\s+/);
  // O texto e o texto no singular, parte por parte das palavras com hífen:
  // "girassóis" também vira "girassol" e "copos-de-leite", "copodeleite".
  const text = [
    ...words.map(plain),
    ...words.map((w) =>
      w
        .split('-')
        .map((part) => singular(plain(part).replace(/[^\p{L}\p{N}]/gu, '')))
        .join(''),
    ),
  ].join(' ');
  const has = (word: string) =>
    word.length > 2 ? text.includes(word) : ` ${text}`.includes(` ${word}`);
  return plain(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => has(word) || has(singular(word)));
}

/**
 * Quanto a busca bate com o nome genérico do item, para a loja ordenar: 0 é
 * o nome igual ("porta" acha a Porta), 1 o nome com a busca dentro (o
 * Porta-retrato), 2 o resto (o guarda-roupa de 2 portas, pela descrição).
 */
export function searchRank(type: FurnitureType, query: string): 0 | 1 | 2 {
  const name = plain(type.name);
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return 2;
  const joined = words.join(' ');
  if (name === joined || name === words.map(singular).join(' ')) return 0;
  return words.every((word) => name.includes(word) || name.includes(singular(word))) ? 1 : 2;
}
