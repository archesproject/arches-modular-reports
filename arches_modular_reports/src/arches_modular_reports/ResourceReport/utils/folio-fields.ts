import type {
    CardXNodeXWidgetData,
    NodegroupWidgetConfig,
} from "@/arches_vue_components/types.ts";
import type { ReportFolioConfig } from "@/arches_modular_reports/ResourceReport/types.ts";

export interface FolioFields {
    fieldWidgets: CardXNodeXWidgetData[];
    badgeWidget: CardXNodeXWidgetData | null;
}

// The badge comes out of the field list, and the primary field moves first.
// A badge needs a field to sit beside, so a lone badge field stays a field.
export function folioFields(
    nodegroupWidgetConfig: NodegroupWidgetConfig,
    config: ReportFolioConfig,
): FolioFields {
    const visibleWidgets = nodegroupWidgetConfig.card_x_node_x_widgets.filter(
        (widget) => widget.visible,
    );
    const badgeWidget =
        (visibleWidgets.length > 1 &&
            visibleWidgets.find(
                (widget) => widget.node.alias === config.badge_node,
            )) ||
        null;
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
