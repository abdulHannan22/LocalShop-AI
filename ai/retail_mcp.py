"""Local stdio interface. Deliberately excludes writes and customer records."""
from mcp.server.fastmcp import FastMCP
from service import forecast, run

mcp = FastMCP('LocalShop analytics')


@mcp.tool()
def predict_week(units: list[int]) -> dict:
    """Forecast next week from 56 daily sold counts, oldest first."""
    if len(units) != 56 or min(units) < 0:
        raise ValueError('Supply 56 non-negative daily totals')
    return forecast(units)


@mcp.tool()
def group_searches(queries: list[str]) -> dict:
    """Cluster up to 200 anonymized shopping queries."""
    if not 1 <= len(queries) <= 200 or not all(0 < len(q.strip()) <= 500 for q in queries):
        raise ValueError('Invalid queries')
    return run(dict(op='cluster', texts=queries))


if __name__ == '__main__':
    mcp.run()
