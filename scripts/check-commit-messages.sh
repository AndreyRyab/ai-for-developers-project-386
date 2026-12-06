#!/usr/bin/env bash
set -euo pipefail

message=$(mktemp)
trap 'rm -f "$message"' EXIT

git rev-list --no-merges HEAD | while read -r commit; do
  # Apply the policy to commits made in a tree that has adopted the hook.
  hook=$(git ls-tree "$commit" -- .githooks/commit-msg)
  if [[ -z $hook ]]; then
    continue
  fi
  git show -s --format=%B "$commit" > "$message"
  if ! hk util check-conventional-commit "$message"; then
    echo "Invalid commit message in $commit" >&2
    exit 1
  fi
done
