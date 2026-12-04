#!/usr/bin/env bash
# Пережимает все ролики из папки src в web-формат и делает постеры.
# Требуется ffmpeg. Запуск: bash encode.sh
set -e

SRC="$(dirname "$0")/src"
OUT="$(dirname "$0")/video"
mkdir -p "$OUT"

shopt -s nullglob nocaseglob
for f in "$SRC"/*.{mov,mp4,mkv,avi,webm}; do
  name="$(basename "${f%.*}")"
  echo "→ $name"

  ffmpeg -y -i "$f" \
    -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p \
    -profile:v high -level 4.1 \
    -vf "scale='min(1920,iw)':-2" \
    -movflags +faststart \
    -c:a aac -b:a 128k -ac 2 \
    "$OUT/$name.mp4"

  # постер: кадр на 2-й секунде
  ffmpeg -y -ss 2 -i "$OUT/$name.mp4" -frames:v 1 -q:v 3 "$OUT/$name.jpg"
done

echo "готово → $OUT"
du -sh "$OUT"
