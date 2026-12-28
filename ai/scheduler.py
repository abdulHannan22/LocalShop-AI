"""Run every 10 minutes from cron. Each store gets at most one alert per rule per IST day."""
import json
import os
import sys
import urllib.request

failed = False
for store in os.environ['PILOT_STORES'].split(','):
    try:
        req = urllib.request.Request('http://127.0.0.1:3000/api/pilot',
            json.dumps(dict(op='tick', store=store.strip())).encode(),
            {'Content-Type': 'application/json', 'X-Pilot': '1',
             'Authorization': 'Bearer ' + os.environ['PILOT_CRON_KEY']})
        with urllib.request.urlopen(req, timeout=30) as r:
            print(store, json.load(r))
    except OSError as exc:
        print(store, exc, file=sys.stderr)
        failed = True
sys.exit(int(failed))
