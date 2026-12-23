<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from "vue";
import { useGettext } from "vue3-gettext";

import Badge from "openvue/badge";
import Button from "openvue/button";
import IconField from "openvue/iconfield";
import InputIcon from "openvue/inputicon";
import InputText from "openvue/inputtext";
import Message from "openvue/message";

import FolioCards from "@/arches_modular_reports/ResourceReport/components/FolioCards.vue";
import FolioEntryActions from "@/arches_modular_reports/ResourceReport/components/FolioEntryActions.vue";

import { useFolio } from "@/arches_modular_reports/ResourceReport/composables/useFolio.ts";
import { useFolioPaging } from "@/arches_modular_reports/ResourceReport/composables/useFolioPaging.ts";
import { childNodegroupAliases } from "@/arches_modular_reports/ResourceReport/utils/graph-nodes.ts";
import { tileSearchText } from "@/arches_modular_reports/ResourceReport/utils/tiles.ts";

import type { ComponentPublicInstance } from "vue";
import type { AliasedTileData } from "@/arches_vue_components/types.ts";
import type {
    ComponentNode,
    ReportFolioConfig,
} from "@/arches_modular_reports/ResourceReport/types.ts";

const { component, parentTile = null } = defineProps<{
    component: ComponentNode<ReportFolioConfig>;
    parentTile?: AliasedTileData | null;
}>();

const { $gettext, $ngettext } = useGettext();
const {
    reportData,
    nodegroupAlias,
    hasNodegroup,
    nodegroupWidgetConfig,
    cardName,
    parentTileId,
    isNested,
    tiles,
    isAddable,
    isFlashed,
    isEditableTile,
    isMarkedForDeletion,
    tileLabel,
    addTile,
    editTile,
    deleteTile,
    undoDelete,
    clearFlash,
} = useFolio(
    () => component,
    () => parentTile,
);

const isOpen = ref(tiles.value.length > 0);
const filterInput = useTemplateRef<ComponentPublicInstance>("filterInput");
const pagerStatus = useTemplateRef<HTMLElement>("pagerStatus");

const childFolioNodes = computed(() =>
    childNodegroupAliases(
        reportData.value.nodegroupWidgetConfigs,
        nodegroupAlias.value,
    ).map((childAlias) => ({
        component: component.component,
        config: { nodegroup_alias: childAlias },
    })),
);

const isSingleTileCard = computed(
    () => nodegroupWidgetConfig.value.cardinality !== "n",
);

const isPaged = computed(() => !isNested.value && !isSingleTileCard.value);

const {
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
} = useFolioPaging({
    tiles: () => tiles.value,
    isPaged: () => isPaged.value,
    pageSize: () => component.config.page_size,
    isPinned: (tile) =>
        tile.tileid !== null &&
        reportData.value.changeSet.changeTypeForTile(tile.tileid) !== null,
    searchText: (tile) =>
        tileSearchText(tile, reportData.value.nodeTextContext),
});

const isFiltering = computed(() => isFilterable.value && query.value !== "");

const hasNoMatches = computed(
    () => isFiltering.value && matchCount.value === 0,
);

const isPagerVisible = computed(() => hasPages.value || isFiltering.value);

const isHeaderActionsEndAligned = computed(
    () => !isNested.value && !isFilterable.value,
);

const filterStatus = computed(() => {
    if (!isFiltering.value) {
        return "";
    }
    return $ngettext(
        "%{count} entry matches",
        "%{count} entries match",
        matchCount.value,
        { count: String(matchCount.value) },
    );
});

const pagerLabel = computed(() =>
    $gettext("Showing %{shown} of %{total}", {
        shown: String(shownTiles.value.length),
        total: String(listedTiles.value.length),
    }),
);

const singleTile = computed(() => {
    if (!isSingleTileCard.value || tiles.value.length === 0) {
        return null;
    }
    return tiles.value[0];
});

const emptyMessage = computed(() => {
    if (parentTileId.value === null) {
        return $gettext(
            "Nothing recorded for %{name}.",
            { name: cardName.value },
            true,
        );
    }
    return $gettext(
        "Nothing recorded for %{name} in this entry.",
        { name: cardName.value },
        true,
    );
});

