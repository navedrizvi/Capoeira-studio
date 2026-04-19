#!/usr/bin/env python3
"""Append a premium-review request to the local review queue."""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path


QUEUE = Path("review/queue/review_requests.jsonl")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--task-id", required=True)
    parser.add_argument("--lane", choices=["google", "codex", "human"], required=True)
    parser.add_argument("--summary", required=True)
    parser.add_argument("--artifact-dir", default="")
    parser.add_argument("--needs-code-review", action="store_true")
    args = parser.parse_args()

    QUEUE.parent.mkdir(parents=True, exist_ok=True)
    item = {
        "task_id": args.task_id,
        "lane": args.lane,
        "summary": args.summary,
        "artifact_dir": args.artifact_dir,
        "needs_code_review": args.needs_code_review,
        "status": "queued",
        "attempt_count": 0,
        "rate_limit_error_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    with QUEUE.open("a", encoding="utf-8") as f:
        f.write(json.dumps(item, sort_keys=True) + "\n")

    print(f"queued {args.lane} review for {args.task_id}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
