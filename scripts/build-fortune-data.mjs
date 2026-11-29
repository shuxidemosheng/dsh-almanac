/**
 * 签文数据准备脚本（仅开发期运行，不进发布包）。
 *
 * 用法：node scripts/build-fortune-data.mjs <guanyin-lingqian 仓库路径> [输出文件]
 *   仓库路径：git clone https://github.com/yumi966/guanyin-lingqian 的本地副本（MIT 许可）。
 *
 * 流程：读 index.html → 截取 window.SIGNS = [...] 的 JSON 数组 →
 *       繁体转简体（opencc-js，一次性构建期转换）→
 *       输出 data/guanyin-100.json（id/title/level/poem/gloss/xiang/items）。
 *
 * 数据来源声明：签文整理自民间流传电子文本（该仓库 DATA_NOTICE.md），不同版本存在
 * 差异；本插件原样采用并附"仅供参考"免责声明，不声称任何官方出处。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const OpenCC = require('opencc-js')

const repo = process.argv[2]
const out = process.argv[3] ?? 'data/guanyin-100.json'
if (!repo) {
  console.error('usage: node scripts/build-fortune-data.mjs <repo-path> [out-file]')
  process.exit(1)
}

const converter = OpenCC.Converter({ from: 't', to: 'cn' })
// 转换对象可以是字符串或嵌套结构（opencc-js 支持递归处理数组/对象）。
const t2s = (value) => converter(value)

const html = readFileSync(`${repo}/index.html`, 'utf8')
const startMark = 'window.SIGNS = '
const start = html.indexOf(startMark)
if (start < 0) throw new Error('SIGNS array not found in index.html')
const arrStart = html.indexOf('[', start)
const arrEnd = html.indexOf('\n];', arrStart)
if (arrStart < 0 || arrEnd < 0) throw new Error('SIGNS array bounds not found')
// arrEnd 指向 '\n];' 的 \n；+2 才把 ']' 一并包含进切片。
const signs = JSON.parse(html.slice(arrStart, arrEnd + 2))

const records = signs.map((sign) => ({
  id: sign.id,
  title: t2s(sign.title),
  level: t2s(sign.level ?? ''),
  // 签诗四句合并成一行（分句间用逗号/句号原样保留），便于工具输出单行展示。
  poem: t2s(sign.poem.join('，')),
  gloss: t2s(sign.gloss ?? ''),
  xiang: t2s(sign.xiang ?? ''),
  // 分项断语（交易/婚姻/求财…），键值都转简体。
  items: Object.fromEntries(
    Object.entries(sign.items ?? {}).map(([key, value]) => [t2s(key), t2s(value)]),
  ),
}))

// 完整性自检：100 签、编号连续、签诗非空。
if (records.length !== 100) throw new Error(`expected 100 signs, got ${records.length}`)
const ids = records.map((record) => record.id)
for (let i = 1; i <= 100; i++) {
  if (!ids.includes(i)) throw new Error(`missing sign #${i}`)
}
for (const record of records) {
  if (!record.title || !record.poem) throw new Error(`sign #${record.id} missing title/poem`)
}

writeFileSync(out, JSON.stringify(records, null, 2) + '\n', 'utf8')
const levels = {}
for (const record of records) levels[record.level] = (levels[record.level] ?? 0) + 1
console.log(`wrote ${records.length} signs to ${out}`)
console.log('levels:', JSON.stringify(levels))
