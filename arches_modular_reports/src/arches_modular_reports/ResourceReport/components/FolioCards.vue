<script setup lang="ts">
import { computed } from "vue";
import { useGettext } from "vue3-gettext";

import FolioEntryActions from "@/arches_modular_reports/ResourceReport/components/FolioEntryActions.vue";
import NodeValue from "@/arches_modular_reports/ResourceReport/components/NodeValue.vue";

import { useFolio } from "@/arches_modular_reports/ResourceReport/composables/useFolio.ts";
import { folioFields } from "@/arches_modular_reports/ResourceReport/utils/folio-fields.ts";
import { nodeHasData } from "@/arches_modular_reports/ResourceReport/utils/localized-text.ts";
import { aliasedNodeDataOf } from "@/arches_modular_reports/ResourceReport/utils/tiles.ts";

import type { AliasedTileData } from "@/arches_vue_components/types.ts";
import type {
    ComponentNode,
    ReportFolioConfig,
} from "@/arches_modular_reports/ResourceReport/types.ts";

const {
    component,
    parentTile = null,
    tiles,
} = defineProps<{
    component: ComponentNode<ReportFolioConfig>;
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

const fields = computed(() =>
    folioFields(nodegroupWidgetConfig.value, component.config),
);

const isSingleTileCard = computed(
    () => nodegroupWidgetConfig.value.cardinality !== "n",
);

const labelClass = computed(() => {
    if (component.config.hide_field_labels) {
        return "report-folio-sr-only";
    }
    return "report-folio-field-label";
});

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

function hasBadge(tile: AliasedTileData): boolean {
    const badgeWidget = fields.value.badgeWidget;
    return badgeWidget !== null && hasValue(tile, badgeWidget.node.alias);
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
        <div
            v-if="component.config.single_line"
            class="report-folio-fields report-folio-fields-single-line"
        >
            <span
                v-for="widget in fields.fieldWidgets"
                :key="widget.id"
                class="report-folio-field report-folio-chip"
            >
                <span :class="labelClass">{{ widget.label }}</span>
                <span
                    v-if="hasValue(tile, widget.node.alias)"
                    class="report-folio-field-value"
                >
                    <NodeValue
                        :node-data="aliasedNodeDataOf(tile, widget.node.alias)!"
                        :widget="widget"
                    />
                </span>
                <span
                    v-else
                    class="report-folio-empty-message"
                >
                    {{ $gettext("No value recorded.") }}
                </span>
            </span>
            <span
                v-if="hasBadge(tile)"
                class="report-folio-badge"
            >
                <span class="report-folio-sr-only">
                    {{ fields.badgeWidget!.label }}
                </span>
                <NodeValue
                    :node-data="
                        aliasedNodeDataOf(tile, fields.badgeWidget!.node.alias)!
                    "
                    :widget="fields.badgeWidget!"
                />
            </span>
        </div>
        <div
            v-else
            class="report-folio-fields"
        >
            <div
                v-for="(widget, widgetIndex) in fields.fieldWidgets"
                :key="widget.id"
                class="report-folio-field"
            >
                <span :class="labelClass">{{ widget.label }}</span>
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
                <span
                    v-if="widgetIndex === 0 && hasBadge(tile)"
                    class="report-folio-badge"
                >
                    <span class="report-folio-sr-only">
                        {{ fields.badgeWidget!.label }}
                    </span>
                    <NodeValue
                        :node-data="
                            aliasedNodeDataOf(
                                tile,
                                fields.badgeWidget!.node.alias,
                            )!
                        "
                        :widget="fields.badgeWidget!"
                    />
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
    gap: var(--resource-report-folio-field-gap, 0.3rem);
}

.report-folio-field {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.8rem;
}

.report-folio-fields-single-line {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.6rem 1rem;
}

.report-folio-chip {
    gap: 0.4rem;
}

.report-folio-chip + .report-folio-chip {
    padding-inline-start: 1rem;
    border-inline-start: 0.1rem solid var(--p-content-border-color);
}

/* A single-line entry keeps a value's translations on its line too. */
.report-folio-chip :deep(.node-value-languages) {
    flex-direction: row;
    flex-wrap: wrap;
}

.report-folio-chip :deep(.node-value-language + .node-value-language) {
    padding-inline-start: 0.6rem;
    border-inline-start: 0.1rem solid var(--p-content-border-color);
}

.report-folio-field-label {
    color: var(--p-text-muted-color);
}

.report-folio-field-value {
    color: var(--p-text-color);
    font-weight: 500;
}

.report-folio-field-value :deep(p),
.report-folio-badge :deep(p) {
    margin: 0;
}

.report-folio-empty-message {
    color: var(--p-text-muted-color);
    font-style: italic;
    opacity: 0.75;
}

/* Matches LanguageName, which marks text in another language the same way. */
.report-folio-badge {
    flex-shrink: 0;
    padding-block: 0.1rem;
    padding-inline: 0.7rem;
    border: 0.1rem solid var(--resource-report-bar-border-color);
    border-radius: 1rem;
    background: var(--resource-report-muted-background);
    color: var(--p-text-muted-color);
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.4;
    white-space: nowrap;
}

.report-folio-sr-only {
    position: absolute;
    inline-size: 0.1rem;
    block-size: 0.1rem;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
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
