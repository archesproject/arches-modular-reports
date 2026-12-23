<script setup lang="ts">
import { computed } from "vue";
import { useGettext } from "vue3-gettext";

import Button from "openvue/button";
import Tag from "openvue/tag";

const EDIT = "edit" as const;
const DELETE = "delete" as const;
const UNDO_DELETE = "undo-delete" as const;

const { entryLabel, isEditable, isMarkedForDeletion, isBusy } = defineProps<{
    entryLabel: string;
    isEditable: boolean;
    isMarkedForDeletion: boolean;
    isBusy: boolean;
}>();

const emit = defineEmits<{
    (event: typeof EDIT): void;
    (event: typeof DELETE): void;
    (event: typeof UNDO_DELETE): void;
}>();

const { $gettext } = useGettext();

const hasActions = computed(() => isEditable || isMarkedForDeletion);
</script>

<template>
    <div
        v-if="hasActions"
        class="folio-entry-actions"
    >
        <template v-if="isEditable">
            <Button
                variant="link"
                size="small"
                :label="$gettext('Edit')"
                :aria-label="
                    $gettext('Edit %{entry}', { entry: entryLabel }, true)
                "
                @click="emit(EDIT)"
            />
            <Button
                class="folio-entry-delete"
                variant="link"
                size="small"
                :label="$gettext('Delete')"
                :aria-label="
                    $gettext('Delete %{entry}', { entry: entryLabel }, true)
                "
                :disabled="isBusy"
                @click="emit(DELETE)"
            />
        </template>
        <template v-else>
            <Tag
                severity="danger"
                :value="$gettext('Deleted')"
            />
            <Button
                icon="pi pi-undo"
                variant="link"
                size="small"
                :label="$gettext('Undo delete')"
                :aria-label="
                    $gettext(
                        'Undo deleting %{entry}',
                        { entry: entryLabel },
                        true,
                    )
                "
                :disabled="isBusy"
                @click="emit(UNDO_DELETE)"
            />
        </template>
    </div>
</template>

<style scoped>
.folio-entry-actions {
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.folio-entry-actions > .p-button {
    --p-button-label-font-weight: 400;
    padding: 0;
    border: none;
    font-size: 1.3rem;
    line-height: inherit;
}

.folio-entry-actions > .p-button :deep(.p-button-label) {
    text-decoration: underline;
    text-underline-offset: 0.2rem;
}

.folio-entry-delete,
.folio-entry-delete:not(:disabled):hover,
.folio-entry-delete:not(:disabled):active {
    color: var(--resource-report-deleted-color);
}
</style>
