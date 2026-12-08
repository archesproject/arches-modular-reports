from django.test import SimpleTestCase

import arches_modular_reports.node_value_component_registry as registry_module
from arches_modular_reports.node_value_component_registry import (
    get,
    get_all,
    register,
)


class NodeValueComponentRegistryTests(SimpleTestCase):
    def setUp(self):
        self._saved = dict(registry_module._registry)

    def tearDown(self):
        registry_module._registry.clear()
        registry_module._registry.update(self._saved)

    def test_register_and_get(self):
        register("my-datatype", "my_app/MyNodeValue")
        self.assertEqual(get("my-datatype"), "my_app/MyNodeValue")
        self.assertEqual(get_all()["my-datatype"], "my_app/MyNodeValue")

    def test_get_unregistered_returns_none(self):
        self.assertIsNone(get("not-registered"))

    def test_reregister_overwrites(self):
        register("my-datatype", "a/First")
        register("my-datatype", "a/Second")
        self.assertEqual(get("my-datatype"), "a/Second")

    def test_get_all_returns_copy(self):
        get_all()["leak"] = "x"
        self.assertNotIn("leak", get_all())
