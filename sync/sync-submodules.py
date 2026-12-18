#!/usr/bin/env python3
"""Keep the vendored muse-auto-approve submodule pointer in sync.

Compares the gitlink pinned in robertpelloni/muse-userscript (path
vendor/muse-auto-approve) against the upstream repo's current HEAD.

  check mode (default): prints UP-TO-DATE / UPDATE-AVAILABLE / ERROR
      exit codes: 0 = up to date (or bump applied), 2 = update
      available (check mode only), 3 = error.
  --apply: if upstream moved, create the gitlink-bump commit on main
      via the GitHub Git Data API and verify by read-back.

All GitHub access goes through the registered PAT connector helper
(authenticated, api.github.com only). Upstream HEAD is read with
`git ls-remote <url>` (a pure network query — nothing is checked out
or executed locally), falling back to the REST API. No local clone of
either repo is required and no third-party code is ever run.
"""
import json, subprocess, sys

HELPER = "/home/hatch/workspace/custom-connectors/custom.github-pat/bin/github_api.py"
REPO = "robertpelloni/muse-userscript"
UPSTREAM = "homieyangg/muse-auto-approve"
UPSTREAM_URL = "https://github.com/homieyangg/muse-auto-approve.git"
SUB_PATH = "vendor/muse-auto-approve"


def api(method, path, body=None):
    args = ["python3", HELPER, "request", method, path]
    if body is not None:
        bf = "/tmp/sync-submodules-body.json"
        with open(bf, "w") as f:
            json.dump(body, f)
        args += ["--body-file", bf]
    out = subprocess.run(args, capture_output=True, text=True)
    try:
        d = json.loads(out.stdout)
    except Exception:
        return 0, None
    return d.get("status", 0), d.get("body")


def upstream_head():
    try:
        out = subprocess.run(["git", "ls-remote", UPSTREAM_URL, "HEAD"],
                             capture_output=True, text=True, timeout=60)
        sha = out.stdout.split()[0].strip()
        if len(sha) == 40:
            return sha
    except Exception:
        pass
    status, body = api("GET", f"/repos/{UPSTREAM}/commits?per_page=1")
    if status == 200 and body:
        return body[0]["sha"]
    return None


def pinned_sha():
    status, body = api("GET", f"/repos/{REPO}/contents/{SUB_PATH}?ref=main")
    if status == 200 and body and body.get("type") == "submodule":
        return body["sha"]
    return None


def apply_bump(new_sha):
    status, ref = api("GET", f"/repos/{REPO}/git/refs/heads/main")
    if status != 200:
        return None
    base_commit = ref["object"]["sha"]
    status, commit = api("GET", f"/repos/{REPO}/git/commits/{base_commit}")
    if status != 200:
        return None
    base_tree = commit["tree"]["sha"]
    status, tree = api("POST", f"/repos/{REPO}/git/trees", {
        "base_tree": base_tree,
        "tree": [{"path": SUB_PATH, "mode": "160000",
                  "type": "commit", "sha": new_sha}]})
    if status != 201:
        return None
    msg = (f"chore(submodule): bump muse-auto-approve to {new_sha[:7]}\n\n"
           f"Automated sync: upstream {UPSTREAM} HEAD moved; "
           f"vendor/muse-auto-approve gitlink updated to {new_sha}.")
    status, newcommit = api("POST", f"/repos/{REPO}/git/commits", {
        "message": msg, "tree": tree["sha"], "parents": [base_commit]})
    if status != 201:
        return None
    status, upd = api("PATCH", f"/repos/{REPO}/git/refs/heads/main",
                      {"sha": newcommit["sha"], "force": False})
    if status != 200:
        return None
    if pinned_sha() != new_sha:  # read-back verification
        return None
    return newcommit["sha"]


def main():
    apply_mode = "--apply" in sys.argv
    head = upstream_head()
    pinned = pinned_sha()
    if not head or not pinned:
        print(f"ERROR: could not read upstream HEAD ({head}) "
              f"or pinned gitlink ({pinned})")
        return 3
    if head == pinned:
        print(f"UP-TO-DATE pinned={pinned} upstream={head}")
        return 0
    print(f"UPDATE-AVAILABLE pinned={pinned} upstream={head}")
    if not apply_mode:
        return 2
    commit = apply_bump(head)
    if not commit:
        print("ERROR: bump commit failed or failed read-back verification")
        return 3
    print(f"BUMPED pinned={pinned} -> {head} commit={commit}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
