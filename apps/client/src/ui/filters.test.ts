import { FURNITURE_TYPES, furnitureType } from '@inquilinos/shared';
import { describe, expect, it } from 'vitest';
import {
  NO_FILTERS,
  activeFilterCount,
  activeOptions,
  filterOptions,
  matchesFilters,
  toggleFilter,
} from './filters';

const all = Object.values(FURNITURE_TYPES);
const ids = (filters: typeof NO_FILTERS) =>
  all.filter((t) => matchesFilters(t, filters)).map((t) => t.id);

describe('filtros da loja e do inventário', () => {
  it('sem filtro mostra tudo', () => {
    expect(ids(NO_FILTERS)).toHaveLength(all.length);
  });

  it('dentro do grupo vale qualquer opção; entre grupos, todas', () => {
    let filters = toggleFilter(NO_FILTERS, 'names', 'Fogão');
    filters = toggleFilter(filters, 'names', 'Cama');
    expect(ids(filters)).toHaveLength(10);
    filters = toggleFilter(filters, 'stars', 5);
    filters = toggleFilter(filters, 'stars', 4);
    expect(ids(filters).sort()).toEqual(['cama-f1-4', 'cama-f1-5', 'fogao-f1-4', 'fogao-f1-5']);
    filters = toggleFilter(filters, 'areas', 'cozinha');
    expect(ids(filters)).toEqual(['fogao-f1-4', 'fogao-f1-5']);
    expect(activeFilterCount(filters)).toBe(5);
    // Tocar de novo desmarca.
    expect(toggleFilter(filters, 'areas', 'cozinha').areas).toEqual([]);
  });

  it('junta a busca com os filtros', () => {
    // Nomes valem um ou outro; busca e categoria valem juntas.
    let filters = toggleFilter(NO_FILTERS, 'categories', 'maquinas');
    filters = toggleFilter(filters, 'names', 'Geladeira');
    filters = { ...toggleFilter(filters, 'names', 'Fogão'), query: 'inox' };
    expect(ids(filters)).toEqual(['geladeira-f1-4', 'geladeira-f1-5', 'fogao-f1-4']);
  });

  it('na sala ou guardado só conta quando o item diz onde está', () => {
    const bed = furnitureType('cama-f1-3');
    const filters = toggleFilter(NO_FILTERS, 'placements', 'sala');
    expect(matchesFilters(bed, filters, 'sala')).toBe(true);
    expect(matchesFilters(bed, filters, 'guardado')).toBe(false);
    expect(matchesFilters(bed, filters)).toBe(true);
  });

  it('só oferece opções que existem nos itens', () => {
    const options = filterOptions([furnitureType('fogao-f1-2'), furnitureType('cama-f1-5')]);
    expect(options.names.map((o) => o.label)).toEqual(['Fogão', 'Cama']);
    expect(options.categories.map((o) => o.label)).toEqual([
      'Móveis e utensílios',
      'Máquinas e equipamentos',
    ]);
    expect(options.stars.map((o) => o.label)).toEqual(['★★', '★★★★★']);
    expect(options.areas.map((o) => o.label)).toEqual(['Cozinha', 'Quarto']);
  });

  it('lista as opções marcadas para mostrar com o filtro fechado', () => {
    let filters = toggleFilter(NO_FILTERS, 'stars', 3);
    filters = toggleFilter(filters, 'names', 'Geladeira');
    filters = toggleFilter(filters, 'stars', 1);
    expect(activeOptions(filters).map((o) => o.label)).toEqual(['Geladeira', '★', '★★★']);
  });
});
