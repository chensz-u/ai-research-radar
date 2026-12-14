"""Public feeds are sorted newest first. Keep ties at a source's checkpoint."""

from datetime import datetime

from app.core.dates import as_utc, parse_datetime


def collect_page(results: list[dict], rows: list[dict], since: datetime | None) -> bool:
    """Return True if the source may have more records in the requested interval."""
    if since is None:
        results.extend(rows)  # The initial sync and the smoke CLI request one page.
        return False

    cutoff = as_utc(since)
    reached_older_row = False
    for row in rows:
        published = parse_datetime(row.get("published_at"))
        if published is not None and published < cutoff:
            reached_older_row = True
        else:
            results.append(row)
    return bool(rows) and not reached_older_row
