"""Offline negative cases for the DE/EN join and import allowlist."""
import importlib.util
from collections import Counter
from pathlib import Path
import unittest
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))

spec = importlib.util.spec_from_file_location("builder", Path(__file__).resolve().parents[1] / "tools/esco.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class PairedImport(unittest.TestCase):
    def setUp(self):
        self.counter = Counter()
        self.de = {"a": ("Beruf A", "1111.1", [], {
            "y": ("optional", "knowledge", "Fachgebiet"),
            "x": ("essential", "skill", "Material prüfen"),
        }), "b": ("Beruf B", "1111.2", [], {"x": ("essential", "skill", "Material prüfen")})}
        self.en = {"b": ("Role B", "1111.2", [], {"x": ("essential", "skill", "check materials")}),
                   "a": ("Role A", "1111.1", [], {
                       "x": ("essential", "skill", "check materials"),
                       "y": ("optional", "knowledge", "subject area"),
                   })}

    def join(self):
        return builder.join_languages(self.de, self.en, self.counter)

    def test_pair_ids_independent_of_order(self):
        roles, skills = self.join()
        self.assertEqual(len(skills), 2)
        self.assertEqual(roles[0]["en"], "Role A")
        self.assertEqual(roles[0]["essential"], roles[1]["essential"])
        self.assertEqual(skills[roles[0]["essential"][0]]["en"], "check materials")
        self.assertEqual(skills[roles[0]["optional"][0]]["kind"], "knowledge")
        self.assertFalse(self.counter)

    def test_skip_missing_and_conflicting_links(self):
        self.en["a"][3].pop("y")
        self.en["a"][3]["x"] = ("optional", "skill", "check materials")
        roles, skills = self.join()
        self.assertFalse(roles[0]["essential"] or roles[0]["optional"])
        self.assertEqual(len(skills), 1)
        self.assertEqual(self.counter["unpairedOrDifferentType"], 2)

    def test_missing_occupation_aborts(self):
        self.en.pop("a")
        with self.assertRaises(ValueError):
            self.join()

    def test_conflicting_labels_abort(self):
        self.en["b"][3]["x"] = ("essential", "skill", "unrelated activity")
        with self.assertRaises(ValueError):
            self.join()

    def test_reject_unsafe_labels_and_outside_identifiers(self):
        for value in ["<img src=x>", "https://example.com", "abc\u202e1", None, "  "]:
            self.assertFalse(builder.clean(value))
        self.assertEqual(builder.clean("Öl   und\nGas"), "Öl und Gas")
        for uri in ["http://example.org/skill/00000000-0000-0000-0000-000000000000",
                    builder.PREFIX + "isco/C1234", builder.PREFIX + "skill/../test"]:
            with self.assertRaises(ValueError):
                builder.identifier(uri, "skill")

    def test_traits_excluded_and_originals_preserved(self):
        self.en["a"][3]["z"] = ("optional", "skill", "act reliably")
        self.de["a"][3]["z"] = ("optional", "skill", "zuverlässig handeln")
        roles, skills = self.join()
        self.assertEqual(len(skills), 2)
        self.assertEqual(self.counter["unsuitableDutyLabels"], 1)
        self.assertEqual(self.counter["unsuitableDutyLinks"], 1)
        self.assertEqual(skills[0]["en"], "check materials")
        self.assertEqual(skills[0]["duty"]["en"], "Checking materials")
        self.assertNotIn("duty", skills[1])
        self.assertEqual(builder.duty_pair("Termine planen", "plan appointments")["en"],
                         "Planning appointments")
        self.assertEqual(builder.duty_pair("Aufträge schreiben", "write orders")["en"],
                         "Writing orders")
        self.assertEqual(builder.duty_pair("Fäden binden", "tie threads")["en"],
                         "Tying threads")

    def test_wrong_version_count_aborts(self):
        class Fake:
            @staticmethod
            def normalize_search(data, lang):
                return [], 0
        with self.assertRaises(ValueError):
            builder.page_rows({"_embedded": {"results": []}}, 0, "de", Fake)


if __name__ == "__main__":
    unittest.main()
