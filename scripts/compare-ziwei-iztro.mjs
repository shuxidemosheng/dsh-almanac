#!/usr/bin/env node
/**
 * 紫微斗数对拍：iztro 2.7.1（MIT，https://github.com/SylarLong/iztro）→ tests/fixtures/ziwei-iztro.json。
 *
 * 底本是什么
 * ----------
 * iztro 是社区规模较大的开源紫微排盘库（MIT，4460★ 量级；0.6.1 起就是本仓库紫微的对照源）。
 * 本仓库 src/ziwei.ts 是另一套独立实现；本脚本用 iztro 现场排盘，把「星曜/庙旺/四化/十二神/大限/
 * 流年/小限」提取成期望值，再与本地 lib/ziwei.js（buildZiweiAtClock）逐盘逐宫比对，0 差异才算通过。
 * 比对结果固化为 tests/fixtures/ziwei-iztro.json，CI 里的测试直接读夹具自证（CI 不装 iztro）。
 *
 * iztro 怎么来（dev-only，不进运行时依赖 / package.json）
 * ---------------------------------------------------
 *   mkdir -p "$TEMP/almanac-ziwei-ref" && cd "$TEMP/almanac-ziwei-ref"
 *   npm init -y && npm i iztro@2.7.1
 * 然后回到仓库根：
 *   IZTRO_PATH="$TEMP/almanac-ziwei-ref" node scripts/compare-ziwei-iztro.mjs --check   # 只对照
 *   IZTRO_PATH="$TEMP/almanac-ziwei-ref" node scripts/compare-ziwei-iztro.mjs --write   # 对照并刷新夹具
 * 未设 IZTRO_PATH 时按仓库根 node_modules 解析 iztro（`npm i --no-save iztro@2.7.1` 亦可）。
 *
 * 口径对齐（与 src/ziwei.ts 一致，见 0.6.1 / 0.40.0 HANDOFF）
 * ---------------------------------------------------------
 * - iztro `astro.bySolar(date, timeIndex, gender, fixLeap=true)`：fixLeap=true 即折中法（闰月
 *   初一至十五按本月、十六至三十按下月），对应我们的 leapMonthRule='split'。
 * - timeIndex 0..12：0 早子、1 丑、2 寅…11 亥、12 晚子；本脚本把 0-23 时折算成 timeIndex。
 * - 宫名：iztro 的「仆役」在本仓库叫「交友」，提取时统一映射为「交友」。
 * - 流年：取目标年（ziweiYear）的 6 月 1 日调 iztro `horoscope()`（年中，农历年/立春口径一致）；
 *   流年命宫 = 流年地支所在宫（= iztro yearly.earthlyBranch）；流年四化取 yearly.mutagen。
 * - 小限：iztro 的 horoscope().age（nominalAge 虚岁 + earthlyBranch 小限宫）。
 */
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FIXTURE = path.join(REPO, 'tests', 'fixtures', 'ziwei-iztro.json')

/** 对照盘（覆盖：阳男/阳女、土五局、闰月折中法两例、春节当天换年、当代盘）。 */
const CASES = [
  { date: '1998-08-23', hour: 14, gender: 'male', ziweiYear: 2026 },
  { date: '1998-08-23', hour: 14, gender: 'female', ziweiYear: 2026 },
  { date: '1990-05-15', hour: 10, gender: 'male', ziweiYear: 2026 },
  { date: '2020-06-20', hour: 8, gender: 'male', ziweiYear: 2026 },   // 农历闰四月廿九（折中法按下月）
  { date: '2014-10-28', hour: 10, gender: 'female', ziweiYear: 2026 }, // 农历闰九月初五（折中法按本月）
  { date: '2017-01-28', hour: 10, gender: 'male', ziweiYear: 2026 },   // 春节当天（紫微正月初一换年）
  { date: '2026-12-27', hour: 14, gender: 'female', ziweiYear: 2026 },
]

