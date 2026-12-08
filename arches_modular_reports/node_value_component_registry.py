"""
Registry for node value components.

External Arches Applications can register a Vue component here to render the
value of every node of a given datatype in the modular report. The report
context endpoint sends the registered paths to the frontend, where the
component receives one prop, `value` (the node's AliasedNodeData), and falls
back to the default widget if it fails to load.

Usage (e.g. in another package's AppConfig.ready()):

    from arches_modular_reports.node_value_component_registry import register
    register("my-datatype", "my_app/reports/MyNodeValue")
"""

_registry: dict[str, str] = {}


def register(datatype: str, component_path: str) -> None:
    """Register a node value component for a datatype.

    Args:
        datatype: The Arches datatype name (e.g. "iiif-annotation").
        component_path: Path under `@/` without `.vue`, as for report
                        section components.
    """
    _registry[datatype] = component_path


def get(datatype: str) -> str | None:
    """Return the component path registered for a datatype, if any."""
    return _registry.get(datatype)


def get_all() -> dict[str, str]:
    """Return a copy of all registered datatype -> component path mappings."""
    return dict(_registry)
