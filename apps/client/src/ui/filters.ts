import {
  AREA_NAMES,
  CATEGORY_NAMES,
  matchesSearch,
  type FurnitureArea,
  type FurnitureCategory,
  type FurnitureType,
  type Stars,
} from '@inquilinos/shared';

/** Onde está o móvel do inventário. */
export type Placement = 'sala' | 'guardado';

export const PLACEMENT_NAMES: Readonly<Record<Placement, string>> = {
  sala: 'Na sala',
  guardado: 'Guardados',
};

/**
 * Busca e filtros da loja e do inventário. Dentro de um grupo vale qualquer
 * opção marcada (fogão ou geladeira); entre grupos, todas (fogão e 5 estrelas).
 * Grupo sem nada marcado não filtra.
 */
export interface Filters {
  query: string;
  names: readonly string[];
  categories: readonly FurnitureCategory[];
  stars: readonly Stars[];
  areas: readonly FurnitureArea[];
  placements: readonly Placement[];
}

export const NO_FILTERS: Filters = {
  query: '',
  names: [],
  categories: [],
  stars: [],
  areas: [],
  placements: [],
};

/** Os grupos de filtro que dá para marcar (a busca não conta). */
export type FilterGroup = Exclude<keyof Filters, 'query'>;

const pick = <T>(selected: readonly T[], value: T) =>
  selected.length === 0 || selected.includes(value);

/** O item passa na busca e nos filtros? `placement` só conta no inventário. */
export function matchesFilters(
  type: FurnitureType,
  filters: Filters,
  placement?: Placement,
): boolean {
  return (
    pick(filters.names, type.name) &&
    pick(filters.categories, type.category) &&
    pick(filters.stars, type.stars) &&
    pick(filters.areas, type.area) &&
    (placement === undefined || pick(filters.placements, placement)) &&
    matchesSearch(type, filters.query)
  );
}

/** Marca ou desmarca uma opção de um grupo. */
export function toggleFilter<G extends FilterGroup>(
  filters: Filters,
  group: G,
  value: Filters[G][number],
): Filters {
  const selected = filters[group] as readonly Filters[G][number][];
  const next = selected.includes(value)
    ? selected.filter((v) => v !== value)
    : [...selected, value];
  return { ...filters, [group]: next };
}

/** Quantas opções estão marcadas. */
export function activeFilterCount(filters: Filters): number {
  return (
    filters.names.length +
    filters.categories.length +
    filters.stars.length +
    filters.areas.length +
    filters.placements.length
  );
}

/** Uma opção de filtro para mostrar. */
export interface FilterOption<G extends FilterGroup = FilterGroup> {
  group: G;
  value: Filters[G][number];
  label: string;
}

const STAR_LABEL = (stars: Stars) => '★'.repeat(stars);

/** Texto de uma opção, como aparece no botão. */
export function optionLabel<G extends FilterGroup>(group: G, value: Filters[G][number]): string {
  switch (group) {
    case 'categories':
      return CATEGORY_NAMES[value as FurnitureCategory];
    case 'stars':
      return STAR_LABEL(value as Stars);
    case 'areas':
      return AREA_NAMES[value as FurnitureArea];
    case 'placements':
      return PLACEMENT_NAMES[value as Placement];
    default:
      return String(value);
  }
}

/**
 * Opções de cada grupo, só com o que existe nos itens (sem botão que dá lista
 * vazia), na ordem do catálogo; estrelas de 1 a 5.
 */
export function filterOptions(types: readonly FurnitureType[]): {
  names: FilterOption<'names'>[];
  categories: FilterOption<'categories'>[];
  stars: FilterOption<'stars'>[];
  areas: FilterOption<'areas'>[];
} {
  const unique = <T>(values: T[]) => [...new Set(values)];
  const names = unique(types.map((t) => t.name));
  const categories = (Object.keys(CATEGORY_NAMES) as FurnitureCategory[]).filter((c) =>
    types.some((t) => t.category === c),
  );
  const stars = unique(types.map((t) => t.stars)).sort();
  const areas = (Object.keys(AREA_NAMES) as FurnitureArea[]).filter((a) =>
    types.some((t) => t.area === a),
  );
  return {
    names: names.map((value) => ({ group: 'names', value, label: value })),
    categories: categories.map((value) => ({
      group: 'categories',
      value,
      label: optionLabel('categories', value),
    })),
    stars: stars.map((value) => ({ group: 'stars', value, label: optionLabel('stars', value) })),
    areas: areas.map((value) => ({ group: 'areas', value, label: optionLabel('areas', value) })),
  };
}

/** As opções marcadas, na ordem dos grupos, para mostrar com o filtro fechado. */
export function activeOptions(filters: Filters): FilterOption[] {
  const groups: FilterGroup[] = ['names', 'categories', 'stars', 'areas', 'placements'];
  return groups.flatMap((group) => {
    const values = [...(filters[group] as readonly Filters[typeof group][number][])];
    // Estrelas sempre em ordem (★★ antes de ★★★★), não na ordem do toque.
    if (group === 'stars') values.sort();
    return values.map((value) => ({
      group,
      value,
      label: optionLabel(group, value),
    }));
  });
}
