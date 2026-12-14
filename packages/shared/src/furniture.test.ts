import { describe, expect, it } from 'vitest';
import {
  AREA_NAMES,
  CATEGORY_NAMES,
  FURNITURE_TYPES,
  furnitureType,
  searchRank,
  matchesSearch,
  occupiedTiles,
  isDirection,
  nextDirections,
  rotatedFootprint,
  type FurnitureType,
  type PlacedFurniture,
} from './furniture';

describe('móveis', () => {
  it('acha o tipo no catálogo e recusa id desconhecido', () => {
    expect(furnitureType('cama-f1-3').footprint).toEqual({ width: 1, depth: 2 });
    expect(() => furnitureType('nave-espacial')).toThrow();
  });

  it('cada tipo tem os níveis de 1 a 5 estrelas por fabricante, um item por nível', () => {
    const types = Object.values(FURNITURE_TYPES);
    const lines = new Set(types.map((t) => `${t.name}/${t.manufacturer}`));
    for (const key of lines) {
      const levels = types.filter((t) => `${t.name}/${t.manufacturer}` === key);
      expect(levels.map((t) => t.stars).sort()).toEqual([1, 2, 3, 4, 5]);
    }
    for (const [id, type] of Object.entries(FURNITURE_TYPES)) {
      expect(type.id).toBe(id);
      expect(id).toMatch(new RegExp(`^[a-z-]+-f${type.manufacturer}-${type.stars}$`));
    }
    const fridge = furnitureType('geladeira-f1-1');
    expect([fridge.name, fridge.category, fridge.area, fridge.manufacturer]).toEqual([
      'Geladeira',
      'maquinas',
      'cozinha',
      1,
    ]);
  });

  it('todo item tem descrição própria, categoria e local conhecidos', () => {
    const types = Object.values(FURNITURE_TYPES);
    for (const type of types) {
      expect(type.description.length).toBeGreaterThan(type.name.length);
      expect(CATEGORY_NAMES[type.category]).toBeDefined();
      expect(AREA_NAMES[type.area]).toBeDefined();
    }
    expect(new Set(types.map((t) => t.description)).size).toBe(types.length);
  });

  it('um nível pode ser diferente do tipo: tiles e se sobe num tampo', () => {
    const tiles = [1, 2, 3, 4, 5].map((s) => furnitureType(`tv-f1-${s}`).footprint.width);
    expect(tiles).toEqual([1, 1, 1, 2, 2]);
    expect(furnitureType('tv-f1-1').footprint).toEqual({ width: 1, depth: 1 });
    expect(furnitureType('rack-f1-1')).toMatchObject({ hasTop: true, fitsOnTop: false });
    expect(furnitureType('tv-f1-5')).toMatchObject({ hasTop: false, fitsOnTop: true });
    // O micro-ondas sobe no balcão; a torre quente (5) é um móvel só, no chão.
    const microwaves = [1, 2, 3, 4, 5].map((s) => furnitureType(`micro-ondas-f1-${s}`).fitsOnTop);
    expect(microwaves).toEqual([true, true, true, true, false]);
    expect(furnitureType('balcao-f1-1').hasTop).toBe(true);
  });

  it('item pequeno não tem tampo (só um andar) e nunca é do piso', () => {
    const types = Object.values(FURNITURE_TYPES);
    const names = (pick: (t: FurnitureType) => boolean) => [
      ...new Set(types.filter(pick).map((t) => t.name)),
    ];
    expect(names((t) => t.hasTop)).toEqual([
      'Cômoda',
      'Mesa de cabeceira',
      'Balcão',
      'Mesa',
      'Rack',
    ]);
    expect(names((t) => t.fitsOnTop)).toEqual([
      'Abajur',
      'Planta',
      'Porta-retrato',
      'Vaso de flores',
      'Livros',
      'Micro-ondas',
      'Fruteira',
      'Televisão',
    ]);
    for (const t of types) {
      if (t.fitsOnTop) expect([t.hasTop, t.layer]).toEqual([false, 'object']);
      if (t.hasTop) expect(t.layer).toBe('object');
    }
  });

  it('dá para sentar na cadeira e no sofá, que giram nas 4 direções', () => {
    const seats = Object.values(FURNITURE_TYPES).filter((t) => t.seat);
    expect([...new Set(seats.map((t) => t.name))]).toEqual(['Cadeira', 'Sofá']);
    for (const t of seats) expect([t.layer, t.directions, t.hasTop]).toEqual(['object', 4, false]);
  });

  it('busca pelo nome genérico, descrição, categoria ou local', () => {
    const search = (query: string) =>
      Object.values(FURNITURE_TYPES)
        .filter((type) => matchesSearch(type, query))
        .map((type) => type.id);
    const stoves = ['fogao-f1-1', 'fogao-f1-2', 'fogao-f1-3', 'fogao-f1-4', 'fogao-f1-5'];
    // Sem ligar para acento, maiúscula ou plural.
    expect(search('fogão')).toEqual(stoves);
    expect(search('FOGAO')).toEqual(stoves);
    expect(search('fogões')).toEqual(stoves);
    expect(search('colchão')).toEqual([
      'cama-f1-1',
      'cama-f1-2',
      'cama-f1-3',
      'cama-f1-4',
      'cama-f1-5',
    ]);
    expect(search('cama box')).toEqual(['cama-f1-4', 'cama-f1-5']);
    expect(search('frigobar')).toEqual(['geladeira-f1-1']);
    expect(search('cozinha')).toHaveLength(40);
    expect(search('estrutura')).toHaveLength(35);
    expect(search('banheiro')).toHaveLength(15);
    // "tv" e "televisão" acham as 5 TVs.
    const tvs = [1, 2, 3, 4, 5].map((s) => `tv-f1-${s}`);
    expect(search('TV')).toEqual(tvs);
    expect(search('televisões')).toEqual(tvs);
    expect(search('gaveteiro de plástico')).toEqual(['comoda-f1-1']);
    // "portas" acha a porta pelo nome; o porta-retrato e o guarda-roupa de portas, depois.
    expect(searchRank(furnitureType('porta-f1-1'), 'Portas')).toBe(0);
    expect(searchRank(furnitureType('porta-retrato-f1-1'), 'porta')).toBe(1);
    expect(searchRank(furnitureType('guarda-roupa-f1-2'), 'porta')).toBe(2);
    expect(searchRank(furnitureType('porta-f1-1'), '')).toBe(2);
    expect(search('estantes')).toEqual([1, 2, 3, 4, 5].map((s) => `estante-f1-${s}`));
    expect(search('discos de vinil')).toEqual(['estante-f1-4']);
    // O vaso ★★★ tem tapete na descrição.
    const rugs = [1, 2, 3, 4, 5].map((s) => `tapete-f1-${s}`);
    expect(search('tapetes')).toEqual([...rugs, 'vaso-f1-3']);
    expect(search('tapete persa')).toEqual(['tapete-f1-5']);
    expect(search('cômodas')).toEqual([1, 2, 3, 4, 5].map((s) => `comoda-f1-${s}`));
    const washers = [1, 2, 3, 4, 5].map((s) => `maquina-lavar-f1-${s}`);
    const tanks = [1, 2, 3, 4, 5].map((s) => `tanque-f1-${s}`);
    expect(search('área de serviço')).toEqual([...washers, ...tanks]);
    expect(search('tanques')).toEqual(tanks);
    expect(search('tanque de cimento')).toEqual(['tanque-f1-1']);
    expect(search('lavadoras')).toEqual([2, 3, 5].map((s) => `maquina-lavar-f1-${s}`));
    expect(search('tanquinho')).toEqual(['maquina-lavar-f1-1']);
    // "ar condicionado" com ou sem hífen; "ar de janela" só os 2 primeiros.
    const acs = [1, 2, 3, 4, 5].map((s) => `ar-condicionado-f1-${s}`);
    expect(search('ar condicionado')).toEqual(acs);
    expect(search('ar-condicionados')).toEqual(acs);
    expect(search('ar de janela')).toEqual(['ar-condicionado-f1-1', 'ar-condicionado-f1-2']);
    // Palavra curta só no começo: "ar" não acha "estar" (as janelas são da Sala de estar).
    expect(search('janelas')).toEqual([
      ...[1, 2, 3, 4, 5].map((s) => `janela-f1-${s}`),
      'ar-condicionado-f1-1',
      'ar-condicionado-f1-2',
    ]);
    expect(search('basculante')).toEqual(['janela-f1-1']);
    expect(search('pote de sorvete')).toEqual(['ar-condicionado-f1-1']);
    expect(search('ventiladores')).toEqual([1, 2, 3, 4, 5].map((s) => `ventilador-f1-${s}`));
    expect(search('ventilador de coluna')).toHaveLength(3);
    expect(search('purificador')).toEqual(['ar-condicionado-f1-5', 'ventilador-f1-5']);
    expect(search('mesa de cabeceira')).toEqual(
      [1, 2, 3, 4, 5].map((s) => `mesa-cabeceira-f1-${s}`),
    );
    const lamps = [1, 2, 3, 4, 5].map((s) => `abajur-f1-${s}`);
    expect(search('abajures')).toEqual(lamps);
    // As estantes ★★★ e ★★★★ têm plantas nos nichos.
    const plants = [1, 2, 3, 4, 5].map((s) => `planta-f1-${s}`);
    expect(search('plantas')).toEqual([...plants, 'estante-f1-3', 'estante-f1-4']);
    expect(search('orquídea')).toEqual(['planta-f1-5']);
    // O nome e a descrição contam juntos: "Vaso de flores" + "jarra de barro".
    expect(search('vaso de barro')).toEqual(['planta-f1-3', 'vaso-flores-f1-3']);
    // A estante ★★ tem um porta-retrato na prateleira.
    const frames = [1, 2, 3, 4, 5].map((s) => `porta-retrato-f1-${s}`);
    expect(search('porta-retratos')).toEqual([...frames, 'estante-f1-2']);
    expect(search('casamento')).toEqual(['porta-retrato-f1-5']);
    expect(search('foto digital')).toEqual(['porta-retrato-f1-4']);
    const vases = [1, 2, 3, 4, 5].map((s) => `vaso-flores-f1-${s}`);
    expect(search('vasos de flores')).toEqual(vases);
    expect(search('girassóis')).toEqual(['vaso-flores-f1-3']);
    // O plural do catálogo também conta: "girassóis" e "copos-de-leite".
    expect(search('girassol')).toEqual(['vaso-flores-f1-3']);
    expect(search('copo-de-leite')).toEqual(['vaso-flores-f1-4']);
    expect(search('fruteiras')).toEqual([1, 2, 3, 4, 5].map((s) => `fruteira-f1-${s}`));
    expect(search('abacaxi')).toEqual(['fruteira-f1-5']);
    const books = [1, 2, 3, 4, 5].map((s) => `livros-f1-${s}`);
    // Cabeceiras e estantes com livros desenhados também aparecem.
    expect(search('livros')).toEqual([
      'mesa-cabeceira-f1-1',
      'mesa-cabeceira-f1-2',
      ...books,
      'estante-f1-2',
      'estante-f1-3',
      'estante-f1-5',
    ]);
    expect(search('enciclopédia')).toEqual(['livros-f1-5']);
    expect(search('gibi')).toEqual(['livros-f1-1']);
    expect(search('bananas')).toEqual(['fruteira-f1-1', 'fruteira-f1-2', 'fruteira-f1-3']);
    expect(search('rosas vermelhas')).toEqual(['vaso-flores-f1-5']);
    expect(search('fita isolante')).toEqual(['abajur-f1-1']);
    expect(search('balcões')).toEqual([1, 2, 3, 4, 5].map((s) => `balcao-f1-${s}`));
    expect(search('torre quente')).toEqual(['micro-ondas-f1-5']);
    const racks = [1, 2, 3, 4, 5].map((s) => `rack-f1-${s}`);
    expect(search('racks')).toEqual(racks);
    expect(search('videogame')).toEqual(['rack-f1-4']);
    // "pia" acha as duas; "pia do banheiro", só a do banheiro.
    expect(search('pia')).toHaveLength(10);
    expect(search('pia do banheiro')).toEqual([1, 2, 3, 4, 5].map((s) => `lavatorio-f1-${s}`));
    // Categoria e descrição juntas: as máquinas que têm inox.
    expect(search('máquinas inox')).toEqual([
      'geladeira-f1-4',
      'geladeira-f1-5',
      'fogao-f1-4',
      'micro-ondas-f1-3',
      'micro-ondas-f1-5',
      'maquina-lavar-f1-3',
      'maquina-lavar-f1-5',
    ]);
    // Sem ligar para hífen.
    const microwaves = [1, 2, 3, 4, 5].map((s) => `micro-ondas-f1-${s}`);
    expect(search('micro-ondas')).toEqual(microwaves);
    expect(search('microondas')).toEqual(microwaves);
    expect(search('guarda roupa')).toEqual(search('guarda-roupa'));
    expect(search('guarda roupa')).toHaveLength(5);
    expect(search('  ')).toHaveLength(Object.keys(FURNITURE_TYPES).length);
    expect(search('nave espacial')).toEqual([]);
  });

  it('girar troca os eixos', () => {
    expect(rotatedFootprint({ width: 1, depth: 2 }, 0)).toEqual({ width: 1, depth: 2 });
    expect(rotatedFootprint({ width: 1, depth: 2 }, 1)).toEqual({ width: 2, depth: 1 });
    expect(rotatedFootprint({ width: 1, depth: 2 }, 2)).toEqual({ width: 1, depth: 2 });
    expect(rotatedFootprint({ width: 1, depth: 2 }, 3)).toEqual({ width: 2, depth: 1 });
  });

  it('girar passa pelas 4 direções, ou só 2 se o móvel não tem costas', () => {
    const bed = furnitureType('cama-f1-3');
    expect(bed.directions).toBe(4);
    expect(nextDirections(bed, 0)).toEqual([1, 2, 3]);
    expect(nextDirections(bed, 3)).toEqual([0, 1, 2]);
    expect(isDirection(bed, 3)).toBe(true);
    expect(isDirection(bed, 4)).toBe(false);
    expect(isDirection(bed, 1.5)).toBe(false);
    // A mesa é simétrica: sem desenho de costas, gira em 2 posições.
    expect(furnitureType('mesa-f1-3').directions).toBe(2);
    expect(furnitureType('cadeira-f1-3').directions).toBe(4);
    // O tapete também: é plano e o desenho é simétrico. E fica no piso.
    expect(furnitureType('tapete-f1-5').directions).toBe(2);
    expect(furnitureType('tapete-f1-5').layer).toBe('floor');
    // O quadro fica na parede: só de frente (a parede diz a direção), 1 ou 2 tiles de largura.
    const pictures = [1, 2, 3, 4, 5].map((s) => furnitureType(`quadro-f1-${s}`));
    expect(pictures.map((t) => [t.layer, t.directions, t.hasTop, t.fitsOnTop])).toEqual(
      Array(5).fill(['wall', 2, false, false]),
    );
    expect(pictures.map((t) => t.footprint.width)).toEqual([1, 1, 2, 2, 2]);
    // O relógio também, sempre de 1 tile.
    const clocks = [1, 2, 3, 4, 5].map((s) => furnitureType(`relogio-f1-${s}`));
    expect(clocks.map((t) => [t.layer, t.directions, t.footprint.width, t.fitsOnTop])).toEqual(
      Array(5).fill(['wall', 2, 1, false]),
    );
    expect(bed.layer).toBe('object');
    const flat: FurnitureType = { ...bed, directions: 2 };
    expect(nextDirections(flat, 1)).toEqual([0]);
    expect(isDirection(flat, 2)).toBe(false);
  });

  it('lista os tiles ocupados a partir do tile de trás', () => {
    const bed: PlacedFurniture = { id: 'a', type: 'cama-f1-3', x: 4, y: 0, direction: 0 };
    expect(occupiedTiles(bed)).toEqual([
      { x: 4, y: 0 },
      { x: 4, y: 1 },
    ]);
    expect(occupiedTiles({ ...bed, direction: 1 })).toEqual([
      { x: 4, y: 0 },
      { x: 5, y: 0 },
    ]);
  });
});
