import type {
    CardXNodeXWidgetData,
    NodegroupWidgetConfig,
} from "@/arches_vue_components/types.ts";
import type { ReportFolioConfig } from "@/arches_modular_reports/ResourceReport/types.ts";

export interface FolioFields {
    fieldWidgets: CardXNodeXWidgetData[];
    badgeWidget: CardXNodeXWidgetData | null;
}

export function folioFields(
    nodegroupWidgetConfig: NodegroupWidgetConfig,
    config: ReportFolioConfig,
): FolioFields {
    const visibleWidgets = nodegroupWidgetConfig.card_x_node_x_widgets.filter(
        (widget) => widget.visible,
    );
    let badgeWidget: CardXNodeXWidgetData | null = null;
    if (visibleWidgets.length > 1) {
        badgeWidget =
            visibleWidgets.find(
                (widget) => widget.node.alias === config.badge_node,
            ) ?? null;
    }
    const fieldWidgets = visibleWidgets.filter(
        (widget) => widget !== badgeWidget,
    );
    const primaryIndex = fieldWidgets.findIndex(
        (widget) => widget.node.alias === config.primary_node,
    );
    if (primaryIndex > 0) {
        fieldWidgets.unshift(...fieldWidgets.splice(primaryIndex, 1));
    }
    return { fieldWidgets, badgeWidget };
}
