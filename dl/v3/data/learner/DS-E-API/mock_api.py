"""A local imitation of a paginated payments API for DF-E-L007 (fictional; no network, no API key).

    from mock_api import MockPaymentsAPI
    api = MockPaymentsAPI("mock_payments.json")
    status, headers, body = api.get(page=1, limit=25)

- status 200: body = {"page": n, "limit": k, "next_page": n+1 or None, "data": [...]}
- status 429: too many requests; headers["Retry-After"] says how many seconds to wait (first call of page 3)
- status 500: server error on the first two calls of page 5 (a third call succeeds)
- One record is returned on two pages (the last record of page 4 is repeated at the start of page 5), as happens when
  data shifts between page requests. Pages are counted from 1. `api.calls` records every call made.
The API never really sleeps: pass your own sleep function to your client and record the waits instead."""
import json


class MockPaymentsAPI:
    def __init__(self, path):
        with open(path, encoding="utf-8") as f:
            self.records = json.load(f)["records"]
        self.calls = []
        self._seen = {}

    def get(self, page=1, limit=25):
        self.calls.append((page, limit))
        n = self._seen[(page, limit)] = self._seen.get((page, limit), 0) + 1
        if page == 3 and n == 1:
            return 429, {"Retry-After": "2"}, {"error": "rate limited"}
        if page == 5 and n <= 2:
            return 500, {}, {"error": "temporary server error"}
        start = (page - 1) * limit
        data = list(self.records[start:start + limit])
        if page == 5 and start > 0 and start <= len(self.records):
            data = [self.records[start - 1]] + data
        last = start + limit >= len(self.records)
        return 200, {}, {"page": page, "limit": limit, "next_page": None if last else page + 1, "data": data}
