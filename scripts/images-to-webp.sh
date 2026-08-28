#!/usr/bin/env bash
#
# 把 src/assets/images/ 下的截图转成 WebP
#
# 这些图是 2560×1440 的界面截图，无损 PNG 合计 51MB —— 站点一共 12 节，
# 光背景滚轮就有 9 张，用 PNG 发布等于让访客为看不出的差别下载十几倍的数据。
#
# q=92 的有损 WebP 对界面文字仍然是「看不出来」的档位（实测 background-9
# 4.5MB → 357KB，chinese-1 322KB → 68KB），所以统一用它。
# 需要更狠可以调低 QUALITY，但界面小字在 85 以下会开始发糊。
#
# 不转 src/assets/brand/steve.png：那是 64×64 的皮肤图，靠 CSS 裁出 8×8 的
# 头像格，有损压缩会把像素边缘糊掉；而且它只有 1.3KB，压了也没意义。
#
# 用法：scripts/images-to-webp.sh   （幂等；已经有同名 .webp 且比 png 新就跳过）
#
set -euo pipefail

QUALITY="${QUALITY:-92}"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIR="$ROOT/src/assets/images"

command -v ffmpeg >/dev/null || { echo "需要 ffmpeg" >&2; exit 1; }

shopt -s nullglob
total_before=0
total_after=0

for png in "$DIR"/*.png; do
  webp="${png%.png}.webp"
  before=$(stat -c%s "$png")

  if [ ! -f "$webp" ] || [ "$png" -nt "$webp" ]; then
    ffmpeg -hide_banner -loglevel error -y -i "$png" \
      -c:v libwebp -lossless 0 -quality "$QUALITY" -compression_level 6 \
      "$webp"
  fi

  after=$(stat -c%s "$webp")
  total_before=$((total_before + before))
  total_after=$((total_after + after))
  printf '%-28s %7s KB -> %6s KB\n' "$(basename "$png")" \
    "$((before / 1024))" "$((after / 1024))"

  rm -f "$png"
done

printf '\n合计 %s KB -> %s KB（%s%%）\n' \
  "$((total_before / 1024))" "$((total_after / 1024))" \
  "$((total_after * 100 / total_before))"
