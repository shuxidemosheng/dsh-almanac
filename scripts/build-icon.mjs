/**
 * 图标生成脚本（仅开发期运行，不进发布包）。
 *
 * 把书法字体的"吉"字形转成 SVG 矢量路径嵌入 icon.svg——SVG 以 <img> 渲染时
 * 加载不了外部字体，font-family 方案在其他用户机器上会退化为宋体，
 * 只有转路径才能保证毛笔字效果到处一致。
 *
 * 用法：node scripts/build-icon.mjs [字体文件] [输出文件]
 *   默认字体：C:/Windows/Fonts/STXINGKA.TTF（华文行楷，毛笔行书）。
 *   依赖：opentype.js（devDependency，仅本脚本用）。
 *
 * 设计：纯白圆角方块底 + 红色「吉」字（2026-11-29 用户定稿配色）。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'

const fontPath = process.argv[2] ?? 'C:/Windows/Fonts/STXINGKA.TTF'
const outFile = process.argv[3] ?? 'icon.svg'

const buffer = readFileSync(fontPath)
// Node 的 Buffer 是 Uint8Array 的子类，但 opentype.parse 需要 ArrayBuffer 视图。
const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
const font = opentype.parse(arrayBuffer)
// 中文字体的 name 表常缺 Windows-英文条目，兜底取任意语言的名字。
const family = font.names?.fontFamily ?? {}
console.log('font:', family.en ?? Object.values(family)[0] ?? 'unknown')

// 提取"吉"字形轮廓（字号 100，位置先放原点再按包围盒居中）。
const glyphPath = font.getPath('吉', 0, 0, 100)
const bbox = glyphPath.getBoundingBox()
const glyphWidth = bbox.x2 - bbox.x1
const glyphHeight = bbox.y2 - bbox.y1

// 画布 512×512，圆角方块留 40px 边距（与旧版一致）；字形目标占约 300px 高，
// 居中后视觉重心略上提（毛笔字下部留白多一点更稳）。
const size = 512
const targetHeight = 300
const scale = targetHeight / glyphHeight
const centerX = size / 2
const centerY = size / 2 - 10

const transform = `translate(${(centerX - (bbox.x1 + glyphWidth / 2) * scale).toFixed(2)} ${(centerY - (bbox.y1 + glyphHeight / 2) * scale).toFixed(2)}) scale(${scale.toFixed(4)})`
const pathData = glyphPath.toPathData(2)

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <!-- 纯白圆角底 + 红色毛笔「吉」（字形来自 ${family.en ?? Object.values(family)[0] ?? fontPath}，已转路径不依赖系统字体） -->
  <rect x="40" y="40" width="432" height="432" rx="88" fill="#FFFFFF"/>
  <g transform="${transform}" fill="#C63A32">
    <path d="${pathData}"/>
  </g>
</svg>
`

writeFileSync(outFile, svg, 'utf8')
console.log(`wrote ${outFile}: glyph ${glyphWidth.toFixed(1)}x${glyphHeight.toFixed(1)} @100upm, scale ${scale.toFixed(3)}, ${(svg.length / 1024).toFixed(1)}KiB`)
