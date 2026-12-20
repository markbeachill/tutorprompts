import unittest
from types import SimpleNamespace
from prompt_engine import assemble


class Assembly(unittest.TestCase):
    def render(self, **kwargs):
        spec = dict(id="test", sections=["rules"], tools=["tools/a"], footer=["tail"])
        spec.update(kwargs)
        sources = {"header.md": "start", "other": "app", "rules": "rules",
                   "tools/a": "body\n<!-- LIBRARY ONLY -->\nmenu\n<!-- END LIBRARY ONLY -->\n",
                   "tail": "!"}
        return assemble(spec, [SimpleNamespace(tool_mode="interactive")],
                        sources.__getitem__, lambda text, *_: text, lambda text, _: text)

    def test_library(self):
        self.assertEqual(self.render(footer=[]), "start\n\n\nrules\n\n\nbody\nmenu\n")

    def test_app(self):
        self.assertEqual(self.render(kind="app", header="other"), "app\n\n\nrules\n\n\nbody\n\n\n!\n")

    def test_invalid(self):
        with self.assertRaises(ValueError):
            self.render(tools="tools/a")


if __name__ == "__main__":
    unittest.main()
