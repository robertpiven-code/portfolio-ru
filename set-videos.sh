#!/usr/bin/env bash
# Подставляет ссылки на видео вместо локальных путей video/xxx.mp4
#
#   bash set-videos.sh "https://github.com/robertpiven-code/portfolio-ru/releases/download/v1"
#
# Обратная операция (вернуть локальные пути):
#   bash set-videos.sh video

set -e
BASE="${1:?Укажи базу: URL релиза или слово video}"
cd "$(dirname "$0")"

count=0
for f in *.html; do
  before=$(grep -c 'data-mp4="' "$f" 2>/dev/null || true)
  # меняем префикс у всех data-mp4, оставляя имя файла
  perl -0pi -e "s{data-mp4=\"[^\"]*?/([^/\"\?]+\.mp4)}{data-mp4=\"$BASE/\$1}g" "$f"
  [ "$before" -gt 0 ] && echo "  $f — $before"
  count=$((count + before))
done

echo
echo "Готово: $count сменённых ссылок, база → $BASE"
