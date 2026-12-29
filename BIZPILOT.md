# LocalShop AI • BizPilot development preview

Use a disposable local Postgres database with the original project environment. Do not test on live merchant data. The branch adds one table, retail_entries. No services start automatically.

## Start

Use Node 24 and Python 3.12. From the project root, after configuring DATABASE_URL and authentication as in README:

```sh
npm ci
npm run db:generate
npm run db:migrate
npm run typecheck
npm run dev -- --port 3000
```

Sign in as an owner. Go to **Merchant → Insights → Open workspace**. Existing storefront and test checkout are independent. Without Python you can use manual postings, demand categories, stock suggestions, rule-based routing, keyword invoice lookup and drafts.

## Optional local inference

Install Poppler utilities, Tesseract and Ollama locally. Run the following in a second terminal. Whisper downloads base weights on first use. These services need local resources and initial downloads, no paid API key.

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r ai/requirements.txt
ollama pull qwen3:4b
ollama pull nomic-embed-text
ollama pull gemma3:4b
uvicorn ai.service:app --host 127.0.0.1 --port 8015
```

Set PILOT_LOCAL=1 in the Node environment and restart. PILOT_MODEL and VISION_MODEL override the Python defaults. For a trusted local demo only, set PILOT_MEDIA=1 and NEXT_PUBLIC_PILOT_MEDIA=1 before starting the frontend. Never expose the unauthenticated Python port. The optional storefront upload endpoint accepts anonymous image and audio requests. Keep it disabled on public deployments until upload limits at the proxy, rate limiting and sandboxed media processing are in place. Remote hosting cannot use your laptop's loopback address.

## Walkthrough

1. Create two products and search the storefront for an unavailable category. Inspect weak and missed searches over 30 days. Group similar queries uses the newest 200 and falls back from Nomic embeddings to character TF-IDF. Search interest is not lost revenue.
2. Ask "Show sales, stock and missed demand" or "supplier invoice F-0007". BizPilot combines five allowlisted reports with fixed windows. Model output cannot select mutations or supply a store ID. Check the planner, report names and elapsed time (after database reads). Invoice results show up to five source excerpts with UTF-16 offsets verified against stored text. No AI-generated financial claims. See [retrieval benchmarks](BENCHMARK.md).
3. Post a ₹1,000 credit sale, ₹300 cash and ₹200 online for the same customer. Closing should increase by ₹500. Party names are case-insensitive identifiers, so use distinct names. Manual entries are separate from online checkout totals. Since indicates a continuous positive balance, not individual invoice aging. Reminders are text only.
4. Upload a trusted supplier PDF or photo or enter lines manually. Verify supplier, reference, product mapping and original total. Text covers up to eight PDF pages, OCR fallback reads the first scanned page only. Split multi-page scans first. Costs include tax and discounts. Confirmation posts a payable and increments stock together. Reusing the supplier and invoice number is rejected. Record payments separately. Extracted text is stored in Postgres. There is no reversal UI yet.
5. Forecast uses one unit per paid/packed/shipped/delivered checkout, based on creation date. Test orders also count. For the first 100 active products it compares a random forest against a four-week mean on one held-out week, with a sparse-data fallback. Missing dates count as zero. Evaluate on longer real histories before purchasing. Purchase drafts use the last 30 days less stock and do not contact suppliers.
6. On the storefront upload a photo or short voice file up to 4 MB. Review the generated text before running the existing catalogue search. This uses captioning, not direct image embedding matching.

## Automation and MCP

Preview and enable a supported template (stock below 10, demand 20, weekly Sunday). Thresholds refer to individual products or category/match groups. Weekly reports use the last seven days. Alerts appear in the workspace after refresh. Nothing is sent externally.

Set a long random PILOT_CRON_KEY on both Node and the scheduler, and PILOT_STORES to comma-separated merchant IDs on the scheduler. Schedule python ai/scheduler.py every ten minutes from the project root with those environment variables. The job checks localhost:3000, deduplicates alerts per rule per IST day and checks the Sunday report window from 20:00 to midnight IST. No catch-up after downtime. Disable a rule to stop future runs.

For local stdio MCP point your client at the virtual environment Python with the absolute path to ai/retail_mcp.py. Tools predict_week and group_searches operate only on supplied data.

## Verification

```sh
node --test tests/pilot*.mjs
python -m unittest ai.test_service ai.test_retrieval
python -m ai.benchmark
npm run check
npm test
```

API tests mock authentication and persistence. Verify real transaction rollback with a second store and simultaneous duplicate invoices in a disposable database before rollout. Check actual model outputs against labelled examples. The current version has no production tracing, background queue or automated quality dashboard.
