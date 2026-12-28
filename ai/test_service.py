import unittest
from unittest.mock import patch
from ai.service import forecast, run, invoice


class ServiceTests(unittest.TestCase):
    def test_sparse(self):
        self.assertEqual(forecast([0]*56)['week'], 0)

    def test_stable(self):
        self.assertEqual(forecast([2]*56)['week'], 14)

    def test_holdout(self):
        self.assertEqual(forecast(list(range(56)))['model'], 'forest')

    @patch('ai.service.ollama', side_effect=OSError())
    def test_offline(self, _):
        answers = run(dict(op='cluster', texts=['red rug', 'red rug', 'lamp']))
        self.assertEqual(answers['labels'][0], answers['labels'][1])
        self.assertNotEqual(answers['labels'][0], answers['labels'][2])
        self.assertEqual(run(dict(op='search', q='rug', texts=['chair', 'rug']))['indices'][0], 1)

    @patch('ai.service.ollama', side_effect=OSError())
    def test_pdf(self, _):
        from io import BytesIO
        from reportlab.pdfgen.canvas import Canvas
        buf = BytesIO()
        c = Canvas(buf)
        c.drawString(40, 700, 'Curtains 950')
        c.save()
        self.assertEqual(invoice(buf.getvalue())['text'], 'Curtains 950')
