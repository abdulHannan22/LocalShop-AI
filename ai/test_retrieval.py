import unittest
from unittest.mock import patch
from ai.retrieval import retrieve
from ai.service import vectors


@patch('ai.service.ollama', side_effect=OSError())
class RetrievalTests(unittest.TestCase):
    def test_reference_and_passage(self, _):
        text = 'delivery ' * 450 + 'velvet emerald'
        docs = [dict(party='A', number='A-91', text=text),
                dict(party='B', number='A-90', text='white rug')]
        result = retrieve('emerald', docs, vectors)
        source = result['sources'][0]
        self.assertIn('emerald', source['excerpt'])
        self.assertEqual(text[source['offset']:][:768], source['excerpt'])
        self.assertEqual(retrieve('A-90', docs, vectors)['sources'][0]['index'], 1)

    def test_no_matches(self, _):
        self.assertEqual(retrieve('abc', [], vectors)['sources'], [])
        self.assertEqual(retrieve('zzzz', [dict(party='a', number='1', text='rug')], vectors)['sources'], [])

    def test_utf16_citation(self, _):
        text = '🛒 ' + 'cotton ' * 160 + 'indigo'
        match = retrieve('indigo', [dict(party='A', number='1', text=text)], vectors)['sources'][0]
        self.assertTrue(text.encode('utf-16-le')[2*match['offset']:].decode('utf-16-le').startswith(match['excerpt']))