const isHeaderAddVisible = computed(
    () => isAddable.value && (isNested.value || tiles.value.length > 0),
);

const isEmptyAddVisible = computed(() => isAddable.value && !isNested.value);

const isBodyVisible = computed(() => !isNested.value || isOpen.value);

const toggleIcon = computed(() => {
    if (isOpen.value) {
        return "pi pi-chevron-down";
    }
    return "pi pi-chevron-right";
});

function toggleOpen(): void {
    isOpen.value = !isOpen.value;
}

function clearFilterFromButton(): void {
    clearFilter();
    (filterInput.value?.$el as HTMLInputElement | undefined)?.focus();
}

async function loadMoreEntries(): Promise<void> {
    loadMore();
    if (!hasMore.value) {
        await nextTick();
        pagerStatus.value?.focus();
    }
}
</script>

<template>
    <div
        ref="folio"
        class="report-folio-anchor"
        :class="{
            'report-folio-flash': isFlashed,
            'report-folio-separated': !isNested,
        }"
        @animationend.self="clearFlash"
    >
        <Message
            v-if="!hasNodegroup"
            severity="error"
            size="small"
        >
            <span>
                {{
                    $gettext(
                        "This folio is missing a nodegroup this report can show.",
                    )
                }}
            </span>
        </Message>
        <div
            v-else
            class="report-folio"
        >
            <div class="report-folio-header">
                <Button
                    v-if="isNested"
                    class="report-folio-toggle"
                    variant="text"
                    size="small"
                    :aria-expanded="isOpen"
                    @click="toggleOpen"
                >
                    <i
                        aria-hidden="true"
                        :class="toggleIcon"
                    />
                    <span>{{ cardName }}</span>
                </Button>
                <span
                    v-else
                    class="report-folio-name"
                >
                    {{ cardName }}
                </span>
                <Badge
                    v-if="tiles.length > 1"
                    class="report-folio-count"
                    severity="secondary"
                    :value="tiles.length"
                />
                <IconField
                    v-if="isFilterable"
                    class="report-folio-filter"
                >
                    <InputIcon class="pi pi-search" />
                    <InputText
                        ref="filterInput"
                        v-model="filterText"
                        class="report-folio-filter-input"
                        size="small"
                        :placeholder="$gettext('Filter…')"
                        :aria-label="
                            $gettext('Filter %{name}', { name: cardName }, true)
                        "
                    />
                    <Button
                        v-if="filterText"
                        class="p-inputicon report-folio-filter-clear"
                        icon="pi pi-times"
                        variant="text"
                        :aria-label="$gettext('Clear filter')"
                        :title="$gettext('Clear filter')"
                        @click="clearFilterFromButton"
                    />
                </IconField>
                <div
                    class="report-folio-header-actions"
                    :class="{
                        'report-folio-header-actions-end':
                            isHeaderActionsEndAligned,
                    }"
                >
                    <Button
                        v-if="isHeaderAddVisible"
                        variant="link"
                        size="small"
                        :label="$gettext('Add')"
                        :disabled="reportData.changeSet.isBusy.value"
                        @click="addTile"
                    />
                    <FolioEntryActions
                        v-if="singleTile !== null"
                        :entry-label="tileLabel(singleTile)"
                        :is-editable="isEditableTile(singleTile)"
                        :is-marked-for-deletion="
                            isMarkedForDeletion(singleTile)
                        "
                        :is-busy="reportData.changeSet.isBusy.value"
                        @edit="editTile(singleTile.tileid!)"
                        @delete="deleteTile(singleTile.tileid!)"
                        @undo-delete="undoDelete(singleTile.tileid!)"
                    />
                </div>
            </div>
            <div
                v-if="isBodyVisible"
                class="report-folio-body"
                :class="{ 'report-folio-body-nested': isNested }"
            >
                <div
                    v-if="tiles.length === 0"
                    class="report-folio-empty"
                >
                    <span class="report-folio-empty-message">
                        {{ emptyMessage }}
                    </span>
                    <Button
                        v-if="isEmptyAddVisible"
                        variant="link"
                        size="small"
                        :label="$gettext('Add')"
                        :disabled="reportData.changeSet.isBusy.value"
                        @click="addTile"
                    />
                </div>
                <p
                    v-if="hasNoMatches"
                    class="report-folio-empty-message"
                >
                    {{
                        $gettext("No entries match “%{query}”", { query }, true)
                    }}
                </p>
                <FolioCards
                    :component="component"
                    :parent-tile="parentTile"
                    :tiles="shownTiles"
                >
                    <template
                        v-if="childFolioNodes.length > 0"
                        #children="{ tile }"
                    >
                        <ReportFolio
                            v-for="childFolioNode in childFolioNodes"
                            :key="childFolioNode.config.nodegroup_alias"
                            :component="childFolioNode"
                            :parent-tile="tile"
                        />
                    </template>
                </FolioCards>
                <div
                    v-if="isPagerVisible"
                    class="report-folio-pager"
                >
                    <span
                        ref="pagerStatus"
                        class="report-folio-pager-status"
                        tabindex="-1"
                    >
                        {{ pagerLabel }}
                    </span>
                    <Button
                        v-if="hasMore"
                        class="report-folio-load-more"
                        variant="outlined"
                        size="small"
                        :label="$gettext('Load more')"
                        @click="loadMoreEntries"
                    />
                </div>
                <span
                    v-if="isFilterable"
                    class="report-folio-sr-only"
                    role="status"
                >
                    {{ filterStatus }}
                </span>
            </div>
        </div>
    </div>