const BRANCH_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const PALACE_NAME_MAP = { 仆役: '交友' }

/** 0-23 时 → iztro timeIndex（0 早子 / 1 丑 … 11 亥 / 12 晚子）。 */
function timeIndexOf(hour) {
  return hour === 23 ? 12 : Math.floor((hour + 1) / 2)
}

function loadIztro() {
  const iztroRoot = process.env.IZTRO_PATH || REPO
  const require = createRequire(path.join(iztroRoot, 'package.json'))
  return require('iztro')
}

/** 用 iztro 排一盘，提取期望值（结构即夹具格式）。 */
function expectationOf(astro, c) {
  const [y, m, d] = c.date.split('-').map(Number)
  const genderZh = c.gender === 'male' ? '男' : '女'
  const a = astro.bySolar(`${y}-${m}-${d}`, timeIndexOf(c.hour), genderZh, true, 'zh-CN')
  const h = a.horoscope(`${c.ziweiYear}-06-01`)
  const starOf = s => ({ name: s.name, brightness: s.brightness || '', hua: s.mutagen || '' })
  const palaces = [...a.palaces]
    .sort((p, q) => BRANCH_ORDER.indexOf(p.earthlyBranch) - BRANCH_ORDER.indexOf(q.earthlyBranch))
    .map(p => ({
      branch: p.earthlyBranch,
      name: PALACE_NAME_MAP[p.name] || p.name,
      ganZhi: p.heavenlyStem + p.earthlyBranch,
      majorStars: p.majorStars.map(starOf),
      minorStars: p.minorStars.map(starOf),
      changSheng: p.changsheng12,
      boShi: p.boshi12,
      jiangQian: p.jiangqian12,
      suiQian: p.suiqian12,
      daXian: p.decadal.range,
    }))
  return {
    date: c.date,
    hour: c.hour,
    gender: c.gender,
    ziweiYear: c.ziweiYear,
    wuXingJu: a.fiveElementsClass,
    mingGong: a.earthlyBranchOfSoulPalace,
    shenGong: a.earthlyBranchOfBodyPalace,
    mingZhu: a.soul,
    shenZhu: a.body,
    palaces,
    liuNian: {
      year: c.ziweiYear,
      ganZhi: h.yearly.heavenlyStem + h.yearly.earthlyBranch,
      age: h.age.nominalAge,
      mingGong: h.yearly.earthlyBranch,
      siHua: {
        lu: h.yearly.mutagen[0],
        quan: h.yearly.mutagen[1],
        ke: h.yearly.mutagen[2],
        ji: h.yearly.mutagen[3],
      },
    },
    xiaoXian: { age: h.age.nominalAge, branch: h.age.earthlyBranch },
  }
}

