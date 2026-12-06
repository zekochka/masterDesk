import json
from datetime import datetime, timedelta
from pathlib import Path
from github_data import get_issues, get_pull_requests, get_commits


start = input("Начало спринта (YYYY-MM-DD): ")
end = input("Конец спринта (YYYY-MM-DD): ")

start_date = datetime.strptime(start, "%Y-%m-%d")
end_date = datetime.strptime(end, "%Y-%m-%d") + timedelta(days=1)


def in_period(date):
    if not date:
        return False

    date = datetime.fromisoformat(
        date.replace("Z", "+00:00")
    ).replace(tzinfo=None)

    return start_date <= date < end_date


issues = get_issues()
pulls = get_pull_requests()
commits = get_commits()

created = [i for i in issues if in_period(i["created_at"])]
closed = [i for i in issues if in_period(i["closed_at"])]
merged = [p for p in pulls if in_period(p["merged_at"])]

sprint_commits = [
    c for c in commits
    if in_period(c["commit"]["committer"]["date"])
]

facts = {
    "project": "MasterDesk",
    "period": {
        "start": start,
        "end": end
    },
    "metrics": {
        "created_issues": len(created),
        "closed_issues": len(closed),
        "merged_pull_requests": len(merged),
        "commits": len(sprint_commits)
    },
    "completed_tasks": [
        {"number": i["number"], "title": i["title"]}
        for i in closed
    ],
    "merged_pull_requests": [
        {"number": p["number"], "title": p["title"]}
        for p in merged
    ]
}

Path("reports").mkdir(exist_ok=True)

filename = f"reports/facts_{start}_{end}.json"

with open(filename, "w", encoding="utf-8") as f:
    json.dump(facts, f, ensure_ascii=False, indent=4)

print(json.dumps(facts, ensure_ascii=False, indent=4))
print(f"\nSaved: {filename}")