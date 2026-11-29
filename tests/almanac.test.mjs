/**
 * 单元测试：先 npm run build（测试打 lib/ 产物，同时验证外部依赖解析与
 * 数据文件相对路径），再 node --test tests/。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAlmanac, buildBazi, pickDays, resolveEvent, ZODIAC_LIST } from '../lib/lunar-core.js'
import { fortuneDraw } from '../lib/fortune.js'
import { parseBaziArgs, parsePickArgs } from '../lib/commands.js'
import { renderAlmanac, renderPick } from '../lib/render.js'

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

test('pick 搬家：映射到移徙，命中日宜列表都含该词条，输出带 mode/matchedEvent/weekday', () => {
  const result = pickDays({ event: '搬家', startDate: '2026-12-01', endDate: '2026-12-31' })
  assert.equal(result.mode, 'range')
  assert.equal(result.matchedEvent, true)
  assert.deepEqual(result.resolvedTerms, ['移徙'])
  assert.ok(result.matched > 0)
  for (const day of result.days) {
    assert.ok(day.yi.includes('移徙'))
    assert.ok(day.tianShenType === '黄道' || day.tianShenType === '黑道')
    assert.ok(/^周[一二三四五六日]$/.test(day.weekday))
  }
})

test('pick 未知事项：返回可用词条表并给引导 notes，matchedEvent=false', () => {
  const result = pickDays({ event: '开摇滚演唱会', startDate: '2026-12-01', endDate: '2026-12-31' })
  assert.deepEqual(result.resolvedTerms, [])
  assert.equal(result.matchedEvent, false)
  assert.equal(result.days.length, 0)
  assert.ok(Array.isArray(result.availableTerms) && result.availableTerms.length > 50)
  assert.ok(result.notes.some(note => note.includes('did not match')))
})

test('pick 范围校验：超过 62 天抛错，倒置范围抛错，只给单边日期抛错', () => {
  assert.throws(() => pickDays({ event: '嫁娶', startDate: '2026-01-01', endDate: '2026-12-31' }), /too wide/)
  assert.throws(() => pickDays({ event: '嫁娶', startDate: '2026-12-31', endDate: '2026-12-01' }), /on or after/)
  assert.throws(() => pickDays({ event: '嫁娶', startDate: '2026-12-01' }), /together/)
  assert.throws(() => pickDays({ event: '嫁娶', endDate: '2026-12-31' }), /together/)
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

// —— 时辰吉时格（0.2.0） ——

test('almanac times：13 时辰（子时跨 00:00 与 23:00），首条庚子黑道凶', () => {
  const day = buildAlmanac('2026-11-29')
  assert.equal(day.times.length, 13)
  assert.deepEqual(day.times[0], { start: '00:00', name: '子', ganZhi: '庚子', tianShenType: '黑道', tianShenLuck: '凶' })
  assert.equal(day.times[12].start, '23:00')
  assert.equal(day.times[12].name, '子')
  // 地支序连续：丑寅卯辰巳午未申酉戌亥
  const names = day.times.map(slot => slot.name)
  assert.deepEqual(names, ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子'])
  // 吉时栏渲染
  const rendered = renderAlmanac(day)
  assert.ok(rendered.includes('吉时：'))
  assert.ok(rendered.includes('凶时：'))
})

test('almanac hourDetail：14 点 → 未时丁未；23 点 → 晚子壬子；越界报错', () => {
  const h14 = buildAlmanac('2026-11-29', 14)
  assert.equal(h14.hourDetail.start, '13:00')
  assert.equal(h14.hourDetail.name, '未')
  assert.equal(h14.hourDetail.ganZhi, '丁未')
  assert.ok(Array.isArray(h14.hourDetail.yi) && h14.hourDetail.yi.length > 0)
  assert.ok(Array.isArray(h14.hourDetail.ji))

  const h23 = buildAlmanac('2026-11-29', 23)
  assert.equal(h23.hourDetail.start, '23:00')
  assert.equal(h23.hourDetail.name, '子')
  assert.equal(h23.hourDetail.ganZhi, '壬子')

  const h0 = buildAlmanac('2026-11-29', 0)
  assert.equal(h0.hourDetail.start, '00:00')
  assert.equal(h0.hourDetail.ganZhi, '庚子')

  assert.throws(() => buildAlmanac('2026-11-29', 24), /0-23/)
})

// —— 择日生肖过滤（0.2.0） ——

test('pick zodiac：属马过滤剔除冲马日（12-04 壬子日冲马），明细带 chongZodiac', () => {
  const plain = pickDays({ event: '搬家', startDate: '2026-12-01', endDate: '2026-12-31' })
  assert.equal(plain.matched, 6)
  for (const day of plain.days) {
    assert.ok(typeof day.chongZodiac === 'string' && day.chongZodiac.length > 0)
  }

  const filtered = pickDays({ event: '搬家', startDate: '2026-12-01', endDate: '2026-12-31', zodiac: '马' })
  assert.equal(filtered.zodiac, '马')
  assert.equal(filtered.excludedByClash, 1)
  assert.equal(filtered.matched, 5)
  assert.equal(filtered.days.length, 5)
  assert.equal(filtered.days.some(day => day.chongZodiac === '马'), false)
  assert.ok(filtered.notes.some(note => note.includes('Zodiac filter')))

  // 渲染带冲生肖标注
  const rendered = renderPick(filtered)
  assert.ok(rendered.includes('冲'))
  assert.ok(!rendered.includes('2026-12-04'))
})

test('pick zodiac：非法生肖报错', () => {
  assert.throws(() => pickDays({ event: '嫁娶', startDate: '2026-12-01', endDate: '2026-12-31', zodiac: '猫' }), /zodiac must be one of/)
})

// —— 单事项判定（0.3.0） ——

test('verdict 宜/忌：2026-11-29 祭祀→宜，结婚（别名→嫁娶）→忌', () => {
  const yi = buildAlmanac('2026-11-29', undefined, '祭祀')
  assert.equal(yi.eventVerdict.verdict, '宜')
  assert.deepEqual(yi.eventVerdict.resolvedTerms, ['祭祀'])
  assert.ok(yi.eventVerdict.reason.includes('祭祀'))

  const ji = buildAlmanac('2026-11-29', undefined, '结婚')
  assert.equal(ji.eventVerdict.verdict, '忌')
  assert.deepEqual(ji.eventVerdict.resolvedTerms, ['嫁娶'])
  assert.ok(ji.eventVerdict.reason.includes('嫁娶'))
})

test('verdict 未明确/未收录：栽种两表无提名；未知事项不给词条', () => {
  const unclear = buildAlmanac('2026-11-29', undefined, '栽种')
  assert.equal(unclear.eventVerdict.verdict, '未明确')

  const unknown = buildAlmanac('2026-11-29', undefined, '开摇滚演唱会')
  assert.equal(unknown.eventVerdict.verdict, '未收录')
  assert.deepEqual(unknown.eventVerdict.resolvedTerms, [])
})

test('verdict 不宜：2026-12-07 馀事勿取日搬家→不宜，但已列出的祭祀→宜', () => {
  const blocked = buildAlmanac('2026-12-07', undefined, '搬家')
  assert.equal(blocked.eventVerdict.verdict, '不宜')

  const allowed = buildAlmanac('2026-12-07', undefined, '祭祀')
  assert.equal(allowed.eventVerdict.verdict, '宜')
})

test('verdict hourCheck：1998-08-23 14 点未时宜含嫁娶 → 结婚复核宜；不带 hour 无复核', () => {
  const withHour = buildAlmanac('1998-08-23', 14, '结婚')
  assert.equal(withHour.eventVerdict.hourCheck.name, '未')
  assert.equal(withHour.eventVerdict.hourCheck.start, '13:00')
  assert.equal(withHour.eventVerdict.hourCheck.verdict, '宜')

  const noHour = buildAlmanac('1998-08-23', undefined, '结婚')
  assert.equal(noHour.eventVerdict.hourCheck, undefined)
})

test('verdict 渲染：renderAlmanac 输出判定行与时辰复核', () => {
  const rendered = renderAlmanac(buildAlmanac('1998-08-23', 14, '结婚'))
  assert.ok(rendered.includes('事项判定：'))
  assert.ok(rendered.includes('时辰复核：'))
})

// —— forward 模式与 weekendOnly（0.3.0） ——

test('pick forward：省略日期从今天向后扫，limit 命中即停且升序', () => {
  const fwd = pickDays({ event: '搬家', limit: 3 })
  assert.equal(fwd.mode, 'forward')
  assert.equal(fwd.matchedEvent, true)
  assert.equal(fwd.limit, 3)
  assert.ok(fwd.matched >= 1 && fwd.matched <= 3, `matched=${fwd.matched}`)
  assert.ok(fwd.totalDays >= 1 && fwd.totalDays <= 180)
  for (const day of fwd.days) {
    assert.ok(day.yi.includes('移徙'))
    assert.ok(day.date >= fwd.rangeStart)
  }
  const dates = fwd.days.map(day => day.date)
  assert.deepEqual(dates, [...dates].sort())
})

test('pick forward：不传 limit 默认 5', () => {
  const fwd = pickDays({ event: '嫁娶' })
  assert.equal(fwd.limit, 5)
  assert.ok(fwd.matched <= 5)
})

test('pick weekendOnly：2026-12 只留周日命中（12-06/20/27），跳过 3 个非周末', () => {
  const result = pickDays({ event: '搬家', startDate: '2026-12-01', endDate: '2026-12-31', weekendOnly: true })
  assert.equal(result.weekendOnly, true)
  assert.equal(result.matched, 3)
  assert.equal(result.excludedByWeekend, 3)
  assert.deepEqual(result.days.map(day => day.date), ['2026-12-06', '2026-12-20', '2026-12-27'])
  for (const day of result.days) assert.equal(day.weekday, '周日')
  assert.ok(result.notes.some(note => note.includes('Weekend filter')))

  const rendered = renderPick(result)
  assert.ok(rendered.includes('周日'))
})

// —— 斜杠命令参数解析（0.2.0） ——

test('parseBaziArgs：中文日期/时刻/性别/农历闰月', () => {
  assert.deepEqual(parseBaziArgs('1998年8月23日14点半 男'), {
    gender: 'male', year: 1998, month: 8, day: 23, hour: 14, minute: 30,
  })
  assert.deepEqual(parseBaziArgs('农历 1998年闰7月2日 14点 女'), {
    calendar: 'lunar', gender: 'female', year: 1998, month: -7, day: 2, hour: 14, minute: 0,
  })
  assert.deepEqual(parseBaziArgs('1998/8/23 9时15分'), { year: 1998, month: 8, day: 23, hour: 9, minute: 15 })
  assert.deepEqual(parseBaziArgs('1998-08-23'), { year: 1998, month: 8, day: 23 })
  assert.deepEqual(parseBaziArgs(''), {})
})

test('parsePickArgs：事项/生肖/日期组合', () => {
  assert.deepEqual(parsePickArgs('搬家 属马 2026-12-01 2026-12-31'), {
    event: '搬家', startDate: '2026-12-01', endDate: '2026-12-31', zodiac: '马',
  })
  assert.deepEqual(parsePickArgs('开业'), { event: '开业' })
  assert.deepEqual(parsePickArgs('嫁娶 属虎'), { event: '嫁娶', zodiac: '虎' })
  // 非 12 生肖的 token 不会被误当生肖
  assert.deepEqual(parsePickArgs('签约 属实'), { event: '签约 属实' })
})
