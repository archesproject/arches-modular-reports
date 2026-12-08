import { computed, defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

import NodeValue from "@/arches_modular_reports/ResourceReport/components/NodeValue.vue";

const nodeComponents: Record<string, string> = {};

vi.mock(
    "@/arches_modular_reports/ResourceReport/composables/useReportData.ts",
    () => ({
        useReportData: () =>
            computed(() => ({
                context: {
                    graph: { slug: "g" },
                    language: "en",
                    node_value_components: nodeComponents,
                },
                nodeTextContext: {},
            })),
    }),
);

vi.mock("@/arches_modular_reports/ModularReport/utils.ts", async () => ({
    loadComponent: (path: string) =>
        path === "broken"
            ? defineComponent({
                  setup() {
                      throw new Error("load failed");
                  },
              })
            : defineComponent({
                  props: ["value"],
                  setup: (props) => () =>
                      h("span", { class: "custom" }, props.value.display_value),
              }),
}));

vi.mock(
    "@/arches_vue_components/generics/GenericWidget/GenericWidget.vue",
    () => ({
        default: defineComponent({
            setup: () => () => h("span", { class: "generic" }, "default"),
        }),
    }),
);

const nodeData = { display_value: "shown", node_value: {}, details: [] };
const widget = { node: { alias: "a", datatype: "my-type" } };

function render() {
    return mount(NodeValue, {
        props: { nodeData: nodeData as never, widget: widget as never },
    });
}

describe("NodeValue", () => {
    it("renders the default widget for unregistered datatypes", () => {
        delete nodeComponents["my-type"];
        const wrapper = render();
        expect(wrapper.find(".generic").exists()).toBe(true);
        expect(wrapper.find(".custom").exists()).toBe(false);
    });

    it("renders the registered component with the node data", () => {
        nodeComponents["my-type"] = "my_app/MyNodeValue";
        const wrapper = render();
        expect(wrapper.find(".custom").text()).toBe("shown");
        expect(wrapper.find(".generic").exists()).toBe(false);
    });

    it("falls back to the default widget when the component fails", async () => {
        nodeComponents["my-type"] = "broken";
        const wrapper = render();
        await flushPromises();
        expect(wrapper.find(".generic").exists()).toBe(true);
    });
});
