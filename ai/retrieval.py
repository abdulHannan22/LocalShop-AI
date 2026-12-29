"""Per-request invoice retrieval. Never share a corpus between merchants."""
from collections import Counter
import math
import re
import time

STOP = set('the a for of and invoice invoices supplier show me find from what is on bill bills'.split())


def terms(text):
    def normalize(t):
        if len(t) > 3 and t.isalpha() and t.endswith("s") and not t.endswith(("ss", "us", "is")):
            return t[:-1]
        return t
    return [normalize(t) for t in re.findall(r'[\w-]+', text.casefold()) if t not in STOP]


def bm25(query, texts):
    docs = [Counter(terms(t)) for t in texts]
    df = Counter(w for row in docs for w in row)
    avg = sum(sum(row.values()) for row in docs) / len(docs) or 1
    scores = []
    for row in docs:
        norm = 1.2 * (.25 + .75 * sum(row.values()) / avg)
        scores.append(sum(math.log(1 + (len(docs)-df[w]+.5)/(df[w]+.5)) *
                          row[w]*2.2/(row[w]+norm) for w in set(terms(query))))
    return scores


def retrieve(q, docs, vectors):
    start = time.perf_counter()
    chunks = []
    for i, doc in enumerate(docs):
        text = doc['text'][:24000]
        for offset in range(0, max(1, len(text)), 640):
            excerpt = text[offset:offset+768]
            chunks.append((i, offset, excerpt, f"{doc['party']} {doc['number']} {excerpt}"))
            if offset + 768 >= len(text):
                break
    if not chunks:
        return {'sources': [], 'chunks': 0}
    lexical = bm25(q, [c[3] for c in chunks])
    ranked = sorted(range(len(chunks)), key=lexical.__getitem__, reverse=True)
    # Bound inference work. Include recent examples even with zero token overlap.
    candidates = list(dict.fromkeys(ranked[:48] + list(range(len(chunks)-1, -1, -1))[:16]))
    matrix, model = vectors([q] + [chunks[i][3] for i in candidates])
    sim = dict(zip(candidates, matrix[1:] @ matrix[0]))
    scores = Counter()
    for order, values, threshold in [(candidates, lexical, 0),
                                     (sorted(candidates, key=sim.get, reverse=True), sim,
                                      .50 if model == 'nomic' else .12)]:
        for rank, idx in enumerate(order, 1):
            if values[idx] > threshold:
                scores[idx] += 1/(30+rank)
    # Exact document identifiers outrank fuzzy hits. Preserve multi-term coverage.
    wanted = set(terms(q))
    for idx in list(scores):
        doc = docs[chunks[idx][0]]
        if doc['number'].casefold() in wanted:
            scores[idx] += 1
        if wanted and wanted.issubset(terms(chunks[idx][3])):
            scores[idx] += .05
    sources = []
    seen = set()
    for idx, _ in scores.most_common():
        i, offset, excerpt, _ = chunks[idx]
        if i in seen:
            continue
        seen.add(i)
        js_offset = len(docs[i]["text"][:offset].encode("utf-16-le")) // 2
        sources.append(dict(index=i, offset=js_offset, excerpt=excerpt))
        if len(seen) == 5:
            break
    return dict(sources=sources, chunks=len(chunks), model=model,
                retrievalMs=round((time.perf_counter()-start)*1000, 1))
