"""Run with python -m ai.benchmark. Fixed synthetic corpus, no network."""
import json
import random
from unittest.mock import patch
from ai.service import vectors
from ai.retrieval import retrieve


def fixtures():
    rng = random.Random(42)
    colors = 'ivory teal ochre charcoal rose navy copper jade'.split()
    goods = 'curtains cushions sheets pillows blankets rugs towels blinds'.split()
    docs, questions = [], []
    for i in range(64):
        item = colors[i//8] + ' ' + goods[i%8]
        code = 'TX-' + str(9000+i)
        pad = 'Delivery and packaging terms apply. ' * rng.randrange(90)
        docs.append(dict(number=code, party='Mill '+str(i%5), text=pad+item+' woven cotton'))
        questions.extend([(f'invoice {code}', i), (f'find {item}', i),
                          (item[:-1], i)])
    return docs, questions


def score(rankings):
    return {k: round(sum(1/r if k=='MRR' else int(r<=n) for r in rankings)/len(rankings),4)
            for k,n in [('Hit@1',1),('Hit@5',5),('MRR',0)]}


def challenge():
    rng = random.Random(757)
    docs, questions = [], []
    for i in range(80):
        color = ['walnut','beige','scarlet','navy','olive','slate','rose','cream'][i%8]
        item = ['duvets','bolsters','sheets','valances','throws'][i//16]
        fabric = ['silk','linen'][(i//8)%2]
        code = f'F-{i:04d}'
        label = f'{color} {fabric} {item}'
        pad = 'Taxes included. Delivery in seven days. ' * rng.randint(1, 105)
        docs.append(dict(number=code, party='Weavers '+str(i%7), text=pad+label+' 120 cm'))
        questions.extend([(f'show supplier invoice {code}', i),
                          (f'{item} {fabric} {color}', i),
                          (f'{color} {fabric} {item[:2]}{item[3:]}', i)])
    return docs, questions


def evaluate(dataset):
    docs, questions = dataset()
    old, new = [], []
    for q, expected in questions:
        def baseline(i):
            doc = docs[i]
            text = ' '.join([doc['party'],doc['number'],doc['text'][:1800]]).lower()
            return sum(w in text for w in q.lower().split())
        before = sorted(range(len(docs)), key=baseline, reverse=True)[:5]
        after = [s['index'] for s in retrieve(q, docs, vectors)['sources']]
        for results, ranks in [(before,old),(after,new)]:
            ranks.append(results.index(expected)+1 if expected in results else float('inf'))
    return dict(documents=len(docs), queries=len(questions), keyword=score(old), hybrid=score(new))


if __name__ == '__main__':
    with patch('ai.service.ollama', side_effect=OSError()):
        print(json.dumps({f.__name__: evaluate(f) for f in [fixtures, challenge]}, indent=2))
