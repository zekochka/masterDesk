import os
import requests
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("GITHUB_TOKEN")
OWNER = os.getenv("GITHUB_OWNER")
REPO = os.getenv("GITHUB_REPO")

BASE_URL = f"https://api.github.com/repos/{OWNER}/{REPO}"

HEADERS = {
    "Authorization": f"Bearer {TOKEN}",
    "Accept": "application/vnd.github+json"
}


def get_data(endpoint, params=None):
    results = []
    url = f"{BASE_URL}/{endpoint}"
    params = {**(params or {}), "per_page": 100}

    while url:
        response = requests.get(
            url,
            headers=HEADERS,
            params=params,
            timeout=30
        )
        response.raise_for_status()

        payload = response.json()

        if isinstance(payload, dict):
            results.extend(payload["workflow_runs"])
        else:
            results.extend(payload)

        url = response.links.get("next", {}).get("url")
        params = None

    return results


def get_issues():
    data = get_data("issues", {"state": "all"})
    return [i for i in data if "pull_request" not in i]


def get_pull_requests():
    return get_data("pulls", {"state": "all"})


def get_commits():
    return get_data("commits")


if __name__ == "__main__":
    issues = get_issues()
    pulls = get_pull_requests()
    commits = get_commits()

    opened = [i for i in issues if i["state"] == "open"]
    closed = [i for i in issues if i["state"] == "closed"]
    merged = [p for p in pulls if p["merged_at"]]

    print(f"Repository: {OWNER}/{REPO}")
    print(f"Total issues: {len(issues)}")
    print(f"Open issues: {len(opened)}")
    print(f"Closed issues: {len(closed)}")
    print(f"Pull requests: {len(pulls)}")
    print(f"Merged PR: {len(merged)}")
    print(f"Commits: {len(commits)}")

    print("\n--- ISSUES ---")

    for issue in issues:
        print(
            f'#{issue["number"]} | '
            f'{issue["state"]} | '
            f'{issue["title"]}'
        )