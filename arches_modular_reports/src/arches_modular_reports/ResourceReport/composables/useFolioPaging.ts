import { computed, ref, watch } from "vue";

import { useFilterQuery } from "@/arches_modular_reports/ResourceReport/composables/useFilterQuery.ts";

import type { ComputedRef, Ref } from "vue";
import type { AliasedTileData } from "@/arches_vue_components/types.ts";

export const DEFAULT_PAGE_SIZE = 10;
export const FILTER_MIN_ENTRIES = 5;

export interface FolioPagingOptions {
    tiles: () => AliasedTileData[];
    isPaged: () => boolean;
    pageSize: () => number | undefined;
    isPinned: (tile: AliasedTileData) => boolean;
    searchText: (tile: AliasedTileData) => string;
}

export interface FolioPaging {
    filterText: Ref<string>;
    query: Ref<string>;
    isFilterable: ComputedRef<boolean>;
    matchCount: ComputedRef<number>;
    listedTiles: ComputedRef<AliasedTileData[]>;
    shownTiles: ComputedRef<AliasedTileData[]>;
    hasMore: ComputedRef<boolean>;
    hasPages: ComputedRef<boolean>;
    loadMore: () => void;
    clearFilter: () => void;
}

// Entries with pending changes stay listed and shown whatever the filter or
// page, so an entry being added, edited or deleted never disappears.
// Browsing and filtering keep separate counts: each new filter starts at the
// first page, and clearing it returns to the entries loaded before.
export function useFolioPaging(options: FolioPagingOptions): FolioPaging {
    const { filterText, query } = useFilterQuery();

    const pageSize = computed(() => options.pageSize() ?? DEFAULT_PAGE_SIZE);
    const browsingCount = ref(pageSize.value);
    const filteringCount = ref(pageSize.value);

    const isFilterable = computed(
        () => options.isPaged() && options.tiles().length >= FILTER_MIN_ENTRIES,
    );

    const appliedQuery = computed(() => {
        if (!isFilterable.value) {
            return "";
        }
        return query.value.toLocaleLowerCase();
    });

    function matches(tile: AliasedTileData): boolean {
        return options.searchText(tile).includes(appliedQuery.value);
    }

    const matchCount = computed(
        () => options.tiles().filter((tile) => matches(tile)).length,
    );

    const listedTiles = computed(() => {
        if (appliedQuery.value === "") {
            return options.tiles();
        }
        return options
            .tiles()
            .filter((tile) => options.isPinned(tile) || matches(tile));
    });

    const shownCount = computed(() => {
        if (appliedQuery.value === "") {
            return browsingCount.value;
        }
        return filteringCount.value;
    });

    const shownTiles = computed(() => {
        if (!options.isPaged()) {
            return listedTiles.value;
        }
        return listedTiles.value.filter(
            (tile, tileIndex) =>
                tileIndex < shownCount.value || options.isPinned(tile),
        );
    });

    const hasMore = computed(
        () => shownTiles.value.length < listedTiles.value.length,
    );

    const hasPages = computed(
        () => options.isPaged() && listedTiles.value.length > pageSize.value,
    );

    watch(appliedQuery, () => {
        filteringCount.value = pageSize.value;
    });

    watch(pageSize, () => {
        browsingCount.value = pageSize.value;
        filteringCount.value = pageSize.value;
    });

    function loadMore(): void {
        if (appliedQuery.value === "") {
            browsingCount.value += pageSize.value;
        } else {
            filteringCount.value += pageSize.value;
        }
    }

    function clearFilter(): void {
        filterText.value = "";
        query.value = "";
    }

    return {
        filterText,
        query,
        isFilterable,
        matchCount,
        listedTiles,
        shownTiles,
        hasMore,
        hasPages,
        loadMore,
        clearFilter,
    };
}
