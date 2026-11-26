<script setup lang="ts">
import { computed, ref } from "vue";
import { useGettext } from "vue3-gettext";

import Badge from "openvue/badge";
import Button from "openvue/button";
import Message from "openvue/message";

import FolioCards from "@/arches_modular_reports/ResourceReport/components/FolioCards.vue";
import FolioEntryActions from "@/arches_modular_reports/ResourceReport/components/FolioEntryActions.vue";

import { useFolio } from "@/arches_modular_reports/ResourceReport/composables/useFolio.ts";
import { childNodegroupAliases } from "@/arches_modular_reports/ResourceReport/utils/graph-nodes.ts";

import type { AliasedTileData } from "@/arches_vue_components/types.ts";
import type {
    ComponentNode,
    ReportFolioConfig,
} from "@/arches_modular_reports/ResourceReport/types.ts";

const { component, parentTile = null } = defineProps<{
    component: ComponentNode<ReportFolioConfig>;
    parentTile?: AliasedTileData | null;
}>();

const { $gettext } = useGettext();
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
                <div
                    class="report-folio-header-actions"
                    :class="{ 'report-folio-header-actions-end': !isNested }"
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
                        :is-deleted="isMarkedForDeletion(singleTile)"
                        :is-busy="reportData.changeSet.isBusy.value"
                        @edit="editTile(singleTile.tileid!)"
                        @delete="deleteTile(singleTile.tileid!)"
                        @undo="undoDelete(singleTile.tileid!)"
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
                <FolioCards
                    :component="component"
                    :parent-tile="parentTile"
                    :tiles="tiles"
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

.report-folio-empty-message {
    color: var(--p-text-muted-color);
    font-style: italic;
    opacity: 0.75;
}
</style>
