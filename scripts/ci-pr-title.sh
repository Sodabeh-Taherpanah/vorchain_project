#!/usr/bin/env bash
# PR title gate (ADR-0009): the squash-merge commit uses the PR title, so it must be a Conventional
# Commit. GitHub derives a default title from the branch name ("feat/contact-form" becomes
# "Feat/contact form"), which can never pass. So an invalid title is repaired from the headline of
# the PR's first commit, which lefthook already linted locally; only if that fails too, the job fails.
#
# Inputs (env, never inlined into the workflow, so a crafted title cannot inject commands):
#   PR_TITLE, PR_NUMBER, REPO; `gh` needs GH_TOKEN with pull-requests: write.
set -uo pipefail

lint() { printf '%s\n' "$1" | pnpm exec commitlint "${@:2}"; }

if lint "$PR_TITLE" >/dev/null 2>&1; then
  echo "PR title is a valid Conventional Commit."
  exit 0
fi

candidate=$(gh api "repos/$REPO/pulls/$PR_NUMBER/commits?per_page=1" \
  --jq '.[0].commit.message | split("\n")[0]' 2>/dev/null || true)

if [ -n "$candidate" ] && lint "$candidate" >/dev/null 2>&1 &&
  gh api --method PATCH "repos/$REPO/pulls/$PR_NUMBER" -f title="$candidate" >/dev/null 2>&1; then
  echo "::notice::The PR title was not a Conventional Commit. Set it from the first commit."
  echo "New title: $candidate"
  exit 0
fi

echo "::error::The PR title is not a Conventional Commit (type(scope): summary) and could not be repaired."
lint "$PR_TITLE" --verbose || true
exit 1
