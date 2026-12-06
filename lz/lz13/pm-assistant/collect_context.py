import json
from pathlib import Path
from datetime import datetime, timedelta, timezone
from github_data import get_data, get_issues, get_pull_requests

issues = get_issues()
pulls = get_pull_requests()
comments = get_data("issues/comments")
runs = get_data("actions/runs")

now = datetime.now(timezone.utc)


def parse_date(value):
    return datetime.fromisoformat(
        value.replace("Z", "+00:00")
    )


def issue_details(i):
    return {
        "number": i["number"],
        "title": i["title"],
        "description": i["body"],
        "state": i["state"],
        "assignees": [
            a["login"] for a in i["assignees"]
        ],
        "labels": [
            l["name"] for l in i["labels"]
        ],
        "created_at": i["created_at"],
        "updated_at": i["updated_at"],
        "closed_at": i["closed_at"],
        "age_days": (
            now - parse_date(i["created_at"])
        ).days,
        "url": i["html_url"]
    }


for file in sorted(Path("reports").glob("facts_*.json")):

    facts = json.loads(file.read_text(encoding="utf-8"))

    start = parse_date(
        facts["period"]["start"] + "T00:00:00Z"
    )

    end = parse_date(
        facts["period"]["end"] + "T00:00:00Z"
    ) + timedelta(days=1)

    def in_period(value):
        return bool(value) and start <= parse_date(value) < end

    facts["current_snapshot_date"] = now.isoformat()

    facts["current_open_issues"] = [
        issue_details(i)
        for i in issues
        if i["state"] == "open"
    ]

    facts["closed_issues_details"] = [
        issue_details(i)
        for i in issues
        if in_period(i["closed_at"])
    ]

    facts["pull_request_details"] = [
        {
            "number": p["number"],
            "title": p["title"],
            "description": p["body"],
            "author": p["user"]["login"],
            "merged_at": p["merged_at"],
            "updated_at": p["updated_at"],
            "url": p["html_url"]
        }
        for p in pulls
        if in_period(p["merged_at"])
    ]

    facts["comments"] = [
        {
            "author": c["user"]["login"],
            "text": c["body"],
            "created_at": c["created_at"],
            "updated_at": c["updated_at"],
            "url": c["html_url"]
        }
        for c in comments
        if in_period(c["created_at"])
    ]

    facts["ci_runs"] = [
        {
            "name": r["name"],
            "branch": r["head_branch"],
            "status": r["status"],
            "result": r["conclusion"],
            "created_at": r["created_at"],
            "updated_at": r["updated_at"],
            "url": r["html_url"]
        }
        for r in runs
        if in_period(r["created_at"])
    ]

    facts["data_limitations"] = [
        "Issue descriptions and labels are current snapshots.",
        "Current open issues are not historical sprint states.",
        "GitHub Projects statuses are not collected.",
        "Deadlines and planned workload are not available."
    ]

    output = file.with_name(
        file.name.replace("facts_", "context_")
    )

    output.write_text(
        json.dumps(facts, ensure_ascii=False, indent=4),
        encoding="utf-8"
    )

    print(f"\nSaved: {output}")
    print("Open issues:", len(facts["current_open_issues"]))
    print("PR details:", len(facts["pull_request_details"]))
    print("Comments:", len(facts["comments"]))
    print("CI runs:", len(facts["ci_runs"]))