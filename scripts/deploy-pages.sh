#!/usr/bin/env bash
#
# 把构建产物发布到 pages.gay
#
# pages.gay 不跑构建，它只把某个分支的**根目录**当站点根。
# 所以做法是：本地构建，把 dist/ 的内容作为那个分支的唯一一次提交推上去。
# 每次都是孤儿提交 + --force：产物没有值得追溯的历史，
# 而 45MB 的图片逐次累积会让仓库迅速膨胀到没法克隆。
#
# 用法：
#   scripts/deploy-pages.sh
#   PAGES_BRANCH=main scripts/deploy-pages.sh     # 用户站（pages 仓库）用 main
#   PAGES_REMOTE=pages scripts/deploy-pages.sh
#
set -euo pipefail

REMOTE="${PAGES_REMOTE:-pages}"
BRANCH="${PAGES_BRANCH:-pages}"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! git remote get-url "$REMOTE" >/dev/null 2>&1; then
  echo "找不到 remote '$REMOTE'。先加上，例如：" >&2
  echo "  git remote add $REMOTE https://git.gay/<用户名>/<仓库>.git" >&2
  exit 1
fi

echo "==> 构建"
npm run build

# .domains 是 pages.gay 的自定义域名文件（不是 CNAME）。放在项目根即可，
# 这里复制进产物；没有就跳过。
[ -f .domains ] && cp .domains dist/.domains

SRC_REF="$(git rev-parse --short HEAD)"
WORKTREE="$ROOT/.pages-publish"
TMP_BRANCH="pages-publish-$$"

cleanup() {
  git worktree remove --force "$WORKTREE" >/dev/null 2>&1 || true
  rm -rf "$WORKTREE"
  git branch -D "$TMP_BRANCH" >/dev/null 2>&1 || true
}
trap cleanup EXIT

rm -rf "$WORKTREE"

echo "==> 生成孤儿提交"
git worktree add --detach "$WORKTREE" >/dev/null
git -C "$WORKTREE" checkout --orphan "$TMP_BRANCH" >/dev/null 2>&1
git -C "$WORKTREE" rm -rf --quiet . >/dev/null 2>&1 || true

# 拷 dist 的内容，不是 dist 目录本身
cp -R dist/. "$WORKTREE"/

git -C "$WORKTREE" add -A
git -C "$WORKTREE" commit -q -m "Deploy $SRC_REF ($(date -u +%Y-%m-%dT%H:%M:%SZ))"

echo "==> 推送到 $REMOTE/$BRANCH（覆盖该分支）"
git -C "$WORKTREE" push --force "$REMOTE" "HEAD:refs/heads/$BRANCH"

echo "==> 完成。pages.gay 有缓存，几分钟后生效；Ctrl+Shift+R 可强制刷新。"
