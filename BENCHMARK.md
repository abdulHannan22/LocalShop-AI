# Invoice retrieval evaluation

Run from the repository root after installing ai/requirements.txt. No merchant data, API key, model download or database required.

```sh
python -m ai.benchmark
```

| Synthetic set | Documents | Queries | Method | Hit@1 | Hit@5 | MRR@5 |
|---|---:|---:|---|---:|---:|---:|
| Development | 64 | 192 | Previous keywords | 75% | 75% | 0.7500 |
| Development | 64 | 192 | Hybrid | 100% | 100% | 1.0000 |
| Challenge | 80 | 240 | Previous keywords | 51.25% | 57.50% | 0.5387 |
| Challenge | 80 | 240 | Hybrid | 75.83% | 95.42% | 0.8324 |

The development set informed ranking changes. The second set uses similar products, shuffled terms, reference numbers and one-character deletions. Each query has one target invoice. Hit@k measures target presence in the first k results. Reciprocal rank is zero outside the first five. Both corpora are generated and contain repeated templates. Results do not measure OCR, production performance, model accuracy or real customer outcomes.

The baseline counts matching query words in supplier, reference and the first 1,800 characters, preserving input order on ties. The new path searches overlapping 768-character passages across the stored text, uses BM25 to shortlist candidates and adds recent passages (64 total maximum). Reciprocal rank fusion combines lexical and vector scores. Exact identifiers and full term coverage get extra weight. Only one passage per invoice is returned. The improvement includes expanded text coverage.

The benchmark forces the offline character TF-IDF path. The optional live Nomic embedding path needs separate evaluation. Without FastAPI, Node uses a simpler full-text keyword fallback. Live requests cover the 100 latest invoices and recompute rankings per request.
