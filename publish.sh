#!/usr/bin/env bash
set -euo pipefail

REMOTE_URL="${1:-}"

if [[ -z "$REMOTE_URL" ]]; then
  echo "Usage: ./publish.sh <github-repo-url>"
  echo "Example: ./publish.sh git@github.com:your-name/obs-ai-media-workbench-template.git"
  exit 1
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Please run this script from the repository root."
  exit 1
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
fi

git branch -M main

if [[ "${NO_GIT_PROXY:-}" == "1" ]]; then
  git -c http.proxy= -c https.proxy= push -u origin main
else
  git push -u origin main
fi
