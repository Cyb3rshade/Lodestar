"""Kleine Python-Tests für den Datenbau, ohne osmium. Aufruf: python3 tests/test_build.py"""
import os, sys, unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scripts'))
import build_pois as b


class KeepTags(unittest.TestCase):
    def test_commons_tag_bleibt(self):
        self.assertEqual(b.keep_tags({'name': 'X', 'wikimedia_commons': 'Category:Zoo Y', 'amenity': 'x'}),
                         {'name': 'X', 'wikimedia_commons': 'Category:Zoo Y'})

    def test_image_nur_von_commons(self):
        self.assertIn('image', b.keep_tags({'image': 'https://commons.wikimedia.org/wiki/File:A.jpg'}))
        self.assertIn('image', b.keep_tags({'image': 'https://upload.wikimedia.org/wikipedia/commons/a/ab/A.jpg'}))
        self.assertNotIn('image', b.keep_tags({'image': 'https://example.org/a.jpg'}))
        self.assertNotIn('image', b.keep_tags({'image': 'https://commons.wikimedia.org.evil.example/a.jpg'}))
        self.assertNotIn('image', b.keep_tags({'image': 'javascript:alert(1)'}))

    def test_zu_lange_werte_fallen_weg(self):
        self.assertNotIn('wikimedia_commons', b.keep_tags({'wikimedia_commons': 'File:' + 'a' * 400}))
        self.assertNotIn('image', b.keep_tags({'image': 'https://commons.wikimedia.org/' + 'a' * 400}))

    def test_unbekannte_tags_fallen_weg(self):
        self.assertEqual(b.keep_tags({'foo': 'bar', 'description': 'lang'}), {})


if __name__ == '__main__':
    unittest.main(verbosity=2)
