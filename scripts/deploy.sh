#!/bin/sh
# Publish the site: commit any changes, push to master, wait for Vercel to deploy it.
#
#   npm run deploy                       -> asks for a short description
#   npm run deploy -- "New hero image"   -> uses that as the commit message
set -e
cd "$(dirname "$0")/.."

SITE="https://www.lucybloomfield.com.au"
REPO="lucybloomfield/personal-site"

branch=$(git branch --show-current)
if [ "$branch" != "master" ]; then
  echo "You're on '$branch'. The live site publishes from master, so switch with: git switch master"
  exit 1
fi

# Pasted design exports often embed images as base64; move them into wip/img/ first.
if grep -l 'data:image/[a-z+.-]*;base64' wip/*.html >/dev/null 2>&1; then
  echo "Moving embedded images into img/ ..."
  python3 scripts/extract-images.py
fi

git add -A
if git diff --cached --quiet; then
  echo "No local changes to commit."
else
  echo "Changes going live:"
  git diff --cached --stat
  msg="$*"
  if [ -z "$msg" ]; then
    printf "Describe this update (Enter for 'Update site'): "
    read -r msg || true
  fi
  git commit -q -m "${msg:-Update site}"
fi

git pull -q --rebase origin master
if [ -z "$(git log origin/master..HEAD --oneline)" ]; then
  echo "Nothing new to publish. Live site: $SITE"
  exit 0
fi
git push -q origin master
echo "Pushed. Waiting for Vercel to deploy..."

# Vercel reports each deployment back to GitHub as a commit status.
if command -v gh >/dev/null 2>&1; then
  sha=$(git rev-parse HEAD)
  sleep 5
  for _ in $(seq 1 36); do
    status=$(gh api "repos/$REPO/commits/$sha/status" --jq '[.statuses[] | select(.context | test("vercel"; "i"))][0].state // "pending"' 2>/dev/null || echo unknown)
    case "$status" in
      success) echo "Live: $SITE"; exit 0 ;;
      failure|error) echo "Vercel reported a failed deployment. See https://vercel.com/magicmarketer/personal-site/deployments"; exit 1 ;;
    esac
    sleep 5
  done
  echo "Still deploying. Check https://vercel.com/magicmarketer/personal-site/deployments"
else
  echo "Usually live within a minute: $SITE"
fi
