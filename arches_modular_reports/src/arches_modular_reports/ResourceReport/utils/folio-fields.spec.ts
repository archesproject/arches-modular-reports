import { describe, expect, it } from "vitest";

import { folioFields } from "@/arches_modular_reports/ResourceReport/utils/folio-fields.ts";

import type {
    CardXNodeXWidgetData,
    NodegroupWidgetConfig,
} from "@/arches_vue_components/types.ts";

function widget(alias: string, visible = true): CardXNodeXWidgetData {
    return {
        id: alias,
        label: alias,
        node: { alias },
        visible,
    } as CardXNodeXWidgetData;
}

const NAME_CONFIG = {
    card_x_node_x_widgets: [
        widget("name_type"),
        widget("name_label", false),
        widget("name_content"),
        widget("name_language"),
    ],
} as NodegroupWidgetConfig;

function aliases(widgets: CardXNodeXWidgetData[]): string[] {
    return widgets.map((fieldWidget) => fieldWidget.node.alias);
}

describe("folioFields", () => {
    it("keeps the visible fields in order without settings", () => {
        const { fieldWidgets, badgeWidget } = folioFields(NAME_CONFIG, {});

        expect(aliases(fieldWidgets)).toEqual([
            "name_type",
            "name_content",
            "name_language",
        ]);
        expect(badgeWidget).toBeNull();
    });

    it("moves the primary field first and takes the badge out", () => {
        const { fieldWidgets, badgeWidget } = folioFields(NAME_CONFIG, {
            primary_node: "name_content",
            badge_node: "name_language",
        });

        expect(aliases(fieldWidgets)).toEqual(["name_content", "name_type"]);
        expect(badgeWidget?.node.alias).toBe("name_language");
    });

    it("keeps a lone badge field as a field", () => {
        const { fieldWidgets, badgeWidget } = folioFields(
            {
                card_x_node_x_widgets: [widget("name_language")],
            } as NodegroupWidgetConfig,
            { badge_node: "name_language" },
        );

        expect(aliases(fieldWidgets)).toEqual(["name_language"]);
        expect(badgeWidget).toBeNull();
    });

    it("ignores settings that name hidden or missing fields", () => {
        const { fieldWidgets, badgeWidget } = folioFields(NAME_CONFIG, {
            primary_node: "name_label",
            badge_node: "missing",
        });

        expect(aliases(fieldWidgets)).toEqual([
            "name_type",
            "name_content",
            "name_language",
        ]);
        expect(badgeWidget).toBeNull();
    });
});