/** 逐盘逐宫对照：返回差异列表（空数组 = 完全一致）。 */
function compareChart(chart, exp) {
  const diffs = []
  const eq = (ours, theirs, label) => {
    if (ours !== theirs) diffs.push(`${label}: ours=${JSON.stringify(ours)} iztro=${JSON.stringify(theirs)}`)
  }
  eq(chart.wuXingJu, exp.wuXingJu, 'wuXingJu')
  eq(chart.mingGong, exp.mingGong, 'mingGong')
  eq(chart.shenGong, exp.shenGong, 'shenGong')
  eq(chart.mingZhu, exp.mingZhu, 'mingZhu')
  eq(chart.shenZhu, exp.shenZhu, 'shenZhu')
  const ours = new Map(chart.palaces.map(p => [p.branch, p]))
  for (const ep of exp.palaces) {
    const op = ours.get(ep.branch)
    if (!op) { diffs.push(`palace ${ep.branch}: missing`); continue }
    eq(op.name, ep.name, `${ep.branch}.name`)
    eq(op.ganZhi, ep.ganZhi, `${ep.branch}.ganZhi`)
    eq(op.changSheng, ep.changSheng, `${ep.branch}.changSheng`)
    eq(op.boShi, ep.boShi, `${ep.branch}.boShi`)
    eq(op.jiangQian, ep.jiangQian, `${ep.branch}.jiangQian`)
    eq(op.suiQian, ep.suiQian, `${ep.branch}.suiQian`)
    eq(op.daxian, `${ep.daXian[0]}-${ep.daXian[1]}`, `${ep.branch}.daxian`)
    const expStars = new Map([...ep.majorStars, ...ep.minorStars].map(s => [s.name, s]))
    const expMajor = new Set(ep.majorStars.map(s => s.name))
    const ourStars = new Map(op.stars.map(s => [s.name, s]))
    for (const [name, os] of ourStars) {
      const es = expStars.get(name)
      if (!es) { diffs.push(`${ep.branch}.${name}: not in iztro`); continue }
      // 庙旺只对主星对拍：iztro 给部分辅煞（文昌/文曲/火铃/羊陀）也标了亮度，
      // 本仓库按设计「只标主星」（0.40.0），辅煞亮度不比对。
      if (expMajor.has(name)) eq(os.brightness || '', es.brightness || '', `${ep.branch}.${name}.brightness`)
      eq(os.hua || '', es.hua || '', `${ep.branch}.${name}.hua`)
    }
    for (const name of expStars.keys()) {
      if (!ourStars.has(name)) diffs.push(`${ep.branch}.${name}: missing in ours`)
    }
  }
  if (chart.liuNian && exp.liuNian) {
    eq(chart.liuNian.ganZhi, exp.liuNian.ganZhi, 'liuNian.ganZhi')
    eq(chart.liuNian.age, exp.liuNian.age, 'liuNian.age')
    eq(chart.liuNian.mingGong, exp.liuNian.mingGong, 'liuNian.mingGong')
    for (const k of ['lu', 'quan', 'ke', 'ji']) eq(chart.liuNian.siHua[k], exp.liuNian.siHua[k], `liuNian.siHua.${k}`)
  }
  if (chart.xiaoXian && exp.xiaoXian) {
    eq(chart.xiaoXian.age, exp.xiaoXian.age, 'xiaoXian.age')
    eq(chart.xiaoXian.branch, exp.xiaoXian.branch, 'xiaoXian.branch')
  }
  return diffs
}

async function main() {
  const write = process.argv.includes('--write')
  const { astro } = loadIztro()
  const { buildZiweiAtClock } = await import('../lib/lunar-core.js')
  if (!existsSync(path.join(REPO, 'lib', 'lunar-core.js'))) {
    console.error('lib/lunar-core.js 不存在：先在仓库根执行 npm run build')
    process.exit(2)
  }

  const cases = CASES.map(c => expectationOf(astro, c))
  let totalDiffs = 0
  for (const exp of cases) {
    const [y, m, d] = exp.date.split('-').map(Number)
    const chart = buildZiweiAtClock({
      year: y, month: m, day: d, hour: exp.hour, minute: 0,
      gender: exp.gender, ziweiYear: exp.ziweiYear,
    })
    const diffs = compareChart(chart, exp)
    totalDiffs += diffs.length
    console.log(`${exp.date} ${exp.hour}时 ${exp.gender} ${exp.ziweiYear}: ${diffs.length === 0 ? 'OK' : `${diffs.length} diffs`}`)
    for (const line of diffs.slice(0, 10)) console.log(`  - ${line}`)
  }
  console.log(`total cases=${cases.length} diffs=${totalDiffs}`)

  if (write) {
    const payload = {
      source: 'iztro@2.7.1 (MIT, https://github.com/SylarLong/iztro) — generated by scripts/compare-ziwei-iztro.mjs',
      generatedAt: new Date().toISOString().slice(0, 10),
      cases,
    }
    writeFileSync(FIXTURE, JSON.stringify(payload, null, 1) + '\n', 'utf8')
    console.log(`written ${FIXTURE}`)
  }
  process.exit(totalDiffs === 0 ? 0 : 1)
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
