"""Private loopback inference service. Never bind to a public interface."""
import base64
import json
import os
import subprocess
import tempfile
import urllib.request
from functools import lru_cache
from io import BytesIO

import numpy as np
from fastapi import FastAPI, HTTPException
from PIL import Image
from sklearn.ensemble import RandomForestRegressor
from sklearn.cluster import AgglomerativeClustering
from sklearn.feature_extraction.text import TfidfVectorizer

app = FastAPI()
Image.MAX_IMAGE_PIXELS = 12000000


def ollama(endpoint, **data):
    req = urllib.request.Request('http://127.0.0.1:11434/api/' + endpoint,
                                 json.dumps(data).encode(), {'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=45) as res:
        return json.load(res)


def generate(task, text):
    result = ollama('generate', model=os.getenv('PILOT_MODEL', 'qwen3:4b'),
                    prompt=task + '\nInput data:\n' + text, format='json', stream=False, think=False)
    return json.loads(result['response'])


def vectors(texts):
    try:
        matrix = np.array(ollama('embed', model='nomic-embed-text', input=texts)['embeddings'])
        return matrix / np.maximum(np.linalg.norm(matrix, axis=1, keepdims=True), 1e-9), 'nomic'
    except (OSError, KeyError, ValueError):
        return TfidfVectorizer(analyzer='char', ngram_range=(1, 3), max_features=4096).fit_transform(texts).toarray(), 'tfidf'


def forecast(history):
    y = np.asarray(history, dtype=float)
    baseline = float(y[-28:].sum()/4)
    if len(y) < 56 or np.count_nonzero(y) < 10:
        return dict(week=round(baseline, 2), model='moving average')
    # Each sample predicts the following seven days from two preceding weeks.
    x = [y[i-14:i] for i in range(14, len(y)-6)]
    targets = [y[i:i+7].sum() for i in range(14, len(y)-6)]
    model = RandomForestRegressor(n_estimators=32, random_state=7, min_samples_leaf=3)
    validation = model.fit(x[:-7], targets[:-7]).predict([x[-1]])[0]
    naive = y[-35:-7].sum()/4
    error = abs(validation-targets[-1])
    use_ml = error < abs(naive-targets[-1])
    value = model.fit(x, targets).predict([y[-14:]])[0] if use_ml else baseline
    return dict(week=round(float(value), 2), model='forest' if use_ml else 'moving average',
                holdoutError=round(float(error), 2), baselineError=float(abs(naive-targets[-1])))


def command(args, raw):
    return subprocess.run(args, input=raw, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                          check=True, timeout=20).stdout


def invoice(raw):
    if raw.startswith(b'%PDF'):
        text = command(['pdftotext', '-f', '1', '-l', '8', '-', '-'], raw).decode()
        if not text.strip():
            raw = command(['pdftoppm', '-singlefile', '-scale-to', '1800', '-png', '-'], raw)
    else:
        text = ''
    if not text.strip():
        text = command(['tesseract', 'stdin', 'stdout'], raw).decode()
    text = text.strip()[:24000]
    draft = {}
    try:
        draft = generate('Extract invoice JSON {party:string,number:string,total:integer paise,items:[{name:string,units:integer,cost:integer unit cost in paise}]}. INR 1 = 100 paise.', text)
    except (ValueError, KeyError, OSError):
        pass
    return dict(text=text, draft=draft)


@lru_cache(maxsize=1)
def speech():
    from faster_whisper import WhisperModel
    return WhisperModel('base', device='cpu', compute_type='int8')


@app.post('/run')
def run(body: dict):
    op = body['op']
    if op == 'plan':
        return generate('Return JSON {"tools":[]} choosing all relevant reports from sales, stock, ledger, demand, documents. Use [] for unrelated questions. No writes.', body['q'])
    if op == 'retrieve':
        from ai.retrieval import retrieve
        return retrieve(body['q'], body['docs'], vectors)
    if op == 'forecast':
        return [forecast(h) for h in body['series']]
    if op == 'route':
        return generate('Select a tool. Return {"tool":"sales|stock|ledger|demand|documents"} with exactly one choice.', body['q'])
    if op == 'cluster':
        texts = body['texts']
        matrix, model = vectors(texts)
        labels = AgglomerativeClustering(n_clusters=None, metric='cosine', linkage='average',
                                         distance_threshold=.32).fit_predict(matrix) if len(texts)>1 else [0]
        return dict(model=model, labels=list(map(int, labels)))
    if op == 'search':
        matrix, model = vectors([body['q']] + body['texts'])
        scores = matrix[1:] @ matrix[0]
        return dict(model=model, indices=np.argsort(-scores)[:5].tolist())
    raw = base64.b64decode(body['raw'], validate=True)
    if op == 'invoice':
        return invoice(raw)
    if op == 'voice':
        with tempfile.NamedTemporaryFile() as f:
            f.write(raw)
            f.flush()
            segments, _ = speech().transcribe(f.name, beam_size=1, clip_timestamps='0,30')
            return dict(query=' '.join(s.text for s in segments))
    if op == 'image':
        image = Image.open(BytesIO(raw))
        image.thumbnail((768, 768))
        buf = BytesIO()
        image.convert('RGB').save(buf, 'JPEG')
        answer = ollama('generate', model=os.getenv('VISION_MODEL', 'gemma3:4b'),
                        images=[base64.b64encode(buf.getvalue()).decode()],
                        prompt='Describe the product for a shopping search in under 15 words. Include color and pattern.', stream=False)
        return dict(query=answer['response'][:450])
    raise HTTPException(400)
