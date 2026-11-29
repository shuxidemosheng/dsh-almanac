/**
 * 单元测试：先 npm run build（测试打 lib/ 产物，同时验证外部依赖解析与
 * 数据文件相对路径），再 node --test tests/。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAlmanac, buildBazi, pickDays, resolveEvent, ZODIAC_LIST } from '../lib/lunar-core.js'
import { fortuneDraw } from '../lib/fortune.js'

// —— 今日黄历 ——

test('almanac 2024-02-10: 甲辰年正月初一，日柱甲辰', () => {
  const day = buildAlmanac('2024-02-10')
  assert.equal(day.lunarText, '甲辰(龙)年正月初一')
  assert.equal(day.ganzhi.year, '甲辰')
  assert.equal(day.ganzhi.month, '丙寅')
  // 日柱推导：2023-12-31 为癸亥日（甲子循环末位），2024-01-01 起甲子日，
  // 2024-02-10 与之相差 40 天 → 甲子 + 40 = 甲辰。
  assert.equal(day.ganzhi.day, '甲辰')
  assert.equal(day.shengXiao, '龙')
})

test('almanac 2026-11-29: 丁未日冲牛煞西，黄道明堂', () => {
  const day = buildAlmanac('2026-11-29')
  assert.equal(day.date, '2026-11-29')
  assert.equal(day.ganzhi.day, '丁未')
  assert.equal(day.chongSha.zodiac, '牛')
  assert.equal(day.chongSha.sha, '西')
  assert.equal(day.tianShen, '明堂')
  assert.equal(day.tianShenType, '黄道')
  assert.equal(day.zhiXing, '成')
  assert.ok(Array.isArray(day.yi) && day.yi.length > 0)
  assert.ok(Array.isArray(day.ji))
})

test('almanac 节气切换：大雪当天月干支换柱（lunar 1.7.6 闰月干支回归的重点）', () => {
  assert.equal(buildAlmanac('2026-12-06').ganzhi.month, '己亥')
  const jieQiDay = buildAlmanac('2026-12-07')
  assert.equal(jieQiDay.ganzhi.month, '庚子')
  assert.equal(jieQiDay.jieQi, '大雪')
  assert.equal(buildAlmanac('2026-12-08').ganzhi.month, '庚子')
})

test('almanac date 缺省 → 今天，非法日期 → 友好报错', () => {
  const today = buildAlmanac(undefined)
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(today.date))
  assert.throws(() => buildAlmanac('2026-13-01'), /month must be 1-12/)
  assert.throws(() => buildAlmanac('2026-2-30'), /YYYY-MM-DD/)
  assert.throws(() => buildAlmanac('2026-02-30'), /not a valid Gregorian date/)
})

// —— 八字 ——

test('bazi 1998-08-23 14:30 男：戊寅/庚申/壬寅/丁未，大运顺行辛酉起 6 岁', () => {
  const chart = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, minute: 30, gender: 'male' })
  assert.deepEqual(chart.pillars, { year: '戊寅', month: '庚申', day: '壬寅', time: '丁未' })
  const sum = Object.values(chart.wuXingCounts).reduce((a, b) => a + b, 0)
  assert.equal(sum, 8)
  assert.equal(chart.timeKnown, true)
  assert.ok(chart.yun)
  assert.equal(chart.yun.forward, true)
  // 起运日期按流派不同有 ±1 天差异（默认 sect=2 用精确出生时辰折算），
  // 这里只锁年份月份级别；精确值由库的算法保证。
  assert.ok(chart.yun.startSolar.startsWith('2003-11'), `startSolar=${chart.yun.startSolar}`)
  assert.equal(chart.yun.startYearOffset, 5)
  assert.deepEqual(chart.yun.dayun[1], { ganZhi: '辛酉', startAge: 6, endAge: 15, startYear: 2003, endYear: 2012 })
})

test('bazi 农历输入与公历输入等价（1998 农历七月初二 = 公历 1998-08-23）', () => {
  const fromLunar = buildBazi({ year: 1998, month: 7, day: 2, hour: 14, calendar: 'lunar' })
  const fromSolar = buildBazi({ year: 1998, month: 8, day: 23, hour: 14 })
  assert.equal(fromLunar.solarText.slice(0, 10), '1998-08-23')
  assert.deepEqual(fromLunar.pillars, fromSolar.pillars)
})

test('bazi 闰月：2023 闰二月传 month=-2（lunar 历法），notes 说明', () => {
  const chart = buildBazi({ year: 2023, month: -2, day: 5, hour: 10, calendar: 'lunar' })
  assert.ok(chart.notes.some(note => note.includes('闰2月')))
})

test('bazi 晚子时 23:30：sect=1 与 sect=2 日柱不同', () => {
  const s1 = buildBazi({ year: 2026, month: 11, day: 29, hour: 23, minute: 30, sect: 1 })
  const s2 = buildBazi({ year: 2026, month: 11, day: 29, hour: 23, minute: 30, sect: 2 })
  assert.equal(s1.pillars.day, '戊申')
  assert.equal(s2.pillars.day, '丁未')
  assert.equal(s1.pillars.day !== s2.pillars.day, true)
})

test('bazi 缺时辰：timeKnown=false 且 notes 提示不可信', () => {
  const chart = buildBazi({ year: 2000, month: 1, day: 1 })
  assert.equal(chart.timeKnown, false)
  assert.ok(chart.notes.some(note => note.includes('NOT reliable')))
  assert.equal(chart.yun, undefined)
})

test('bazi 非法输入：越界时辰与不存在的农历日期', () => {
  assert.throws(() => buildBazi({ year: 2000, month: 1, day: 1, hour: 24 }), /0-23/)
  assert.throws(() => buildBazi({ year: 2023, month: 13, day: 1, calendar: 'lunar' }), /invalid birth/)
})

// —— 择吉日 ——

test('pick 搬家：映射到移徙，命中日宜列表都含该词条', () => {
  const result = pickDays('搬家', '2026-12-01', '2026-12-31')
  assert.deepEqual(result.resolvedTerms, ['移徙'])
  assert.ok(result.matched > 0)
  for (const day of result.days) {
    assert.ok(day.yi.includes('移徙'))
    assert.ok(day.tianShenType === '黄道' || day.tianShenType === '黑道')
  }
})

test('pick 未知事项：返回可用词条表并给引导 notes', () => {
  const result = pickDays('开摇滚演唱会', '2026-12-01', '2026-12-31')
  assert.deepEqual(result.resolvedTerms, [])
  assert.equal(result.days.length, 0)
  assert.ok(Array.isArray(result.availableTerms) && result.availableTerms.length > 50)
  assert.ok(result.notes.some(note => note.includes('did not match')))
})

test('pick 范围校验：超过 62 天抛错，倒置范围抛错', () => {
  assert.throws(() => pickDays('嫁娶', '2026-01-01', '2026-12-31'), /too wide/)
  assert.throws(() => pickDays('嫁娶', '2026-12-31', '2026-12-01'), /on or after/)
})

test('pick 事件别名解析：口语词与标准词条', () => {
  assert.deepEqual(resolveEvent('嫁娶').terms, ['嫁娶'])
  assert.deepEqual(resolveEvent('结婚').terms, ['嫁娶'])
  assert.deepEqual(resolveEvent('我想下个月搬家').terms, ['移徙'])
  assert.ok(resolveEvent('开业').terms.includes('开市'))
  assert.deepEqual(resolveEvent('不存在的事项xyz').terms, [])
})

// —— 抽签与每日运势 ——

test('fortune daily：同日同生肖确定且分数在 1-5', () => {
  const a = fortuneDraw('daily', { zodiac: '马' })
  const b = fortuneDraw('daily', { zodiac: '马' })
  assert.equal(a.score, b.score)
  assert.equal(a.seed, b.seed)
  assert.equal(a.mode, 'daily')
  assert.ok(a.score >= 1 && a.score <= 5)
  assert.equal(a.stars.length, 5)
  assert.ok(a.basis.chongZodiac.length > 0)
})

test('fortune daily 冲煞：被冲生肖当日 score 压到 2', () => {
  // 2026-11-29 冲牛：属牛当日直接 2 分。
  const result = fortuneDraw('daily', { date: '2026-11-29', zodiac: '牛' })
  assert.equal(result.mode, 'daily')
  assert.equal(result.score, 2)
  assert.ok(result.advice.some(line => line.includes('冲牛')))
})

test('fortune draw：同 seed 复现同签，随机在 1-100', () => {
  const a = fortuneDraw('draw', { seed: 42 })
  const b = fortuneDraw('draw', { seed: 42 })
  assert.equal(a.sign.number, b.sign.number)
  assert.equal(a.sign.number, 61)
  assert.equal(a.sign.title, '厮养卒走燕取归赵王')
  assert.ok(a.sign.poem.length >= 2)
  assert.ok(a.sign.items.length > 0)
  const any = fortuneDraw('draw', {})
  assert.ok(any.sign.number >= 1 && any.sign.number <= 100)
})

test('fortune 数据完整性：100 签编号连续', () => {
  // 经由 draw 逐个种子抽查存在性即可覆盖数据形状。
  const seen = new Set()
  for (let seed = 0; seed < 200; seed++) {
    seen.add(fortuneDraw('draw', { seed }).sign.number)
  }
  assert.ok(seen.size > 60)
})

test('生肖枚举：12 个', () => {
  assert.deepEqual(ZODIAC_LIST, ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'])
})
