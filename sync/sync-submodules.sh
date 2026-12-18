#!/bin/sh
# Check (or, with --apply, perform) a sync of the vendored
# muse-auto-approve submodule pointer in robertpelloni/muse-userscript.
#
#   sync/sync-submodules.sh           dry run: report only
#   sync/sync-submodules.sh --apply   bump the gitlink if upstream moved
#
# Exit codes: 0 = up to date / bump applied, 2 = update available
# (dry run), 3 = error. All work is done by sync-submodules.py through
# the GitHub API — no local clone is touched and no vendored code runs.
exec python3 "$(dirname "$0")/sync-submodules.py" "$@"
