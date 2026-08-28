#!/usr/bin/env bash
#
# 把演示视频压成适合「滚动擦洗」的形态
#
# ScrubVideo 从不调用 play()，只在滚动时 seek。这决定了三件事：
#
# 1. **关键帧要密。** seek 到任意时间点，解码器得从前一个关键帧开始解。
#    录屏原片是 1 秒一个关键帧（24 帧一个 GOP），细粒度擦洗时容易看到卡顿。
#    这里压到 12 帧（0.5 秒）一个，代价是码率上去一点。
#    再密（g=3）文件会涨到 7.7MB，比原片还大，不值得。
# 2. **音轨是纯废重。** 元素带 muted，永远不出声，而原片带一条 320kbps AAC。
#    连同录屏软件塞进来的 data track 一起去掉（-an -sn -dn）。
# 3. **moov 必须在前面**（+faststart），否则浏览器要先把整个文件拉完才能 seek。
#
# 原片移到 media-src/（已在 .gitignore 里），所以可以随时改参数重压。
#
# 用法：scripts/video-optimize.sh
#
set -euo pipefail

CRF="${CRF:-20}"
GOP="${GOP:-12}"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/src/assets/video/migration.mp4"
SRC="$ROOT/media-src/migration.mp4"

command -v ffmpeg >/dev/null || { echo "需要 ffmpeg" >&2; exit 1; }

# 第一次运行时把原片挪进 media-src/
if [ ! -f "$SRC" ]; then
  [ -f "$OUT" ] || { echo "找不到源视频：$OUT 或 $SRC" >&2; exit 1; }
  mkdir -p "$(dirname "$SRC")"
  mv "$OUT" "$SRC"
  echo "原片已移到 media-src/migration.mp4（不入库）"
fi

before=$(stat -c%s "$SRC")

ffmpeg -hide_banner -loglevel error -y -i "$SRC" \
  -an -sn -dn \
  -c:v libx264 -preset slow -crf "$CRF" \
  -g "$GOP" -keyint_min "$GOP" -sc_threshold 0 \
  -pix_fmt yuv420p -movflags +faststart \
  "$OUT"

after=$(stat -c%s "$OUT")
printf 'migration.mp4  %s KB -> %s KB（crf=%s, gop=%s, 无音轨）\n' \
  "$((before / 1024))" "$((after / 1024))" "$CRF" "$GOP"
