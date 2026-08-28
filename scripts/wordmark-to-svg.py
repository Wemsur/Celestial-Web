#!/usr/bin/env python3
"""把首屏字标从字体轮廓烤成 SVG 组件（src/components/Wordmark.vue）。

为什么不直接 @font-face 用字体：Old English Text MT 是 Monotype 的商业字体，
把 ttf 作为站点资源公开托管等于再分发。烤成轮廓之后页面里没有字体软件，
只有一张「这两个词长这样」的图，也没人能从站点把字体扒回去。
见 docs/ASSETS.md 的「字标」一节。

用法（字体不在仓库里，从本机字体目录或安装包里指一个）：

    python scripts/wordmark-to-svg.py <字体.ttf> [文字]

生成的组件是内联 `<svg fill="currentColor">`，所以字标颜色仍然跟着
`text-contrast` 走（主题色一节改 `--brand-hue` 时它一起变），
也不额外多一个请求。
"""

import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'components' / 'Wordmark.vue'
# 轮廓保留三位小数：em 方格是 2048，1/1000 em 远小于任何屏幕像素。
PRECISION = 3


def kern_pairs(font: TTFont) -> dict:
    """老字体的字距在 'kern' 表里（这一支没有 GPOS）。"""
    if 'kern' not in font:
        return {}
    pairs = {}
    for table in font['kern'].kernTables:
        pairs.update(table.kernTable)
    return pairs


def build(font_path: Path, text: str) -> str:
    font = TTFont(font_path)
    upem = font['head'].unitsPerEm
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()
    widths = font['hmtx']
    kern = kern_pairs(font)

    names = []
    for ch in text:
        name = cmap.get(ord(ch))
        if name is None:
            raise SystemExit(f'字体里没有这个字符：{ch!r}')
        names.append(name)

    # 一次量出实际墨迹范围，viewBox 按墨迹裁紧 —— 字标要按视觉尺寸排版，
    # 留着字体自带的上下留白会让「6rem 高」名不副实。
    from fontTools.pens.boundsPen import BoundsPen

    x = 0
    placed = []
    for i, name in enumerate(names):
        placed.append((name, x))
        x += widths[name][0]
        if i + 1 < len(names):
            x += kern.get((name, names[i + 1]), 0)
    advance = x

    minx = miny = float('inf')
    maxx = maxy = float('-inf')
    for name, ox in placed:
        bp = BoundsPen(glyphs)
        glyphs[name].draw(bp)
        if bp.bounds is None:  # space
            continue
        x0, y0, x1, y1 = bp.bounds
        minx = min(minx, x0 + ox)
        maxx = max(maxx, x1 + ox)
        miny = min(miny, y0)
        maxy = max(maxy, y1)

    width = maxx - minx
    height = maxy - miny

    # y 轴翻转（字体是 y 向上，SVG 是 y 向下），同时把墨迹左上角挪到原点
    paths = []
    for name, ox in placed:
        pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v, PRECISION)))
        tpen = TransformPen(pen, (1, 0, 0, -1, ox - minx, maxy))
        glyphs[name].draw(tpen)
        d = pen.getCommands()
        if d:
            paths.append(d)

    d = ' '.join(paths)
    ratio = round(width / height, 4)
    vb = f'0 0 {round(width, PRECISION)} {round(height, PRECISION)}'

    return f'''<script setup lang="ts">
/**
 * 首屏字标 `Celestial Launcher`。
 *
 * 这是**字体轮廓烤出来的路径**，不是活字体：Old English Text MT 是 Monotype
 * 的商业字体，把 ttf 托管到站点上等于再分发，所以页面里只留轮廓。
 * 由 `scripts/wordmark-to-svg.py` 生成，**不要手改**——要换文字或字体就重跑脚本。
 *
 * `fill="currentColor"` 且是内联 SVG（不是 `<img>`），所以颜色照旧继承
 * `text-contrast`，主题色一节改 `--brand-hue` 时字标跟着变。
 *
 * 尺寸由外部给 `width`（rem），高度按墨迹的真实比例算 —— viewBox 是按墨迹
 * 裁紧的，没有字体自带的上下留白，所以 `width` 就是字标看起来的宽度。
 *
 * 字体度量：upem {upem}，文字 {text!r}，墨迹 {round(width)} × {round(height)}，
 * 宽高比 {ratio}。
 */

const props = defineProps<{{ width: number }}>()

/** 墨迹宽高比，由生成脚本量出 */
const RATIO = {ratio}
</script>

<template>
  <svg
    :width="`${{props.width}}rem`"
    :height="`${{Math.round((props.width / RATIO) * 1000) / 1000}}rem`"
    viewBox="{vb}"
    fill="currentColor"
    role="img"
    aria-label="{text}"
    class="block"
  >
    <path d="{d}" />
  </svg>
</template>
'''


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    font_path = Path(sys.argv[1])
    text = sys.argv[2] if len(sys.argv) > 2 else 'Celestial Launcher'
    OUT.write_text(build(font_path, text), encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}  ({OUT.stat().st_size / 1024:.1f} KB)')


if __name__ == '__main__':
    main()