</template>

<style scoped>
.report-folio-anchor {
    isolation: isolate;
    border-radius: var(--p-content-border-radius);
}

.report-folio-separated:not(:first-child) {
    padding-block-start: 0.6rem;
}

.report-folio-flash {
    animation: report-folio-flash 1.6s ease-out;
}

@keyframes report-folio-flash {
    from {
        background: var(--p-highlight-background);
        box-shadow: 0 0 0 0.8rem var(--p-highlight-background);
    }
}

.report-folio {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    font-size: 1.3rem;
}

.report-folio-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
}

.report-folio-name {
    color: var(--p-text-color);
    font-size: 1.4rem;
    font-weight: 600;
}

.report-folio-toggle {
    gap: 0.6rem;
    padding-inline: 0;
    color: var(--p-text-muted-color);
    font-size: 1.2rem;
    font-weight: 700;
    text-transform: uppercase;
}

.report-folio-header .report-folio-count {
    min-inline-size: 2rem;
    block-size: 2rem;
    padding-inline: 0.6rem;
    border-radius: 1rem;
    background: var(--resource-report-accent-background);
    color: var(--p-primary-color);
    font-size: 1.2rem;
    font-weight: 700;
    line-height: 2rem;
}

.report-folio-header-actions {
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.report-folio-header-actions > .p-button {
    --p-button-label-font-weight: 400;
    padding: 0;
    border: none;
    font-size: 1.3rem;
    line-height: inherit;
}

.report-folio-header-actions > .p-button :deep(.p-button-label) {
    text-decoration: underline;
    text-underline-offset: 0.2rem;
}

.report-folio-header-actions-end {
    margin-inline-start: auto;
}

.report-folio-body {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
}

.report-folio-body-nested {
    padding-inline-start: 1.8rem;
}

.report-folio-empty {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
}

.report-folio-filter {
    flex: 0 1 22rem;
    min-inline-size: 12rem;
    margin-inline-start: auto;
}

.report-folio-filter-input {
    inline-size: 100%;
    border-radius: 0.2rem;
}

.report-folio-filter-clear {
    inline-size: auto;
    block-size: auto;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font-size: inherit;
}

.report-folio-filter-clear:focus-visible {
    outline: 0.2rem solid var(--p-primary-color);
    outline-offset: 0.2rem;
    border-radius: 0.2rem;
}

.report-folio-pager {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
    color: var(--p-text-muted-color);
    font-size: 1.2rem;
    padding-block-end: 0.5rem;
}

.report-folio-load-more {
    border-radius: 0.2rem;
}

.report-folio-pager-status:focus-visible {
    outline: 0.2rem solid var(--p-primary-color);
    outline-offset: 0.2rem;
}

.report-folio-sr-only {
    position: absolute;
    inline-size: 0.1rem;
    block-size: 0.1rem;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
}

.report-folio-empty-message {
    margin: 0;
    color: var(--p-text-muted-color);
    font-style: italic;
    opacity: 0.75;
}
</style>
