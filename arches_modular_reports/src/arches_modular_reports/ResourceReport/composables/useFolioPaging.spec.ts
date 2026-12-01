import { effectScope, nextTick, ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useFolioPaging } from "@/arches_modular_reports/ResourceReport/composables/useFolioPaging.ts";

import type { AliasedTileData } from "@/arches_vue_components/types.ts";
import type { FolioPaging } from "@/arches_modular_reports/ResourceReport/composables/useFolioPaging.ts";

function tile(tileid: string): AliasedTileData {
    return {
        aliased_data: {},
        nodegroup: "names",
        parenttile: null,
        provisionaledits: null,
        resourceinstance: "resource",
        sortorder: 0,
        tileid,
    };
}

function tiles(count: number): AliasedTileData[] {
    return Array.from({ length: count }, (_, index) => tile(`name-${index}`));
}

function tileIds(folioTiles: AliasedTileData[]): (string | null)[] {
    return folioTiles.map((folioTile) => folioTile.tileid);
}

function setUp({
    folioTiles,
    isPaged = true,
    pageSize = undefined,
    pinnedIds = [],
}: {
    folioTiles: AliasedTileData[];
    isPaged?: boolean;
    pageSize?: number;
    pinnedIds?: string[];
}): FolioPaging {
    const tileList = ref(folioTiles);
    return effectScope().run(() =>
        useFolioPaging({
            tiles: () => tileList.value,
            isPaged: () => isPaged,
            pageSize: () => pageSize,
            isPinned: (folioTile) => pinnedIds.includes(folioTile.tileid!),
            searchText: (folioTile) => `entry ${folioTile.tileid}`,
        }),
    )!;
}

async function applyFilter(paging: FolioPaging, text: string): Promise<void> {
    paging.filterText.value = text;
    await nextTick();
    vi.runAllTimers();
    await nextTick();
}

describe("useFolioPaging", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("shows a page of ten entries at a time", () => {
        const paging = setUp({ folioTiles: tiles(23) });

        expect(paging.shownTiles.value).toHaveLength(10);
        expect(paging.hasMore.value).toBe(true);

        paging.loadMore();
        paging.loadMore();

        expect(paging.shownTiles.value).toHaveLength(23);
        expect(paging.hasMore.value).toBe(false);
    });

    it("pages by the configured size", () => {
        const paging = setUp({ folioTiles: tiles(7), pageSize: 3 });

        expect(tileIds(paging.shownTiles.value)).toEqual([
            "name-0",
            "name-1",
            "name-2",
        ]);
    });

    it("shows entries with pending changes beyond the page", () => {
        const paging = setUp({
            folioTiles: tiles(7),
            pageSize: 3,
            pinnedIds: ["name-6"],
        });

        expect(tileIds(paging.shownTiles.value)).toEqual([
            "name-0",
            "name-1",
            "name-2",
            "name-6",
        ]);
        expect(paging.hasMore.value).toBe(true);
    });

    it("shows every entry of a nested folio", () => {
        const paging = setUp({ folioTiles: tiles(12), isPaged: false });

        expect(paging.shownTiles.value).toHaveLength(12);
        expect(paging.isFilterable.value).toBe(false);
    });

    it("offers a filter from five entries", () => {
        expect(setUp({ folioTiles: tiles(4) }).isFilterable.value).toBe(false);
        expect(setUp({ folioTiles: tiles(5) }).isFilterable.value).toBe(true);
    });

    it("lists matching and pending entries from the first page", async () => {
        const paging = setUp({
            folioTiles: tiles(14),
            pageSize: 2,
            pinnedIds: ["name-3"],
        });
        paging.loadMore();

        await applyFilter(paging, "NAME-1");

        expect(tileIds(paging.listedTiles.value)).toEqual([
            "name-1",
            "name-3",
            "name-10",
            "name-11",
            "name-12",
            "name-13",
        ]);
        expect(paging.matchCount.value).toBe(5);
        expect(tileIds(paging.shownTiles.value)).toEqual(["name-1", "name-3"]);
    });

    it("returns to the entries loaded before the filter once it clears", async () => {
        const paging = setUp({ folioTiles: tiles(14), pageSize: 2 });
        paging.loadMore();
        paging.loadMore();

        await applyFilter(paging, "NAME-1");
        paging.loadMore();

        expect(paging.shownTiles.value).toHaveLength(4);

        await applyFilter(paging, "NAME-12");

        expect(tileIds(paging.shownTiles.value)).toEqual(["name-12"]);

        paging.clearFilter();
        await nextTick();

        expect(paging.listedTiles.value).toHaveLength(14);
        expect(paging.shownTiles.value).toHaveLength(6);
    });
});
