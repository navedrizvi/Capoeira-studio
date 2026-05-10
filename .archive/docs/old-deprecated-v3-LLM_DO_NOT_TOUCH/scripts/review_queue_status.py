#!/usr/bin/env python3
"""Print a compact status summary for queued review jobs."""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path


QUEUE = Path("review/queue/review_requests.jsonl")


def main() -> int:
    if not QUEUE.exists():
        print("review queue is empty")
        return 0

    rows = []
    with QUEUE.open(encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))

    by_lane = Counter(row.get("lane", "unknown") for row in rows)
    by_status = Counter(row.get("status", "unknown") for row in rows)

    print(f"total: {len(rows)}")
    print("by lane:", dict(sorted(by_lane.items())))
    print("by status:", dict(sorted(by_status.items())))

    for row in rows[-10:]:
        print(f"- {row['task_id']} [{row['lane']}/{row['status']}]: {row['summary']}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
