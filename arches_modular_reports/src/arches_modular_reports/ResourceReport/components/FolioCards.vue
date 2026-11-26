<script setup lang="ts">
import { computed } from "vue";
import { useGettext } from "vue3-gettext";

import FolioEntryActions from "@/arches_modular_reports/ResourceReport/components/FolioEntryActions.vue";
import NodeValue from "@/arches_modular_reports/ResourceReport/components/NodeValue.vue";

import { useFolio } from "@/arches_modular_reports/ResourceReport/composables/useFolio.ts";
import { nodeHasData } from "@/arches_modular_reports/ResourceReport/utils/localized-text.ts";
import { aliasedNodeDataOf } from "@/arches_modular_reports/ResourceReport/utils/tiles.ts";

import type { AliasedTileData } from "@/arches_vue_components/types.ts";
import type {
    ComponentNode,
    FolioConfig,
} from "@/arches_modular_reports/ResourceReport/types.ts";

const {
    component,
    parentTile = null,
    tiles,
} = defineProps<{
    component: ComponentNode<FolioConfig>;
    parentTile?: AliasedTileData | null;
    tiles: AliasedTileData[];
}>();

defineSlots<{
    children?: (props: { tile: AliasedTileData }) => unknown;
}>();

const { $gettext } = useGettext();
const {
    reportData,
    nodegroupWidgetConfig,
    isNested,
    isEditableTile,
    isMarkedForDeletion,
    isPendingDelete,
    tileLabel,
    editTile,
    deleteTile,
    undoDelete,
} = useFolio(
    () => component,
    () => parentTile,
);

const visibleWidgets = computed(() =>
    nodegroupWidgetConfig.value.card_x_node_x_widgets.filter(
        (widget) => widget.visible,
    ),
);

const isSingleTileCard = computed(
    () => nodegroupWidgetConfig.value.cardinality !== "n",
);

const tileClass = computed(() => {
    if (isNested.value) {
        return "report-folio-entry";
    }
    return "report-folio-tile";
});

function hasValue(tile: AliasedTileData, nodeAlias: string): boolean {
    return nodeHasData(
        nodeAlias,
        aliasedNodeDataOf(tile, nodeAlias),
        reportData.value.nodeTextContext,
    );
}
</script>

<template>
    <div
        v-for="(tile, tileIndex) in tiles"
        :key="tile.tileid ?? tileIndex"
        :class="[
            tileClass,
            { 'report-folio-tile-deleted': isPendingDelete(tile) },
        ]"
    >
        <div class="report-folio-fields">
            <div
                v-for="widget in visibleWidgets"
                :key="widget.id"
                class="report-folio-field"
            >
                <span class="report-folio-field-label">
                    {{ widget.label }}
                </span>
                <div
                    v-if="hasValue(tile, widget.node.alias)"
                    class="report-folio-field-value"
                >
                    <NodeValue
                        :node-data="aliasedNodeDataOf(tile, widget.node.alias)!"
                        :widget="widget"
                    />
                </div>
                <span
                    v-else
                    class="report-folio-empty-message"
                >
                    {{ $gettext("No value recorded.") }}
                </span>
            </div>
        </div>
        <FolioEntryActions
            v-if="!isSingleTileCard"
            class="report-folio-tile-actions"
            :entry-label="tileLabel(tile)"
            :is-editable="isEditableTile(tile)"
            :is-deleted="isMarkedForDeletion(tile)"
            :is-busy="reportData.changeSet.isBusy.value"
            @edit="editTile(tile.tileid!)"
            @delete="deleteTile(tile.tileid!)"
            @undo="undoDelete(tile.tileid!)"
        />
        <div
            v-if="$slots.children"
            class="report-folio-children"
        >
            <slot
                name="children"
                :tile="tile"
            />
        </div>
    </div>
</template>

<style scoped>
.report-folio-tile,
.report-folio-entry {
    display: flex;
    flex-direction: column;
    padding-block-end: 1.5rem;
}

.report-folio-entry {
    gap: 0.1rem;
}

.report-folio-tile {
    padding-block: 0.2rem 0.5rem;
    padding-inline: 1.2rem;
    border-inline-start: 0.3rem solid var(--p-primary-color);
    background: var(--p-content-background);
}

.report-folio-entry + .report-folio-entry {
    padding-block-start: 1.2rem;
    border-block-start: 0.1rem solid var(--p-content-border-color);
}

.report-folio-fields {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
}

.report-folio-field {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.8rem;
}

.report-folio-field-label {
    color: var(--p-text-muted-color);
}

.report-folio-field-value {
    color: var(--p-text-color);
    font-weight: 500;
}

.report-folio-field-value :deep(p) {
    margin: 0;
}

.report-folio-empty-message {
    color: var(--p-text-muted-color);
    font-style: italic;
    opacity: 0.75;
}

.report-folio-tile-deleted > .report-folio-fields {
    opacity: 0.6;
    text-decoration: line-through;
}

.report-folio-tile-actions {
    margin-block-start: 0.4rem;
    padding-block-end: 1.5rem;
}

.report-folio-children {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
    padding-block-start: 0.8rem;
    border-block-start: 0.1rem solid var(--p-content-border-color);
}
</style>
