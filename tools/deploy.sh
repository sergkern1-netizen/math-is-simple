#!/usr/bin/env bash
# Выкладывает приложение на GitHub: код в ветку main, готовую страницу в ветку gh-pages.
# Рабочие записи (docs/, .claude/) и история локальных правок остаются на компьютере.
# Запуск: npm run deploy -- "Что изменилось"
set -euo pipefail
cd "$(dirname "$0")/.."

message="${1:?Напиши, что изменилось}"
remote=https://github.com/sergkern1-netizen/math-is-simple.git
private=(docs .claude)

[ -z "$(git status --porcelain)" ] || { echo "Есть незакоммиченные правки"; exit 1; }
# Проверки и сборка друг от друга не зависят, поэтому идут одновременно.
npm test & tests=$!
npm run build & build=$!
wait "$tests"; wait "$build"

export GIT_AUTHOR_NAME=sergkern1-netizen GIT_COMMITTER_NAME=sergkern1-netizen
export GIT_INDEX_FILE="$(git rev-parse --absolute-git-dir)/deploy-index"
trap 'rm -f "$GIT_INDEX_FILE"' EXIT

# Кладёт дерево новым коммитом поверх того, что уже выложено в этой ветке.
publish() {
  local tree=$1 branch=$2 parent commit
  parent=$(git ls-remote "$remote" "refs/heads/$branch" | cut -f1)
  if [ -n "$parent" ]; then
    git fetch --quiet "$remote" "$parent"
    [ "$(git rev-parse "$parent^{tree}")" != "$tree" ] || { echo "$branch: без изменений"; return; }
  fi
  commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "$message")
  git push --quiet "$remote" "$commit:refs/heads/$branch"
  echo "$branch: выложено"
}

git read-tree HEAD
git rm -r --quiet --cached --ignore-unmatch "${private[@]}"
publish "$(git write-tree)" main

# Без .nojekyll GitHub обрабатывает страницу своим сборщиком.
touch dist/.nojekyll
git read-tree --empty
git --work-tree=dist add --all --force .
publish "$(git write-tree)" gh-pages
