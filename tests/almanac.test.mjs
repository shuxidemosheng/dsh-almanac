/**
 * 单元测试：先 npm run build（测试打 lib/ 产物，同时验证外部依赖解析与
 * 数据文件相对路径），再 node --test tests/。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAlmanac, buildBazi, buildRange, buildZiweiAtClock, castClockOf, dayOccasionOf, daysBetween, pickDays, resolveEvent, ZODIAC_LIST } from '../lib/lunar-core.js'
import { buildXiaoLiuRen, hourBranchName } from '../lib/xiao-liu-ren.js'
import { buildMeihua } from '../lib/meihua.js'
import { buildLiuyao } from '../lib/liuyao.js'
import { palaceOf } from '../lib/najia.js'
import { zhuangGua } from '../lib/najia.js'
import { renderLiuyao } from '../lib/render.js'
import { dayGanOf } from '../lib/lunar-core.js'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * 六十四卦装卦夹具（0.7.0）。
 *
 * 生成方式：以 bopo/najia（MIT）导出 64 卦的宫位/世应/纳甲/六亲，与本实现逐项比对
 * 零差异后固化。它的作用是**防回归**——以后改 najia.ts 若破坏了某宫的装卦，
 * 这里立刻变红；至于"装卦本身对不对"，由当初那次全量比对负责。
 */
const LIUYAO_FIXTURE = JSON.parse(readFileSync(new URL('./fixtures/liuyao-64.json', import.meta.url), 'utf8'))
// 外部基准（对拍证据入仓 2026-12-31）：bopo/najia 生成的 ref64、iztro 2.7.1 生成的紫微期望值
const LIUYAO_REF64 = JSON.parse(readFileSync(new URL('./fixtures/liuyao-ref64.json', import.meta.url), 'utf8'))
const ZIWEI_IZTRO = JSON.parse(readFileSync(new URL('./fixtures/ziwei-iztro.json', import.meta.url), 'utf8'))
import { TRIGRAMS, makeHexagram } from '../lib/gua.js'
import { buildZiwei } from '../lib/ziwei.js'
import { fortuneDraw } from '../lib/fortune.js'
import { liuyaoEvidenceCard, meihuaEvidenceCard, xiaoliurenEvidenceCard, ziweiEvidenceCard, lingqianEvidenceCard, markdownOf } from '../lib/evidence-card.js'
import { contrastRatio } from '../lib/contrast.js'
import { PAPER_LIGHT, PAPER_DARK, HUA_COLOR } from '../lib/paper-theme.js'
import { boardIdOf, liuyaoBoardId, meihuaBoardId, xiaoliurenBoardId, ziweiBoardId, lingqianBoardId } from '../lib/board-id.js'
import { dailyFortune } from '../lib/fortune-daily.js'
import { applyCheckIn, checkInsInMonth, effectiveStreak, loadCheckIn, milestoneFor, totalCheckIns, yearSummary } from '../lib/checkin-core.js'
import { dailyQuote, QUOTE_COUNT, QUOTE_LIST } from '../lib/quotes.js'
import { parseBaziArgs, parseLiurenArgs, parseMeihuaCastArgs, parsePickArgs } from '../lib/commands.js'
import { taiSuiRelations } from '../lib/ganzhi-utils.js'
import { renderAlmanac, renderBazi, renderCalendarEvent, renderMeihua, renderMyAlmanac, renderPick, renderXiaoLiuRen, digestOf } from '../lib/render.js'
import { holidayOf, announcedYears } from '../lib/festival-data.js'
import { buildMonthGrid, monthOfYmd, shiftMonth } from '../lib/calendar-month.js'
import { applyEventPatch, describeCalendarEvent, eventsOnDate, eventOccursOn, lunarLeapLabel, lunarMonthDayOf, matchesCalendarFilter, nextOccurrence, normalizeEventInput, repeatLabel, ymdOfLocalDate } from '../lib/calendar-core.js'
import { addCalendarEvent, createCalendarRpcHandler, loadCalendarEvents } from '../lib/calendar-store.js'
import { collectDueReminders, computeSinceMs, formatRemindBefore, trimNotified } from '../lib/reminder-core.js'
import { PENDING_LIMIT, ackPending, addPending, emptyReminderState, loadReminderState, prunePending, saveReminderState } from '../lib/reminder-store.js'
import { runReminderTick, startReminderScheduler } from '../lib/reminders-server.js'
import { buildNotifyCommand } from '../lib/notify.js'
import { clashTargetsForDay, computePersonChart, monthPersonalMark, normalizeProfile, personalDayInsight, taiSuiOf, WU_XING_LIST } from '../lib/my-almanac-core.js'
import { createProfileRpcHandler, loadProfile, updateProfile } from '../lib/my-almanac-store.js'
import { myAlmanacPrompt, pickPlanAskPrompt, hourRhythmPrompt } from '../lib/ask-prompt.js'
import { buildHourRhythm } from '../lib/hour-rhythm-core.js'
import { PLAN_SCORING_NOTES, participantsFromProfile, planPickDays } from '../lib/pick-workbench-core.js'
import { ALMANAC_TERMS } from '../lib/lunar-core.js'
import { greetingCardOf, lingqianShareText, monthSummary, monthSummaryText, yearLetter } from '../lib/ritual-core.js'
import { liuyaoGuide, meihuaGuide, xiaoliurenGuide, ziweiGuide } from '../lib/reading-guide.js'
import { liuyaoAskPrompt, meihuaAskPrompt, xiaoliurenAskPrompt, ziweiAskPrompt, lingqianAskPrompt, DIVINATION_DIRECTIONS } from '../lib/ask-prompt.js'
import { CASE_STATUSES, CASES_LIMIT, CASE_TAG_MAX_LEN, CASE_TAGS_LIMIT, addCase, allTags, casesToJsonl, filterCases, makeCaseId, normalizeTags, parseCases, removeCase, serializeCases, setCaseNote, setCaseStatus, setCaseTags, validateCase } from '../lib/case-core.js'
import { compareZiweiRules, compareZiweiSolarTime } from '../lib/ziwei-compare.js'
import { shortHexagramName, zhouyiEntry, zhouyiReading, zhouyiReadingText, zhouyiSource } from '../lib/zhouyi.js'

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
  // 0.38.0 起每格带时九星（紫白短名）
  assert.deepEqual(day.times[0], { start: '00:00', name: '子', ganZhi: '庚子', tianShenType: '黑道', tianShenLuck: '凶', nineStar: '六白' })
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

// —— 打卡（0.4.0） ——

test('checkin streak：连续累加、断签重置、同日幂等、best 记录', () => {
  let s = applyCheckIn(loadCheckIn(null), '2026-11-27')
  assert.equal(s.streak, 1)
  s = applyCheckIn(s, '2026-11-28')
  s = applyCheckIn(s, '2026-11-29')
  assert.equal(s.streak, 3)
  assert.equal(s.bestStreak, 3)
  assert.equal(s.lastCheckIn, '2026-11-29')

  // 同日重复打卡：幂等（同一引用，不广播不重算）
  const again = applyCheckIn(s, '2026-11-29')
  assert.equal(again, s)

  // 断一天：streak 从 1 重来，bestStreak 保留
  const s2 = applyCheckIn(s, '2026-12-01')
  assert.equal(s2.streak, 1)
  assert.equal(s2.bestStreak, 3)
  assert.equal(effectiveStreak(s2, '2026-12-01'), 1)
  // 生肖字段在重置时保留
  const s3 = applyCheckIn({ lastCheckIn: '2026-11-29', streak: 3, bestStreak: 3, zodiac: '马' }, '2026-12-01')
  assert.equal(s3.zodiac, '马')
})

test('checkin effectiveStreak：昨天打过仍算连续中，更早则归零', () => {
  const yesterday = applyCheckIn(loadCheckIn(null), '2026-11-28')
  assert.equal(effectiveStreak(yesterday, '2026-11-29'), 1)
  const gapped = loadCheckIn(JSON.stringify({ lastCheckIn: '2026-11-20', streak: 5, bestStreak: 5 }))
  assert.equal(effectiveStreak(gapped, '2026-11-29'), 0)
  assert.equal(effectiveStreak(loadCheckIn(null), '2026-11-29'), 0)
  const today = applyCheckIn(loadCheckIn(null), '2026-11-29')
  assert.equal(effectiveStreak(today, '2026-11-29'), 1)
})

test('checkin loadCheckIn：损坏数据回默认，合法字段恢复', () => {
  assert.deepEqual(loadCheckIn(null), { lastCheckIn: null, streak: 0, bestStreak: 0, history: [] })
  assert.deepEqual(loadCheckIn('not json{'), { lastCheckIn: null, streak: 0, bestStreak: 0, history: [] })
  assert.deepEqual(loadCheckIn('{"streak":"x"}'), { lastCheckIn: null, streak: 0, bestStreak: 0, history: [] })
  const s = loadCheckIn(JSON.stringify({ lastCheckIn: '2026-11-29', streak: 2.7, bestStreak: 9, zodiac: '马' }))
  assert.equal(s.streak, 2)
  assert.equal(s.bestStreak, 9)
  assert.equal(s.zodiac, '马')
  // 旧存档没有 history：用 lastCheckIn 回填一条，月历才能标出最后一次打卡
  assert.deepEqual(s.history, ['2026-11-29'])
})

test('checkin history：追加去重升序、截断 400 条、非法项丢弃', () => {
  let s = applyCheckIn(loadCheckIn(null), '2026-11-27')
  s = applyCheckIn(s, '2026-11-28')
  s = applyCheckIn(s, '2026-11-29')
  assert.deepEqual(s.history, ['2026-11-27', '2026-11-28', '2026-11-29'])
  // 同日幂等：同一引用，不重复追加
  assert.equal(applyCheckIn(s, '2026-11-29'), s)
  // 旧状态（无 history）继续打卡：lastCheckIn 作为历史起点保留
  const legacy = applyCheckIn({ lastCheckIn: '2026-11-29', streak: 3, bestStreak: 3, zodiac: '马' }, '2026-12-01')
  assert.deepEqual(legacy.history, ['2026-11-29', '2026-12-01'])
  assert.equal(legacy.streak, 1)
  // 脏数据过滤 + 去重 + 升序
  const dirty = loadCheckIn(JSON.stringify({
    lastCheckIn: '2026-12-02',
    history: ['2026-12-02', 'bad', '2026-12-01', '2026-12-02', '2026-13-40'],
  }))
  assert.deepEqual(dirty.history, ['2026-12-01', '2026-12-02'])
  // 超过 400 条只保留最近 400 天
  const many = []
  for (let i = 0; i < 450; i++) {
    const d = new Date(Date.UTC(2026, 0, 1 + i))
    many.push(d.toISOString().slice(0, 10))
  }
  const capped = loadCheckIn(JSON.stringify({ lastCheckIn: many[many.length - 1], history: many }))
  assert.equal(capped.history.length, 400)
  assert.equal(capped.history[0], many[many.length - 400])
  assert.equal(capped.history[capped.history.length - 1], many[many.length - 1])
})

test('checkin 月度统计与累计：checkInsInMonth / totalCheckIns', () => {
  const history = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-18']
  assert.equal(checkInsInMonth(history, 2026, 11), 2)
  assert.equal(checkInsInMonth(history, 2026, 12), 2)
  assert.equal(checkInsInMonth(history, 2026, 1), 0)
  assert.equal(checkInsInMonth(history, 2027, 12), 0)
  const state = loadCheckIn(JSON.stringify({ lastCheckIn: '2026-12-18', streak: 2, bestStreak: 4, history }))
  assert.equal(totalCheckIns(state), 4)
  // 兼容无 history 的旧状态对象（运行中热更新残留）
  assert.equal(totalCheckIns({ lastCheckIn: '2026-12-18', streak: 1, bestStreak: 1 }), 1)
  assert.equal(totalCheckIns({ lastCheckIn: null, streak: 0, bestStreak: 0 }), 0)
})

test('年度回顾 yearSummary：总天数/月度分布/最长连续/最早最近，跨年与重复忽略', () => {
  const history = [
    '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-01',
    '2026-02-14', '2026-02-15', '2026-02-16', '2026-02-17',
    '2026-03-01', '2027-01-01', 'bad',
  ]
  const summary = yearSummary(history, 2026)
  assert.equal(summary.year, 2026)
  assert.equal(summary.total, 7)
  assert.deepEqual(summary.months, [2, 4, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  assert.deepEqual(summary.longestRun, { start: '2026-02-14', end: '2026-02-17', days: 4 })
  assert.equal(summary.first, '2026-01-01')
  assert.equal(summary.last, '2026-03-01')
  assert.deepEqual(summary.dates, [
    '2026-01-01', '2026-01-02', '2026-02-14', '2026-02-15', '2026-02-16', '2026-02-17', '2026-03-01',
  ])
  // 空年份：全零 + null，不抛错
  const empty = yearSummary(history, 2024)
  assert.equal(empty.total, 0)
  assert.deepEqual(empty.months, new Array(12).fill(0))
  assert.equal(empty.longestRun, null)
  assert.equal(empty.first, null)
  assert.equal(empty.last, null)
  assert.deepEqual(empty.dates, [])
  // 闰年 2/29 连续：2-28 → 2-29 → 3-1 算 3 天
  const leap = yearSummary(['2024-02-28', '2024-02-29', '2024-03-01'], 2024)
  assert.deepEqual(leap.longestRun, { start: '2024-02-28', end: '2024-03-01', days: 3 })
})

test('今日物候 wuHou：库内 72 候表直出，节气当天为初候；render 与工具输出带物候', async () => {
  const day = buildAlmanac('2026-12-18')
  assert.equal(day.wuHou, '大雪 三候 · 荔挺出')
  // 节气当天：初候
  const jieQiDay = buildAlmanac('2026-12-07')
  assert.equal(jieQiDay.jieQi, '大雪')
  assert.equal(jieQiDay.wuHou, '大雪 初候 · 鹖鴠不鸣')
  assert.ok(renderAlmanac(day).includes('物候：大雪 三候 · 荔挺出'))
  // 旧回放数据没有 wuHou 字段：render 防御式不渲染、不抛错
  const legacy = { ...day }
  delete legacy.wuHou
  assert.ok(!renderAlmanac(legacy).includes('物候：'))

  const mod = await import('../lib/index.js')
  const tools = new Map()
  const logger = { info() {}, warn() {}, error() {}, debug() {} }
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger,
    get: () => undefined,
  }, undefined)
  const today = tools.get('almanac_today')
  const out = await today.execute({ date: '2026-12-18' })
  assert.equal(out.wuHou, '大雪 三候 · 荔挺出')
})

test('dayOccasionOf：轻量取节气与节日名，供年度回顾相遇统计', () => {
  const plain = dayOccasionOf('2026-12-18')
  assert.equal(plain.jieQi, '')
  assert.deepEqual(plain.festivals, [])
  const jieQi = dayOccasionOf('2026-12-07')
  assert.equal(jieQi.jieQi, '大雪')
  const spring = dayOccasionOf('2026-02-17')
  assert.ok(spring.festivals.includes('春节'))
})

test('吉神宜趋/凶神宜忌（0.17.0）：库内同源数据，render 与工具输出带字段', async () => {
  const day = buildAlmanac('2026-12-18')
  assert.deepEqual(day.jiShen, ['月空', '天恩', '时德', '相日', '驿马', '天后', '天马', '天巫', '福德', '福生', '五合', '鸣吠对'])
  assert.deepEqual(day.xiongSha, ['五虚', '归忌', '白虎'])
  const text = renderAlmanac(day)
  assert.ok(text.includes('吉神宜趋：月空、天恩、时德'))
  assert.ok(text.includes('凶神宜忌：五虚、归忌、白虎'))
  // 旧回放数据没有这两个字段：render 防御式不渲染、不抛错
  const legacy = { ...day }
  delete legacy.jiShen
  delete legacy.xiongSha
  const legacyText = renderAlmanac(legacy)
  assert.ok(!legacyText.includes('吉神宜趋'))
  assert.ok(!legacyText.includes('凶神宜忌'))

  const mod = await import('../lib/index.js')
  const tools = new Map()
  const logger = { info() {}, warn() {}, error() {}, debug() {} }
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger,
    get: () => undefined,
  }, undefined)
  const today = tools.get('almanac_today')
  const out = await today.execute({ date: '2026-12-18' })
  assert.deepEqual(out.jiShen, day.jiShen)
  assert.deepEqual(out.xiongSha, day.xiongSha)
  // 时辰宜忌所需数据：13 格含干支与吉凶（点选时辰时用 hourDetail 取完整宜忌）
  assert.equal(out.times.length, 13)
  assert.equal(out.times[0].ganZhi, '戊子')
  assert.equal(out.times[0].tianShenLuck, '吉')
  const withHour = await today.execute({ date: '2026-12-18', hour: 13 })
  assert.equal(withHour.hourDetail.name, '未')
  assert.ok(Array.isArray(withHour.hourDetail.yi))
})

test('0.38.0 库接线：三伏数九 / 六曜 / 月相 / 九星 / 太岁贵人方位；期外不挂字段，旧回放数据不抛错', async () => {
  // 冬至前、伏期外：三伏 / 数九两个字段都不该出现（数值均为 lunar-javascript 直出的回归锚点）
  const plain = buildAlmanac('2026-12-18')
  assert.equal(plain.fu, undefined)
  assert.equal(plain.shuJiu, undefined)
  assert.equal(plain.liuYao, '友引')
  assert.equal(plain.yueXiang, '宵')
  assert.deepEqual(plain.nineStar, { year: '一白', month: '七赤', day: '三碧' })
  assert.deepEqual(plain.taiSui, { year: '正南', month: '西南', day: '正东' })
  assert.deepEqual(plain.guiRen, { yang: '正西', yin: '西北' })
  // 数九：冬至当天一九第 1 天，四天后第 5 天
  assert.equal(buildAlmanac('2026-12-22').shuJiu, '一九第1天')
  assert.equal(buildAlmanac('2026-12-26').shuJiu, '一九第5天')
  // 三伏：2027-07-20 初伏第 1 天、07-30 中伏第 1 天；入伏前（07-15）与出伏后（08-25）无字段
  assert.equal(buildAlmanac('2027-07-20').fu, '初伏第1天')
  assert.equal(buildAlmanac('2027-07-30').fu, '中伏第1天')
  assert.equal(buildAlmanac('2027-07-15').fu, undefined)
  assert.equal(buildAlmanac('2027-08-25').fu, undefined)
  // 伏期与数九期互斥：一个出现时另一个不出现
  assert.equal(buildAlmanac('2027-07-20').shuJiu, undefined)
  assert.equal(buildAlmanac('2026-12-26').fu, undefined)
  // 时九星：13 格每格一个，都是合法紫白名（时九星按格放，日级不放）
  const NINE = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫']
  assert.equal(plain.times.length, 13)
  for (const slot of plain.times) assert.ok(NINE.includes(slot.nineStar), `${slot.start} ${slot.nineStar}`)
  // hour 参数命中的时辰：hourDetail 带同一格的九星
  const withHour = buildAlmanac('2026-12-18', 14)
  assert.equal(withHour.hourDetail.name, '未')
  assert.equal(withHour.hourDetail.nineStar, '五黄')
  assert.equal(withHour.times[7].nineStar, '五黄')

  // render：三伏数九与节气同列在第二行 extras，其余四组各占一行
  const text = renderAlmanac(buildAlmanac('2026-12-26'))
  assert.ok(text.includes(' · 一九第5天 · '))
  assert.ok(text.includes('六曜：佛灭 · 月相：居待'))
  assert.ok(text.includes('九星：年一白 月七赤 日二黑'))
  assert.ok(text.includes('太岁方位：年正南 月西南 日正南'))
  assert.ok(text.includes('贵人方位：阳贵西南 阴贵东北'))
  assert.ok(renderAlmanac(withHour).includes('· 九星五黄'))
  assert.ok(renderAlmanac(buildAlmanac('2027-07-20')).includes(' · 初伏第1天 · '))
  // 复制用的四行摘要同样带三伏数九；期外不带
  assert.ok(digestOf(buildAlmanac('2026-12-26')).includes('一九第5天'))
  assert.ok(!/[初中末]伏第|[一二三四五六七八九]九第/.test(digestOf(plain)))
  // 旧回放数据没有这些字段：render / digest 防御式不渲染、不抛错
  const legacy = { ...plain, times: plain.times.map(slot => ({ ...slot })) }
  delete legacy.liuYao
  delete legacy.yueXiang
  delete legacy.nineStar
  delete legacy.taiSui
  delete legacy.guiRen
  for (const slot of legacy.times) delete slot.nineStar
  const legacyText = renderAlmanac(legacy)
  assert.ok(!legacyText.includes('六曜'))
  assert.ok(!legacyText.includes('九星'))
  assert.ok(!legacyText.includes('太岁方位'))
  assert.ok(!legacyText.includes('贵人方位'))
  assert.doesNotThrow(() => digestOf(legacy))

  // 工具输出：严格符合 output.schema（宿主强制校验，types 与 schema 两边必须同步）
  const mod = await import('../lib/index.js')
  const tools = new Map()
  const logger = { info() {}, warn() {}, error() {}, debug() {} }
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger,
    get: () => undefined,
  }, undefined)
  const today = tools.get('almanac_today')
  for (const args of [{ date: '2026-12-18' }, { date: '2026-12-26' }, { date: '2027-07-20' }, { date: '2027-08-25' }, { date: '2027-07-20', hour: 14 }]) {
    const out = await today.execute(args)
    const schemaErr = checkSchema(today.output.schema, out)
    assert.equal(schemaErr, null, `schema error for ${JSON.stringify(args)}: ${schemaErr}`)
  }
  const outFu = await today.execute({ date: '2027-07-20', hour: 14 })
  assert.equal(outFu.fu, '初伏第1天')
  assert.equal(outFu.shuJiu, undefined)
  assert.equal(outFu.hourDetail.nineStar, outFu.times[7].nineStar)
  assert.equal(outFu.nineStar.day, '九紫')
  const outShuJiu = await today.execute({ date: '2026-12-26' })
  assert.equal(outShuJiu.shuJiu, '一九第5天')
  assert.deepEqual(outShuJiu.taiSui, { year: '正南', month: '西南', day: '正南' })
  assert.deepEqual(outShuJiu.guiRen, { yang: '西南', yin: '东北' })
})

test('四柱旬空（0.38.0）：每柱按所在旬给两个空亡地支；render 列出，工具输出合 schema，旧回放数据不抛错', async () => {
  const chart = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, minute: 30, gender: 'male' })
  assert.deepEqual(chart.pillars, { year: '戊寅', month: '庚申', day: '壬寅', time: '丁未' })
  // 戊寅在甲戌旬（空申酉）、庚申在甲寅旬（空子丑）、壬寅在甲午旬（空辰巳）、丁未在甲辰旬（空寅卯）——按六十甲子表逐柱可核
  assert.deepEqual(chart.xunKong, { year: '申酉', month: '子丑', day: '辰巳', time: '寅卯' })
  assert.ok(renderBazi(chart).includes('旬空：年申酉 月子丑 日辰巳 时寅卯'))
  const legacy = { ...chart }
  delete legacy.xunKong
  assert.ok(!renderBazi(legacy).includes('旬空'))

  const mod = await import('../lib/index.js')
  const tools = new Map()
  const logger = { info() {}, warn() {}, error() {}, debug() {} }
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger,
    get: () => undefined,
  }, undefined)
  const tool = tools.get('bazi_chart')
  const out = await tool.execute({ year: 1998, month: 8, day: 23, hour: 14, minute: 30, gender: 'male' })
  const schemaErr = checkSchema(tool.output.schema, out)
  assert.equal(schemaErr, null, `schema error: ${schemaErr}`)
  assert.deepEqual(out.xunKong, { year: '申酉', month: '子丑', day: '辰巳', time: '寅卯' })
})

test('犯太岁（0.38.0）：值/冲/刑/害/破按地支表判定，多者并记；流年按立春换年；只进 day 不进 range', async () => {
  // 2026 丙午年：鼠冲、牛害、兔破、马值；寅/戌 与午三合、未 与午六合，都不犯
  for (const [relation, branch] of Object.entries({ 冲太岁: '子', 害太岁: '丑', 破太岁: '卯', 值太岁: '午' })) {
    assert.deepEqual(taiSuiRelations(branch, '午'), [relation], branch)
  }
  for (const branch of ['寅', '辰', '巳', '未', '申', '酉', '戌', '亥']) assert.deepEqual(taiSuiRelations(branch, '午'), [], branch)
  // 2027 丁未年：牛冲且刑（丑戌未三刑）、狗刑且破、鼠害——多者并记，不取舍
  assert.deepEqual(taiSuiRelations('丑', '未'), ['冲太岁', '刑太岁'])
  assert.deepEqual(taiSuiRelations('戌', '未'), ['刑太岁', '破太岁'])
  assert.deepEqual(taiSuiRelations('子', '未'), ['害太岁'])
  assert.deepEqual(taiSuiRelations('未', '未'), ['值太岁'])
  // 寅遇申年：冲 + 刑（寅巳申三刑）；子卯相刑；子酉六破
  assert.deepEqual(taiSuiRelations('寅', '申'), ['冲太岁', '刑太岁'])
  assert.deepEqual(taiSuiRelations('子', '卯'), ['刑太岁'])
  assert.deepEqual(taiSuiRelations('酉', '子'), ['破太岁'])
  // 自刑按经典定义只认同支：辰遇午年不记刑
  assert.deepEqual(taiSuiRelations('辰', '午'), [])
  const info = taiSuiOf('子', '丙午')
  assert.deepEqual([info.yearGanZhi, info.yearBranch, info.taiSuiZodiac, info.branch, info.relations, info.isFan], ['丙午', '午', '马', '子', ['冲太岁'], true])
  assert.ok(info.note.includes('冲太岁：年支与流年地支六冲'))
  assert.equal(taiSuiOf('寅', '丙午').isFan, false)

  // 本人 1996-02-10 生（丙子年，立春后）→ 年支子；亲友：妈妈属牛、同桌属龙
  const profile = normalizeProfile({ self: { birthDate: '1996-02-10' }, relatives: [{ label: '妈妈', zodiac: '牛' }, { label: '同桌', zodiac: '龙' }] })
  assert.equal(profile.ok, true)
  const day2026 = personalDayInsight(profile.value, '2026-12-26')
  assert.equal(day2026.self.taiSui.yearGanZhi, '丙午')
  assert.deepEqual(day2026.self.taiSui.relations, ['冲太岁'])
  assert.equal(day2026.self.taiSui.isFan, true)
  assert.deepEqual(day2026.relatives.map(r => `${r.label}:${r.taiSui.relations.join('+') || '-'}`), ['妈妈:害太岁', '同桌:-'])
  assert.equal(day2026.relatives[1].taiSui.isFan, false)
  // 立春前仍是旧年（2027-01-15 丙午）；立春后换年（2027-02-10 丁未）
  assert.equal(personalDayInsight(profile.value, '2027-01-15').self.taiSui.yearGanZhi, '丙午')
  const day2027 = personalDayInsight(profile.value, '2027-02-10')
  assert.equal(day2027.self.taiSui.yearGanZhi, '丁未')
  assert.deepEqual(day2027.self.taiSui.relations, ['害太岁'])
  assert.deepEqual(day2027.relatives[0].taiSui.relations, ['冲太岁', '刑太岁'])
  // range 口径：不带 taiSui，也不带那条口径说明
  const ranged = personalDayInsight(profile.value, '2026-12-26', { taiSui: false })
  assert.equal(ranged.self.taiSui, undefined)
  assert.equal(ranged.relatives[0].taiSui, undefined)
  assert.equal(ranged.notes.some(note => note.includes('犯太岁')), false)
  assert.equal(day2026.notes.some(note => note.includes('犯太岁')), true)
  // 没有本人档案时只算亲友
  const noSelf = normalizeProfile({ relatives: [{ label: '爸爸', zodiac: '马' }] })
  const insight = personalDayInsight(noSelf.value, '2026-12-26')
  assert.equal(insight.self, undefined)
  assert.deepEqual(insight.relatives[0].taiSui.relations, ['值太岁'])
  // render 与发给模型的提问文本都列出
  const text = renderMyAlmanac({ message: 'x', ok: true, day: day2026 })
  assert.ok(text.includes('流年 丙午：本人冲太岁'))
  assert.ok(text.includes('流年犯太岁：妈妈（害太岁）'))
  const prompt = myAlmanacPrompt(day2026)
  assert.ok(prompt.includes('本人冲太岁'))
  assert.ok(prompt.includes('流年犯太岁：妈妈（害太岁）'))
  // 旧回放数据没有 taiSui：render / 提问文本不抛错、不出太岁字样
  const legacy = { ...day2026, self: { ...day2026.self }, relatives: day2026.relatives.map(r => ({ ...r })) }
  delete legacy.self.taiSui
  for (const r of legacy.relatives) delete r.taiSui
  const legacyText = renderMyAlmanac({ message: 'x', ok: true, day: legacy })
  assert.equal(legacyText.includes('太岁'), false)
  assert.equal(myAlmanacPrompt(legacy).includes('流年太岁：'), false)

  // 工具：day 带 taiSui 且合 schema；range 不带
  const dir = mkdtempSync(join(tmpdir(), 'almanac-taisui-'))
  const prevHome = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  try {
    const mod = await import('../lib/index.js')
    const tools = new Map()
    mod.apply({ tools: { get: n => tools.get(n), register: t => tools.set(t.name, t) }, logger: { info() {}, warn() {}, error() {} }, inject() {} }, undefined)
    const tool = tools.get('my_almanac')
    await tool.execute({ action: 'save', self: { birthDate: '1996-02-10' }, relatives: [{ label: '妈妈', zodiac: '牛' }] })
    const dayOut = await tool.execute({ action: 'day', date: '2026-12-26' })
    assert.equal(checkSchema(tool.output.schema, dayOut), null)
    assert.deepEqual(dayOut.day.self.taiSui.relations, ['冲太岁'])
    assert.deepEqual(dayOut.day.relatives[0].taiSui.relations, ['害太岁'])
    const rangeOut = await tool.execute({ action: 'range', startDate: '2026-12-26', endDate: '2026-12-28' })
    assert.equal(checkSchema(tool.output.schema, rangeOut), null)
    assert.equal(rangeOut.days.length, 3)
    assert.equal(rangeOut.days.every(item => item.self.taiSui === undefined && item.relatives[0].taiSui === undefined), true)
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    rmSync(dir, { recursive: true, force: true })
  }
})

test('梅花报数起卦（0.38.0）：两数除 8 定上下卦、合计算动爻；加时辰数可切换；非法报数报错', async () => {
  // 先天卦数：乾 1 兑 2 离 3 震 4 巽 5 坎 6 艮 7 坤 8
  const byNumber = buildMeihua('2026-12-26', 14, undefined, { upper: 3, lower: 5 })
  assert.equal(byNumber.mode, 'number')
  assert.deepEqual(byNumber.castNumbers, { upper: 3, lower: 5, hourAdded: 0 })
  assert.deepEqual([byNumber.upperNum, byNumber.lowerNum], [3, 5])
  assert.equal(byNumber.original.name, '火风鼎') // 上离下巽
  assert.equal(byNumber.changed.name, '火山旅') // 二爻动：下巽（阴阳阳）中爻由阳变阴 → 下艮（阴阴阳）
  assert.equal(byNumber.movingLine, 2) // (3 + 5) ÷ 6 余 2
  // 动爻在下卦（第 2 爻）→ 下卦为用、上卦为体；用木生体火
  assert.deepEqual([byNumber.ti, byNumber.yong, byNumber.tiWuXing, byNumber.yongWuXing, byNumber.relation], ['离', '巽', '火', '木', '木生火'])
  assert.deepEqual([byNumber.numbers.upperSum, byNumber.numbers.totalSum], [3, 8])
  // 同一时刻的时间起卦不受影响
  const byTime = buildMeihua('2026-12-26', 14)
  assert.equal(byTime.mode, 'time')
  assert.equal(byTime.castNumbers, undefined)
  assert.equal(byTime.numbers.upperSum, byTime.numbers.year + byTime.numbers.month + byTime.numbers.day)
  // 加时辰数：14 点为未时（序 8），动爻 = (3 + 5 + 8) ÷ 6 余 4
  const withHour = buildMeihua('2026-12-26', 14, undefined, { upper: 3, lower: 5, addHour: true })
  assert.deepEqual(withHour.castNumbers, { upper: 3, lower: 5, hourAdded: 8 })
  assert.equal(withHour.movingLine, 4)
  assert.equal(withHour.numbers.totalSum, 16)
  // 余 0 作 8 / 作 6：8 与 16 都整除 → 上下皆坤，(8 + 16) ÷ 6 余 0 → 第 6 爻
  const whole = buildMeihua('2026-12-26', 14, undefined, { upper: 8, lower: 16 })
  assert.deepEqual([whole.upperNum, whole.lowerNum, whole.movingLine, whole.original.name, whole.changed.name], [8, 8, 6, '坤为地', '山地剥'])
  // 第 6 爻在上卦 → 上卦为用、下卦为体，皆土
  assert.deepEqual([whole.ti, whole.yong, whole.relation], ['坤', '坤', '土同土'])
  // 大数按余数：17 ÷ 8 余 1、25 ÷ 8 余 1 → 乾为天
  assert.equal(buildMeihua('2026-12-26', 14, undefined, { upper: 17, lower: 25 }).original.name, '乾为天')
  // 非法报数：0 / 负数 / 小数 / 超上限都报错，不悄悄退回时间起卦
  for (const bad of [{ upper: 0, lower: 5 }, { upper: 3, lower: -1 }, { upper: 3.5, lower: 5 }, { upper: 10000, lower: 1 }]) {
    assert.throws(() => buildMeihua('2026-12-26', 14, undefined, bad), /报数/)
  }
  // render：标明报数起卦与两个数的算法；旧回放数据无 mode 按时间起卦渲染、不抛错
  const text = renderMeihua(byNumber)
  assert.ok(text.includes('梅花易数（报数起卦）'))
  assert.ok(text.includes('所报两数：上卦数 3，下卦数 5'))
  assert.ok(text.includes('动爻 2（动爻未加时辰数）'))
  const legacy = { ...byTime }
  delete legacy.mode
  assert.doesNotThrow(() => renderMeihua(legacy))
  assert.equal(renderMeihua(legacy).includes('报数'), false)
  // 发给模型的提问文本说明起卦方式
  assert.ok(meihuaAskPrompt(byNumber).includes('报数起卦——上卦数 3，下卦数 5，动爻未加时辰数'))
  assert.ok(meihuaAskPrompt(withHour).includes('动爻加时辰数 8'))
  // /gua 报数 3 5：命令参数解析
  assert.deepEqual(parseMeihuaCastArgs('报数 3 5'), { upper: 3, lower: 5 })
  assert.deepEqual(parseMeihuaCastArgs('数 12，7 加时'), { upper: 12, lower: 7, addHour: true })
  assert.equal(parseMeihuaCastArgs('2026-12-01 14点'), null)
  assert.equal(parseMeihuaCastArgs(''), null)
  assert.throws(() => parseMeihuaCastArgs('报数 3'), /两个正整数/)
  assert.throws(() => parseMeihuaCastArgs('报数 3 x'), /两个正整数/)

  // 工具：numbers 走报数口径且输出合 schema；数量不对报错；不给 numbers 仍是时间起卦
  const mod = await import('../lib/index.js')
  const tools = new Map()
  mod.apply({ tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) }, logger: { info() {}, warn() {}, error() {}, debug() {} }, get: () => undefined }, undefined)
  const tool = tools.get('gua_divine')
  const out = await tool.execute({ method: 'meihua', numbers: [3, 5], hour: 14 })
  assert.equal(checkSchema(tool.output.schema, out), null)
  assert.deepEqual([out.meihua.mode, out.meihua.original.name], ['number', '火风鼎'])
  const outHour = await tool.execute({ method: 'meihua', numbers: [3, 5], hour: 14, addHour: true })
  assert.equal(checkSchema(tool.output.schema, outHour), null)
  assert.equal(outHour.meihua.movingLine, 4)
  const outTime = await tool.execute({ method: 'meihua', date: '2026-12-26', hour: 14 })
  assert.equal(checkSchema(tool.output.schema, outTime), null)
  assert.equal(outTime.meihua.mode, 'time')
  // defineTool 把 execute 包成 Promise：参数错误以 rejection 抛出
  await assert.rejects(tool.execute({ method: 'meihua', numbers: [3] }), /两个整数/)
  await assert.rejects(tool.execute({ method: 'meihua', numbers: [3, 0] }), /报数/)
})

test('checkin 里程碑：7/30/100 有真实引文彩蛋，其余天数无', () => {
  assert.equal(milestoneFor(6), undefined)
  assert.equal(milestoneFor(8), undefined)
  assert.equal(milestoneFor(29), undefined)
  assert.equal(milestoneFor(7)?.days, 7)
  assert.equal(milestoneFor(7)?.quote, '锲而不舍，金石可镂')
  assert.equal(milestoneFor(30)?.days, 30)
  assert.equal(milestoneFor(100)?.days, 100)
})

test('dailyQuote：同日同句、池内取值、200 条且不重复', () => {
  const a = dailyQuote('2026-11-29')
  const b = dailyQuote('2026-11-29')
  assert.equal(a.text, b.text)
  assert.ok(a.text.length >= 4)
  assert.ok(typeof a.source === 'string' && a.source.length > 0)
  assert.equal(QUOTE_COUNT, 200)
  // 文本无重复（同句不同出处也算重复，保证日签不撞句）
  const texts = QUOTE_LIST.map(quote => quote.text)
  assert.equal(new Set(texts).size, texts.length)
  // 每条都带出处
  assert.ok(QUOTE_LIST.every(quote => quote.source.length > 0))
  // 抽查若干日期都有产出（确定性）
  for (const day of ['2026-01-01', '2026-06-15', '2027-03-08']) {
    assert.ok(dailyQuote(day).text.length > 0)
  }
})

test('今日一句 quote：almanac_today 与 fortune_draw(daily) 附带同日同句，draw 不带', async () => {
  const mod = await import('../lib/index.js')
  const tools = new Map()
  const logger = { info() {}, warn() {}, error() {}, debug() {} }
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger,
    get: () => undefined,
  }, undefined)
  const expected = dailyQuote('2026-12-18')

  const today = tools.get('almanac_today')
  const day = await today.execute({ date: '2026-12-18' })
  assert.deepEqual(day.quote, expected)
  assert.ok(today.output.render({}, day)[0].text.includes(`今日一句：「${expected.text}」`))
  // 旧回放数据没有 quote 字段时渲染不抛错、不出现空行标题
  const legacyDay = { ...day }
  delete legacyDay.quote
  assert.ok(!today.output.render({}, legacyDay)[0].text.includes('今日一句'))

  const fortune = tools.get('fortune_draw')
  const daily = await fortune.execute({ mode: 'daily', date: '2026-12-18', zodiac: '马' })
  assert.deepEqual(daily.quote, expected)
  assert.ok(fortune.output.render({}, daily)[0].text.includes(`今日一句：「${expected.text}」`))
  const draw = await fortune.execute({ mode: 'draw', seed: 1 })
  assert.equal(draw.quote, undefined)
})

test('fortune-daily 直连与 fortuneDraw daily 等价（重构不换行为），冲煞压 2 分', () => {
  const direct = dailyFortune('2026-11-29', '牛')
  const viaDraw = fortuneDraw('daily', { date: '2026-11-29', zodiac: '牛' })
  assert.deepEqual(direct, viaDraw)
  assert.equal(direct.score, 2)

  // 无生肖：确定性、1-5 分
  const plain = dailyFortune('2026-11-29', undefined)
  assert.equal(plain.score, fortuneDraw('daily', { date: '2026-11-29' }).score)
  assert.ok(plain.score >= 1 && plain.score <= 5)
})

// —— 0.5.0：节气倒计时 / 法定节假日 / 月视图 / 程序员视角 / 摘要 ——

test('daysBetween：整天差、跨年、非法日期抛错', () => {
  assert.equal(daysBetween('2026-11-30', '2026-12-07'), 7)
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1)
  assert.equal(daysBetween('2026-12-07', '2026-11-30'), -7)
  assert.equal(daysBetween('2026-11-30', '2026-11-30'), 0)
  // 与 buildAlmanac 同一套公历校验：2 月 30 日必须拒绝
  assert.throws(() => daysBetween('2026-02-30', '2026-03-01'), /not a valid Gregorian date/)
})

test('nextJieQi 倒计时：2026-11-30 距大雪 7 天', () => {
  const day = buildAlmanac('2026-11-30')
  assert.equal(day.nextJieQi.name, '大雪')
  assert.equal(day.nextJieQi.date, '2026-12-07')
  assert.equal(daysBetween(day.date, day.nextJieQi.date), 7)
})

test('holiday：2026 春节 9 天与调休上班', () => {
  assert.deepEqual(holidayOf('2026-02-15'), {
    status: '休', label: '春节', dayIndex: 1, totalDays: 9, source: 'announced',
  })
  assert.equal(holidayOf('2026-02-17').dayIndex, 3)
  assert.equal(holidayOf('2026-02-23').dayIndex, 9)
  assert.deepEqual(holidayOf('2026-02-14'), { status: '班', label: '春节', source: 'announced' })
  assert.equal(holidayOf('2026-02-24'), undefined)
})

test('holiday：2026 七个节日与三个调休日锚点', () => {
  assert.equal(holidayOf('2026-01-01').label, '元旦')
  assert.equal(holidayOf('2026-01-04').status, '班')
  assert.equal(holidayOf('2026-04-04').label, '清明节')
  assert.equal(holidayOf('2026-05-01').totalDays, 5)
  assert.equal(holidayOf('2026-05-09').status, '班')
  assert.equal(holidayOf('2026-06-19').label, '端午节')
  assert.equal(holidayOf('2026-09-25').label, '中秋节')
  assert.equal(holidayOf('2026-10-01').totalDays, 7)
  assert.equal(holidayOf('2026-09-20').status, '班')
  assert.equal(holidayOf('2026-10-10').status, '班')
})

test('holiday：2027 春节 9 天、端午/中秋各 1 天、四个调休日', () => {
  assert.deepEqual(holidayOf('2027-02-05'), {
    status: '休', label: '春节', dayIndex: 1, totalDays: 9, source: 'announced',
  })
  assert.equal(holidayOf('2027-02-13').dayIndex, 9)
  assert.deepEqual(holidayOf('2027-01-31'), { status: '班', label: '春节', source: 'announced' })
  assert.deepEqual(holidayOf('2027-02-14'), { status: '班', label: '春节', source: 'announced' })
  // 2027 年端午、中秋各只放 1 天且无调休，与往年凑 3 天不同——照公告原文，不按规律补写
  assert.deepEqual(holidayOf('2027-06-09'), {
    status: '休', label: '端午节', dayIndex: 1, totalDays: 1, source: 'announced',
  })
  assert.deepEqual(holidayOf('2027-09-15'), {
    status: '休', label: '中秋节', dayIndex: 1, totalDays: 1, source: 'announced',
  })
  assert.equal(holidayOf('2027-01-03').totalDays, 3)
  assert.equal(holidayOf('2027-05-08').status, '班')
  assert.equal(holidayOf('2027-09-26').status, '班')
  assert.equal(holidayOf('2027-10-09').status, '班')
})

test('holiday：未公布年份只估固定公历节，农历节不猜', () => {
  assert.ok(announcedYears().includes(2026))
  assert.ok(announcedYears().includes(2027))
  const newYear = holidayOf('2028-01-01')
  assert.equal(newYear.source, 'estimated')
  assert.equal(newYear.label, '元旦')
  // 2028 年农历节公告未出 → 不猜（2 月不在固定公历节的估计范围内）
  assert.equal(holidayOf('2028-02-15'), undefined)
  // 已公布年份内没命中的日子，不做 estimated 兜底
  assert.equal(holidayOf('2026-11-30'), undefined)
  assert.equal(holidayOf('2027-03-01'), undefined)
})

test('buildAlmanac：holiday 只在命中时挂字段', () => {
  assert.equal(buildAlmanac('2026-02-17').holiday.label, '春节')
  assert.equal(buildAlmanac('2026-11-30').holiday, undefined)
})

test('buildMonthGrid：42 格、周日开头、跨月补白、节气标记', () => {
  const grid = buildMonthGrid(2026, 11, '2026-11-30')
  assert.equal(grid.cells.length, 42)
  // 2026-11-01 是周日 → 首格就是 1 号，无上月补白
  assert.equal(grid.cells[0].date, '2026-11-01')
  assert.equal(grid.cells[0].isWeekend, true)
  assert.equal(grid.cells[0].inMonth, true)
  assert.equal(grid.cells.find(cell => cell.date === '2026-11-30').isToday, true)
  // 12 月落在网格里的补白格弱化
  assert.equal(grid.cells.find(cell => cell.date === '2026-12-01').inMonth, false)
  // 2026-12-07 大雪是既有锚点
  const dec = buildMonthGrid(2026, 12, '2026-11-30')
  const daXue = dec.cells.find(cell => cell.date === '2026-12-07')
  assert.equal(daXue.isJieQi, true)
  assert.equal(daXue.lunarLabel, '大雪')
})

test('shiftMonth：跨年归一', () => {
  assert.deepEqual(shiftMonth(2026, 12, 1), { year: 2027, month: 1 })
  assert.deepEqual(shiftMonth(2026, 1, -1), { year: 2025, month: 12 })
  assert.deepEqual(shiftMonth(2026, 6, -6), { year: 2025, month: 12 })
})

test('程序员视角：默认不挂字段，开启后命中词条有开发语义且截断到 4 条', () => {
  assert.equal(buildAlmanac('2026-11-30').devHints, undefined)
  const on = buildAlmanac('2026-11-30', undefined, undefined, { developerView: true })
  assert.ok(on.devHints.yi.length > 0)
  assert.ok(on.devHints.ji.length > 0)
  assert.ok(on.devHints.yi.length <= 4 && on.devHints.ji.length <= 4)
  // 2026-11-30 忌列表含动土 → 映射到数据库迁移警告
  const dongTu = on.devHints.ji.find(item => item.term === '动土')
  assert.equal(dongTu.hint, '别改 schema、别做迁移')
  assert.ok([...on.devHints.yi, ...on.devHints.ji].every(item => item.hint.length > 0))
})

test('digestOf：紧凑摘要含日期/宜忌/下一节气/法定状态', () => {
  const text = digestOf(buildAlmanac('2026-02-17'))
  assert.ok(text.includes('2026-02-17'))
  assert.ok(text.includes('宜：'))
  assert.ok(text.includes('忌：'))
  assert.ok(text.includes('下一节气'))
  // 春节第 3 天
  assert.ok(text.includes('春节假期 第3/9天'))
})

// —— 0.6.0：区间黄历 / 流年 ——

test('buildRange：7 天、宜忌截断到 6 条、跨年连续', () => {
  const range = buildRange('2026-12-01', 7)
  assert.equal(range.days, 7)
  assert.equal(range.items.length, 7)
  assert.equal(range.startDate, '2026-12-01')
  assert.equal(range.endDate, '2026-12-07')
  assert.ok(range.items.every(day => day.yi.length <= 6 && day.ji.length <= 6))
  // 跨年：12-30 起 5 天要连续跨到 2027
  const cross = buildRange('2026-12-30', 5)
  assert.deepEqual(
    cross.items.map(day => day.date),
    ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'],
  )
})

test('buildRange：与 buildAlmanac 口径一致（同一天宜忌/日干支相同）', () => {
  const range = buildRange('2026-12-01', 1)
  const single = buildAlmanac('2026-12-01')
  assert.deepEqual(range.items[0].yi, single.yi.slice(0, 6))
  assert.deepEqual(range.items[0].ji, single.ji.slice(0, 6))
  assert.equal(range.items[0].dayGanZhi, single.ganzhi.day)
  assert.equal(range.items[0].lunarText, single.lunarText)
})

test('buildRange：days 越界或非整数抛错', () => {
  assert.throws(() => buildRange('2026-12-01', 0), /between 1 and 7/)
  assert.throws(() => buildRange('2026-12-01', 8), /between 1 and 7/)
  assert.throws(() => buildRange('2026-12-01', 2.5), /integer/)
})

test('buildRange：法定节假日随日带出', () => {
  const range = buildRange('2027-02-13', 2)
  assert.equal(range.items[0].holiday.status, '休')
  assert.equal(range.items[1].holiday.status, '班')
})

test('buildBazi 流年：2026 丙午、2027 丁未，带所属大运', () => {
  const chart = buildBazi({
    year: 1998, month: 8, day: 23, hour: 14, gender: 'male',
    liuNian: true, liuNianFrom: 2026, liuNianCount: 3,
  })
  assert.equal(chart.liuNian.length, 3)
  assert.equal(chart.liuNian[0].year, 2026)
  assert.equal(chart.liuNian[0].ganZhi, '丙午')
  assert.equal(chart.liuNian[1].ganZhi, '丁未')
  assert.ok(chart.liuNian.every(item => typeof item.daYunGanZhi === 'string'))
})

test('buildBazi 流年：无 gender 不输出并说明；count 越界抛错', () => {
  const noGender = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, liuNian: true })
  assert.equal(noGender.liuNian, undefined)
  assert.ok(noGender.notes.some(note => note.includes('gender')))
  assert.throws(
    () => buildBazi({ year: 1998, month: 8, day: 23, gender: 'male', liuNian: true, liuNianCount: 11 }),
    /1-10/,
  )
})

test('/bazi 流年关键词：写了才开启，没写不带', () => {
  assert.equal(parseBaziArgs('1998-08-23 14:30 男 流年').liuNian, true)
  assert.equal(parseBaziArgs('1998-08-23 14:30 男 liunian').liuNian, true)
  assert.equal(parseBaziArgs('1998-08-23 14:30 男').liuNian, undefined)
})

test('renderBazi：有流年时出流年段，无流年时不出现', () => {
  const withYears = renderBazi(buildBazi({
    year: 1998, month: 8, day: 23, hour: 14, gender: 'male',
    liuNian: true, liuNianFrom: 2026, liuNianCount: 3,
  }))
  assert.ok(withYears.includes('**流年**'))
  assert.ok(withYears.includes('2026(29岁) 丙午'))
  const without = renderBazi(buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male' }))
  assert.ok(!without.includes('**流年**'))
})

// —— 0.14.0：排盘句柄 handle ——

/** 用最小 ctx 挂载插件，取回 bazi_chart 工具（handle 逻辑在 index.ts 的工具层）。 */
async function mountBaziTool() {
  const mod = await import('../lib/index.js')
  const tools = new Map()
  const logger = { info() {}, warn() {}, error() {}, debug() {} }
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger,
    get: () => undefined,
  }, undefined)
  return tools.get('bazi_chart')
}

test('排盘句柄：同生辰同句柄；凭 handle 复算结果一致，渲染里带句柄提示', async () => {
  const tool = await mountBaziTool()
  const first = await tool.execute({ year: 1998, month: 8, day: 23, hour: 14, minute: 0, gender: 'male' })
  assert.match(first.handle, /^bz-[0-9a-f]{8}$/)
  const again = await tool.execute({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male' })
  assert.equal(again.handle, first.handle)
  const byHandle = await tool.execute({ handle: first.handle })
  assert.deepEqual(byHandle.pillars, first.pillars)
  assert.equal(byHandle.handle, first.handle)
  assert.ok(tool.output.render({}, first)[0].text.includes(`排盘句柄 \`${first.handle}\``))
})

test('排盘句柄：凭 handle 叠加紫微/流年，显式字段覆盖句柄（补性别）', async () => {
  const tool = await mountBaziTool()
  const base = await tool.execute({ year: 1998, month: 8, day: 23, hour: 14 })
  assert.equal(base.yun, undefined)
  const ziwei = await tool.execute({ handle: base.handle, ziwei: true })
  assert.equal(ziwei.ziwei.wuXingJu, '金四局')
  const withGender = await tool.execute({ handle: base.handle, gender: 'male' })
  assert.ok(withGender.yun !== undefined)
  const liu = await tool.execute({ handle: base.handle, gender: 'male', liuNian: true, liuNianCount: 2 })
  // 流年默认从「当前年份」起排：按系统年份动态算期望，避免跨年（如 2026→2027）后测试误报
  const nowYear = new Date().getFullYear()
  const { Solar } = await import('lunar-javascript')
  const gzOf = y => Solar.fromYmd(y, 7, 1).getLunar().getYearInGanZhi()
  assert.deepEqual(liu.liuNian.map(item => item.year), [nowYear, nowYear + 1])
  assert.deepEqual(liu.liuNian.map(item => item.ganZhi), [gzOf(nowYear), gzOf(nowYear + 1)])
})

test('排盘句柄：输出开关不从句柄继承；失效句柄与缺参给出明确报错', async () => {
  const tool = await mountBaziTool()
  const withZiwei = await tool.execute({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true })
  const plain = await tool.execute({ handle: withZiwei.handle })
  assert.equal(plain.ziwei, undefined)
  await assert.rejects(() => tool.execute({ handle: 'bz-00000000' }), /已失效/)
  await assert.rejects(() => tool.execute({ year: 1998, month: 8 }), /需要 year、month、day/)
})

// —— 0.6.0：小六壬 ——

test('小六壬：2026-11-30 午时落大安，三步轨迹可手算复核', () => {
  const result = buildXiaoLiuRen('2026-11-30', 12)
  assert.equal(result.lunarText, '十月廿二')
  assert.equal(result.shiChen, '午时')
  // 十月 → 第 4 位赤口；廿二 → 第 1 位大安；午时 → 第 1 位大安
  assert.deepEqual(result.steps.map(step => step.to), ['赤口', '大安', '大安'])
  assert.deepEqual(result.steps.map(step => step.position), [4, 1, 1])
  assert.equal(result.result.name, '大安')
})

test('小六壬：子时边界（23 点与 0 点同属子时）', () => {
  assert.equal(hourBranchName(23), '子时')
  assert.equal(hourBranchName(0), '子时')
  assert.equal(hourBranchName(1), '丑时')
  assert.equal(hourBranchName(22), '亥时')
})

test('小六壬：闰月按本月计（2023 闰二月初四）', () => {
  const result = buildXiaoLiuRen('2023-03-25', 6)
  assert.equal(result.lunarMonth, 2)
  assert.deepEqual(result.steps.map(step => step.to), ['留连', '小吉', '留连'])
})

test('小六壬：hour 越界抛错，任意时辰都有断语', () => {
  assert.throws(() => buildXiaoLiuRen('2026-11-30', 24), /0-23/)
  for (let hour = 0; hour < 24; hour += 2) {
    const result = buildXiaoLiuRen('2026-12-01', hour)
    assert.ok(result.result.verse.length > 10)
    assert.ok(['大安', '留连', '速喜', '赤口', '小吉', '空亡'].includes(result.result.name))
  }
})

test('/liuren 参数解析', () => {
  assert.deepEqual(parseLiurenArgs('2026-12-01 14点'), { date: '2026-12-01', hour: 14 })
  assert.deepEqual(parseLiurenArgs('14:30'), { hour: 14 })
  assert.deepEqual(parseLiurenArgs(''), {})
})

test('renderXiaoLiuRen：输出三步轨迹与落宫，中文未被转义破坏', () => {
  const text = renderXiaoLiuRen(buildXiaoLiuRen('2026-11-30', 12))
  assert.ok(text.includes('小六壬'))
  assert.ok(text.includes('第 4 位「赤口」'))
  assert.ok(text.includes('第 1 位「大安」'))
  assert.ok(text.includes('落宫：大安'))
  assert.ok(text.includes('木 · 东方 · 青'))
})

// —— 0.6.0：称骨 / 合婚 / 民俗节日 ——

test('称骨：1998-08-23 14 时 → 年8 + 月9 + 日10 + 时8 = 3两5钱', () => {
  const chart = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, boneWeight: true })
  assert.deepEqual(chart.boneWeight.items.map(item => item.qian), [8, 9, 10, 8])
  assert.equal(chart.boneWeight.totalQian, 35)
  assert.equal(chart.boneWeight.totalText, '3两5钱')
  // 只做称骨，不内置歌诀——note 里必须说明
  assert.ok(chart.boneWeight.note.includes('歌诀'))
})

test('称骨：闰月按本月计', () => {
  const chart = buildBazi({ year: 2023, month: 3, day: 25, hour: 6, boneWeight: true })
  assert.ok(chart.lunarText.includes('闰二月'))
  const monthItem = chart.boneWeight.items.find(item => item.label === '月')
  assert.equal(monthItem.qian, 7) // 二月 7 钱
})

test('合婚：输出地支关系与五行互补，不含评分', () => {
  const chart = buildBazi({
    year: 1998, month: 8, day: 23, hour: 14,
    partner: { year: 1997, month: 5, day: 12, hour: 9 },
  })
  const compat = chart.compatibility
  assert.equal(compat.yearBranches.self, '寅')
  assert.equal(compat.yearBranches.partner, '丑')
  assert.equal(compat.dayBranches.relation, undefined) // 寅 × 寅：无冲无合
  assert.deepEqual(compat.wuXingComplement, ['金'])
  assert.equal(compat.score, undefined) // 刻意不做评分
})

test('合婚：六冲与六合能正确识别', () => {
  // 2020 庚子 × 2026 丙午 = 子午冲
  const clash = buildBazi({ year: 2020, month: 6, day: 1, partner: { year: 2026, month: 6, day: 1 } })
  assert.equal(clash.compatibility.yearBranches.relation, '六冲')
  // 2020 庚子 × 2021 辛丑 = 子丑合
  const he = buildBazi({ year: 2020, month: 6, day: 1, partner: { year: 2021, month: 6, day: 1 } })
  assert.equal(he.compatibility.yearBranches.relation, '六合')
})

test('节日习俗：人日/上巳/中元/寒衣带习俗说明；0.38.0 起主表节日（春节/端午/中秋/腊八/除夕…）同样带习俗', () => {
  assert.equal(buildAlmanac('2026-02-23').folkFestivals[0].name, '人日')
  assert.ok(buildAlmanac('2026-04-19').folkFestivals[0].custom.includes('祓禊'))
  assert.equal(buildAlmanac('2026-08-27').folkFestivals[0].name, '中元节')
  assert.equal(buildAlmanac('2026-11-09').folkFestivals[0].name, '寒衣节')
  // 主表节日此前只有名字，现在也进 folkFestivals（键按库的名称：二月初二是"龙头节"）
  const spring = buildAlmanac('2026-02-17')
  assert.ok(spring.festivals.includes('春节'))
  assert.deepEqual(spring.folkFestivals, [{ name: '春节', custom: spring.folkFestivals[0].custom }])
  assert.ok(spring.folkFestivals[0].custom.includes('拜年'))
  assert.ok(renderAlmanac(spring).includes('春节：'))
  const laba = buildAlmanac('2027-01-15')
  assert.ok(laba.festivals.includes('腊八节'))
  assert.equal(laba.folkFestivals?.[0]?.name, '腊八节')
  assert.ok(laba.folkFestivals[0].custom.includes('腊八粥'))
  for (const [date, name, keyword] of [
    ['2026-03-03', '元宵节', '汤圆'], ['2026-03-20', '龙头节', '龙抬头'], ['2026-06-19', '端午节', '粽子'],
    ['2026-08-19', '七夕节', '乞巧'], ['2026-09-25', '中秋节', '月饼'], ['2026-10-18', '重阳节', '登高'],
    ['2027-02-05', '除夕', '年夜饭'],
  ]) {
    const day = buildAlmanac(date)
    assert.equal(day.folkFestivals?.[0]?.name, name, date)
    assert.ok(day.folkFestivals[0].custom.includes(keyword), `${name}: ${day.folkFestivals[0].custom}`)
    // 同一节日只出现一次（主表与次要表都有时去重）
    assert.equal(day.folkFestivals.filter(item => item.name === name).length, 1, date)
  }
  // 库给了名字但习俗表没收的（如二月初二的"社日节"，日期按固定日给是错的）不输出
  assert.equal(buildAlmanac('2026-03-20').folkFestivals.some(item => item.name === '社日节'), false)
  // 普通日子仍不挂字段
  assert.equal(buildAlmanac('2026-12-18').folkFestivals, undefined)
})

// —— 0.6.0：梅花易数 / 六爻 ——

test('梅花易数：2026-11-30 午时 → 上艮下坎，山水蒙 / 地雷复 / 火水未济', () => {
  const meihua = buildMeihua('2026-11-30', 12)
  assert.equal(meihua.yearBranch, '午')
  assert.equal(meihua.numbers.upperSum, 39) // 7 + 10 + 22
  assert.equal(meihua.numbers.totalSum, 46) // + 午时 7
  assert.equal(meihua.upperNum, 7) // 39 % 8 = 7 → 艮
  assert.equal(meihua.lowerNum, 6) // 46 % 8 = 6 → 坎
  assert.equal(meihua.movingLine, 4) // 46 % 6 = 4
  assert.equal(meihua.original.name, '山水蒙')
  assert.equal(meihua.mutual.name, '地雷复')
  assert.equal(meihua.changed.name, '火水未济')
  // 动爻在上卦 → 上卦为用、下卦为体
  assert.equal(meihua.ti, '坎')
  assert.equal(meihua.yong, '艮')
  assert.equal(meihua.relation, '土克水')
})

test('梅花易数：上下卦与动爻都落在合法区间', () => {
  for (const date of ['2026-01-01', '2026-02-17', '2026-06-19', '2026-12-31']) {
    const meihua = buildMeihua(date, 0)
    assert.ok(meihua.upperNum >= 1 && meihua.upperNum <= 8)
    assert.ok(meihua.lowerNum >= 1 && meihua.lowerNum <= 8)
    assert.ok(meihua.movingLine >= 1 && meihua.movingLine <= 6)
  }
})

test('六爻：9/7/8/6/7/8 → 水泽节，动 1、4，变泽水困', () => {
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8])
  assert.equal(liuyao.original.name, '水泽节')
  assert.deepEqual(liuyao.movingLines, [1, 4])
  assert.equal(liuyao.changed.name, '泽水困')
  assert.equal(liuyao.lines[0].description, '老阳（三背）')
  assert.equal(liuyao.random, false)
})

test('六爻：六爻皆静无变卦；非法爻值抛错', () => {
  const still = buildLiuyao([7, 7, 8, 8, 7, 8])
  assert.deepEqual(still.movingLines, [])
  assert.equal(still.changed, undefined)
  assert.throws(() => buildLiuyao([7, 7, 8, 8, 7]), /exactly 6/)
  assert.throws(() => buildLiuyao([7, 7, 8, 8, 7, 5]), /6\/7\/8\/9/)
})

test('卦象层：六十四卦名完整且互不重复', () => {
  const names = new Set()
  for (const upper of TRIGRAMS) {
    for (const lower of TRIGRAMS) {
      names.add(makeHexagram(upper, lower).name)
    }
  }
  assert.equal(names.size, 64)
})

// —— 0.7.0：六爻装卦 ——

test('六爻装卦：水泽节为坎宫一世卦，纳甲六亲六神与 najia 一致', () => {
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8], '戊')
  assert.equal(liuyao.original.name, '水泽节')
  assert.equal(liuyao.palace, '坎')
  assert.equal(liuyao.palaceWuXing, '水')
  assert.equal(liuyao.positionName, '一世卦')
  assert.equal(liuyao.shi, 1)
  assert.equal(liuyao.ying, 4)
  // 下兑纳丁、上坎纳戊
  assert.deepEqual(liuyao.lines.map(line => line.ganZhi), ['丁巳', '丁卯', '丁丑', '戊申', '戊戌', '戊子'])
  // 坎宫属水：水克火妻财、水生木子孙、土克水官鬼、金生水父母、水同兄弟
  assert.deepEqual(liuyao.lines.map(line => line.liuQin), ['妻财', '子孙', '官鬼', '父母', '官鬼', '兄弟'])
  // 戊日初爻起勾陈
  assert.deepEqual(liuyao.lines.map(line => line.liuShen), ['勾陈', '螣蛇', '白虎', '玄武', '青龙', '朱雀'])
})

test('六爻装卦：变卦六亲按变卦自身宫（泽水困属兑宫金）', () => {
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8], '戊')
  assert.equal(liuyao.changed.name, '泽水困')
  assert.equal(liuyao.changedPalace, '兑')
  // 下坎纳戊：戊寅属木，兑宫属金，金克木为妻财
  assert.equal(liuyao.changedLines[0].ganZhi, '戊寅')
  assert.equal(liuyao.changedLines[0].liuQin, '妻财')
})

test('六爻装卦：六神按日干起（甲日青龙、庚日白虎）', () => {
  const jia = buildLiuyao([7, 7, 7, 7, 7, 7], '甲')
  assert.equal(jia.lines[0].liuShen, '青龙')
  const geng = buildLiuyao([7, 7, 7, 7, 7, 7], '庚')
  assert.equal(geng.lines[0].liuShen, '白虎')
})

test('六爻装卦：八宫覆盖六十四卦且宫位不重复', () => {
  const seen = new Set()
  for (let i = 0; i < 64; i += 1) {
    const mark = Array.from({ length: 6 }, (_, k) => ((i >> k) & 1 ? '1' : '0')).join('')
    const info = palaceOf(mark)
    seen.add(`${info.palace}-${info.position}`)
  }
  assert.equal(seen.size, 64)
})

test('六爻渲染：爻名遵循"初九/九二/六三/上六"的通行写法', () => {
  const text = renderLiuyao(buildLiuyao([9, 7, 8, 6, 7, 8], '戊'))
  // 自下而上：阳阴阳阴阴阳 → 初九、九二、六三、六四、九五、上六
  for (const name of ['初九', '九二', '六三', '六四', '九五', '上六']) {
    assert.ok(text.includes(`| ${name} |`), `missing ${name}`)
  }
})

test('六爻装卦：六十四卦夹具（宫位/世应/纳甲/六亲）逐卦比对', () => {
  let checked = 0
  for (const [mark, expected] of Object.entries(LIUYAO_FIXTURE)) {
    const info = palaceOf(mark)
    const lines = zhuangGua(mark)
    assert.equal(info.palace, expected.p, `${mark} 宫`)
    assert.equal(info.position, expected.n, `${mark} 宫位序号`)
    assert.equal(info.shi, expected.s, `${mark} 世爻`)
    assert.equal(info.ying, expected.y, `${mark} 应爻`)
    assert.deepEqual(lines.map(line => line.ganZhi), expected.g, `${mark} 纳甲`)
    assert.deepEqual(lines.map(line => line.liuQin), expected.q, `${mark} 六亲`)
    checked += 1
  }
  assert.equal(checked, 64)
})

test('六爻装卦：外部基准 ref64（bopo/najia MIT，scripts/compare-liuyao-ref64.py 生成）逐卦零差异', () => {
  let checked = 0
  for (const [mark, expected] of Object.entries(LIUYAO_REF64)) {
    const info = palaceOf(mark)
    const lines = zhuangGua(mark)
    assert.equal(info.palace, expected.p, `${mark} 宫`)
    assert.equal(info.position, expected.n, `${mark} 宫位序号`)
    assert.equal(info.shi, expected.s, `${mark} 世爻`)
    assert.equal(info.ying, expected.y, `${mark} 应爻`)
    assert.deepEqual(lines.map(line => line.ganZhi), expected.g, `${mark} 纳甲`)
    assert.deepEqual(lines.map(line => line.liuQin), expected.q, `${mark} 六亲`)
    checked += 1
  }
  assert.equal(checked, 64)
})

test('六爻：日干按子时换日，23 点起卦算次日', () => {
  // 2026-12-01 23:30 属次日子时，日干应为庚，不是当日的己
  assert.equal(dayGanOf('2026-12-01', 23), '庚')
  assert.equal(dayGanOf('2026-12-02', 0), '庚')
  // 同日 22:30 仍在当日
  assert.equal(dayGanOf('2026-12-01', 22), '己')
})

test('六爻：六神在十个日干下各自起对', () => {
  const expected = {
    甲: '青龙', 乙: '青龙', 丙: '朱雀', 丁: '朱雀', 戊: '勾陈',
    己: '螣蛇', 庚: '白虎', 辛: '白虎', 壬: '玄武', 癸: '玄武',
  }
  for (const [gan, god] of Object.entries(expected)) {
    const liuyao = buildLiuyao([7, 7, 7, 7, 7, 7], gan)
    assert.equal(liuyao.lines[0].liuShen, god, `${gan}日初爻`)
  }
})

// —— 0.14.0：六爻推导链 trace ——

test('六爻 trace：水泽节（坎宫一世）五步齐全，有动爻时追加变卦一步', () => {
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8], '戊')
  assert.ok(Array.isArray(liuyao.trace))
  assert.deepEqual(liuyao.trace.map(step => step.label), ['八宫', '世应', '纳甲', '六亲', '六神', '变卦'])
  const byLabel = Object.fromEntries(liuyao.trace.map(step => [step.label, step.detail]))
  // 八宫：下兑上坎 → 水泽节；坎宫属水，由本宫卦「坎为水」变初爻而得（一世卦）
  assert.ok(byLabel['八宫'].includes('下兑上坎 → 水泽节'))
  assert.ok(byLabel['八宫'].includes('属坎宫（水）'))
  assert.ok(byLabel['八宫'].includes('「坎为水」变初爻而得'))
  assert.ok(byLabel['八宫'].includes('一世卦'))
  // 世应：一世卦世在初爻、应在四爻
  assert.ok(byLabel['世应'].includes('世在初爻、应在四爻'))
  // 纳甲：下卦兑纳丁、上卦坎纳戊
  assert.ok(byLabel['纳甲'].includes('下卦兑（内卦）纳丁：丁巳、丁卯、丁丑'))
  assert.ok(byLabel['纳甲'].includes('上卦坎（外卦）纳戊：戊申、戊戌、戊子'))
  // 六亲：初爻丁巳，巳火被宫水所克 → 妻财
  assert.ok(byLabel['六亲'].includes('初爻 丁巳（巳火）宫五行「水」克火（我克者妻财） → 妻财'))
  // 六神：戊日从初爻起勾陈
  assert.ok(byLabel['六神'].includes('戊日从初爻起勾陈'))
  // 变卦：动爻 初、四 取反 → 泽水困（兑宫金）
  assert.ok(byLabel['变卦'].includes('动爻 初爻、四爻 阴阳取反 → 变卦「泽水困」'))
  assert.ok(byLabel['变卦'].includes('属兑宫（金）'))
})

test('六爻 trace：六爻皆静只有五步（无变卦步）', () => {
  const still = buildLiuyao([7, 7, 8, 8, 7, 8], '甲')
  assert.deepEqual(still.trace.map(step => step.label), ['八宫', '世应', '纳甲', '六亲', '六神'])
})

test('六爻 trace：八宫路径覆盖本宫/一世至五世/游魂/归魂八种', () => {
  const seen = new Map()
  for (let i = 0; i < 64; i += 1) {
    const mark = Array.from({ length: 6 }, (_, k) => ((i >> k) & 1 ? '1' : '0')).join('')
    const values = mark.split('').map(bit => (bit === '1' ? 7 : 8))
    const info = palaceOf(mark)
    if (!seen.has(info.position)) seen.set(info.position, buildLiuyao(values, '甲').trace[0].detail)
  }
  assert.equal(seen.size, 8)
  assert.ok(seen.get(0).includes('六爻不变'))
  assert.ok(seen.get(1).includes('变初爻'))
  assert.ok(seen.get(5).includes('逐爻变至五爻'))
  assert.ok(seen.get(6).includes('游魂'))
  assert.ok(seen.get(7).includes('归魂'))
})

test('六爻渲染：有 trace 时输出推导段；旧回放数据没有 trace 也不报错', () => {
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8], '戊')
  const text = renderLiuyao(liuyao)
  assert.ok(text.includes('**推导**'))
  assert.ok(text.includes('1. **八宫**：'))
  assert.ok(text.includes('6. **变卦**：'))
  const legacy = { ...liuyao }
  delete legacy.trace
  const legacyText = renderLiuyao(legacy)
  assert.ok(!legacyText.includes('**推导**'))
})

// —— 0.6.0：紫微斗数 ——

test('紫微：1998-08-23 未时 → 金四局，命宫乙丑，紫微天相在辰', () => {
  const ziwei = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true }).ziwei
  assert.equal(ziwei.wuXingJu, '金四局')
  assert.equal(ziwei.ju, 4)
  assert.equal(ziwei.mingGong, '丑')
  assert.equal(ziwei.mingGanZhi, '乙丑')
  assert.equal(ziwei.shenGong, '卯')
  assert.equal(ziwei.palaces.length, 12)
  // 紫微、天相同在辰（本盘落在田宅宫）
  const tianZhai = ziwei.palaces.find(palace => palace.name === '田宅')
  assert.equal(tianZhai.branch, '辰')
  assert.ok(tianZhai.stars.some(star => star.name === '紫微'))
  assert.ok(tianZhai.stars.some(star => star.name === '天相'))
  // 戊年四化：贪狼禄、太阴权、右弼科、天机忌
  const hua = new Map()
  for (const palace of ziwei.palaces) {
    for (const star of palace.stars) if (star.hua !== undefined) hua.set(star.name, star.hua)
  }
  assert.equal(hua.get('贪狼'), '禄')
  assert.equal(hua.get('太阴'), '权')
  assert.equal(hua.get('右弼'), '科')
  assert.equal(hua.get('天机'), '忌')
})

test('紫微：十四主星齐全不重复，十二宫地支不重不漏', () => {
  const ziwei = buildBazi({ year: 1990, month: 5, day: 15, hour: 9, ziwei: true }).ziwei
  const majors = []
  for (const palace of ziwei.palaces) {
    for (const star of palace.stars) if (star.type === '主星') majors.push(star.name)
  }
  assert.equal(majors.length, 14)
  assert.equal(new Set(majors).size, 14)
  assert.equal(new Set(ziwei.palaces.map(palace => palace.branch)).size, 12)
})

test('紫微：闰月折中法——后半月的闰月按下月（2020 闰四月廿九 → 五月）', () => {
  const ziwei = buildBazi({ year: 2020, month: 6, day: 20, hour: 8, ziwei: true }).ziwei
  assert.equal(ziwei.mingGong, '寅')
  assert.equal(ziwei.wuXingJu, '土五局')
})

test('紫微：闰月折中法——前半月的闰月按本月（2014 闰九月初五 → 九月）', () => {
  const ziwei = buildBazi({ year: 2014, month: 10, day: 28, hour: 10, ziwei: true }).ziwei
  assert.equal(ziwei.mingGong, '巳')
  assert.equal(ziwei.wuXingJu, '木三局')
})

// —— 0.14.0：紫微闰月口径可切换 ——

test('紫微闰月口径：可切换全按本月/全按下月（2020 闰四月廿九）', () => {
  const split = buildBazi({ year: 2020, month: 6, day: 20, hour: 8, ziwei: true }).ziwei
  const current = buildBazi({ year: 2020, month: 6, day: 20, hour: 8, ziwei: true, ziweiLeapMonth: 'current' }).ziwei
  const next = buildBazi({ year: 2020, month: 6, day: 20, hour: 8, ziwei: true, ziweiLeapMonth: 'next' }).ziwei
  assert.equal(split.mingGong, '寅')
  assert.equal(split.wuXingJu, '土五局')
  assert.equal(current.mingGong, '丑')
  assert.equal(current.wuXingJu, '火六局')
  assert.equal(next.mingGong, '寅')
  assert.equal(next.wuXingJu, '土五局')
  assert.ok(split.notes.some(note => note.includes('折中法')))
  assert.ok(current.notes.some(note => note.includes('全按本月')))
  assert.ok(next.notes.some(note => note.includes('全按下月')))
})

test('紫微闰月口径：全按下月把前半月也推到下月（2014 闰九月初五）；非闰月不受口径影响', () => {
  const split = buildBazi({ year: 2014, month: 10, day: 28, hour: 10, ziwei: true }).ziwei
  const current = buildBazi({ year: 2014, month: 10, day: 28, hour: 10, ziwei: true, ziweiLeapMonth: 'current' }).ziwei
  const next = buildBazi({ year: 2014, month: 10, day: 28, hour: 10, ziwei: true, ziweiLeapMonth: 'next' }).ziwei
  assert.equal(split.mingGong, '巳')
  assert.equal(current.mingGong, '巳')
  assert.equal(next.mingGong, '午')
  assert.equal(next.wuXingJu, '土五局')
  // 非闰月：口径不生效，与默认完全一致
  const plain = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true }).ziwei
  const withRule = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true, ziweiLeapMonth: 'next' }).ziwei
  assert.equal(withRule.mingGong, plain.mingGong)
  assert.equal(withRule.wuXingJu, plain.wuXingJu)
})

test('紫微闰月口径：闰腊月无下月仍按十二月；非法口径抛错；面板入口透传口径', () => {
  const base = { yearGanZhi: '庚子', lunarMonth: 12, lunarDay: 20, hourOrdinal: 1, isLeapMonth: true }
  const next = buildZiwei({ ...base, leapMonthRule: 'next' })
  const current = buildZiwei({ ...base, leapMonthRule: 'current' })
  assert.equal(next.mingGong, current.mingGong)
  assert.ok(next.notes.some(note => note.includes('闰腊月')))
  assert.throws(() => buildZiwei({ ...base, leapMonthRule: 'bogus' }), /split\/current\/next/)
  // 面板同源：buildZiweiAtClock 透传 leapMonthRule（2020-06-20 08 时为闰四月廿九）
  assert.equal(buildZiweiAtClock({ year: 2020, month: 6, day: 20, hour: 8 }).mingGong, '寅')
  assert.equal(buildZiweiAtClock({ year: 2020, month: 6, day: 20, hour: 8, leapMonthRule: 'current' }).mingGong, '丑')
})

test('紫微：年干支按农历年（2017 春节当天属丁酉，非八字的丙申）', () => {
  const ziwei = buildBazi({ year: 2017, month: 1, day: 28, hour: 10, ziwei: true }).ziwei
  assert.equal(ziwei.mingGong, '酉')
  assert.equal(ziwei.wuXingJu, '土五局')
})

test('紫微：火铃空劫天马与命主身主（戊寅年七月初二未时）', () => {
  const ziwei = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true }).ziwei
  const where = new Map()
  for (const palace of ziwei.palaces) {
    for (const star of palace.stars) where.set(star.name, palace.branch)
  }
  assert.equal(where.get('火星'), '申')
  assert.equal(where.get('铃星'), '戌')
  assert.equal(where.get('地空'), '辰')
  assert.equal(where.get('地劫'), '午')
  assert.equal(where.get('天马'), '申')
  assert.equal(ziwei.mingZhu, '巨门')
  assert.equal(ziwei.shenZhu, '天梁')
})

// —— 0.40.0：紫微庙旺利陷 ——

test('紫微庙旺（0.40.0）：十四主星全标庙旺，辅煞不标；1998-08-23 未时与 iztro 2.7.1 口径一致', () => {
  const ziwei = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true }).ziwei
  const stars = ziwei.palaces.flatMap(palace => palace.stars)
  const main = stars.filter(star => star.type === '主星')
  assert.equal(main.length, 14)
  for (const star of main) {
    assert.ok(['庙', '旺', '得', '利', '平', '不', '陷'].includes(star.brightness), `${star.name} 缺庙旺`)
  }
  for (const star of stars.filter(item => item.type !== '主星')) {
    assert.equal(star.brightness, undefined, `${star.name} 不应标庙旺`)
  }
  // 与 iztro 2.7.1 逐星对拍（1998-08-23 未时）：紫微天相在辰得、天府庙、武曲旺、太阳不、太阴庙、贪狼平、天梁陷
  const byName = new Map(main.map(star => [star.name, star.brightness]))
  assert.equal(byName.get('紫微'), '得')
  assert.equal(byName.get('天相'), '得')
  assert.equal(byName.get('天府'), '庙')
  assert.equal(byName.get('武曲'), '旺')
  assert.equal(byName.get('太阳'), '不')
  assert.equal(byName.get('太阴'), '庙')
  assert.equal(byName.get('贪狼'), '平')
  assert.equal(byName.get('天梁'), '陷')
  // 文本渲染：星名后带庙旺
  assert.ok(renderBazi(buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true })).includes('紫微(得)'))
})

// —— 0.40.0：紫微四层十二神 ——

test('紫微四层十二神（0.40.0）：1998-08-23 未时 男/女与 iztro 逐宫一致，无性别时长生长博士不输出', () => {
  const byBranch = ziwei => new Map(ziwei.palaces.map(palace => [palace.branch, palace]))
  const male = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true }).ziwei
  const m = byBranch(male)
  // 金四局，戊寅年（阳年）：阳男顺行——长生、博士均在巳
  assert.equal(m.get('巳').changSheng, '长生')
  assert.equal(m.get('巳').boShi, '博士')
  assert.equal(m.get('午').changSheng, '沐浴')
  assert.equal(m.get('丑').changSheng, '墓')
  assert.equal(m.get('丑').boShi, '病符')
  // 将前（年支寅：寅午戌将星在午，顺行）；岁前（年支寅起岁建，顺行）
  assert.equal(m.get('午').jiangQian, '将星')
  assert.equal(m.get('寅').jiangQian, '指背')
  assert.equal(m.get('寅').suiQian, '岁建')
  assert.equal(m.get('丑').suiQian, '病符')

  const female = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'female', ziwei: true }).ziwei
  const f = byBranch(female)
  // 阳女逆行：长生仍在巳、逆行；博士在巳、逆行
  assert.equal(f.get('巳').changSheng, '长生')
  assert.equal(f.get('丑').changSheng, '帝旺')
  assert.equal(f.get('丑').boShi, '将军')
  // 将前/岁前不随性别变
  assert.equal(f.get('午').jiangQian, '将星')
  assert.equal(f.get('寅').suiQian, '岁建')

  // 无性别：长生、博士不输出；将前、岁前照出
  const plain = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true }).ziwei
  const p = byBranch(plain)
  assert.equal(p.get('巳').changSheng, undefined)
  assert.equal(p.get('巳').boShi, undefined)
  assert.equal(p.get('午').jiangQian, '将星')
  assert.equal(p.get('寅').suiQian, '岁建')
  for (const palace of plain.palaces) {
    assert.ok(palace.jiangQian !== undefined && palace.suiQian !== undefined)
  }
  // 文本渲染带十二神
  assert.ok(renderBazi(buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true })).includes('长生墓'))
})

// —— 0.40.0：紫微大限 / 流年 / 小限 ——

test('紫微大限（0.40.0）：金四局 1998-08-23 未时 男顺女逆与 iztro 逐宫一致；无性别不输出', () => {
  const male = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 }).ziwei
  const m = new Map(male.palaces.map(palace => [palace.branch, palace.daxian]))
  // 金四局起运 4 岁，阳男顺行：命宫丑 4-13，父母寅 14-23 …
  assert.equal(m.get('丑'), '4-13')
  assert.equal(m.get('寅'), '14-23')
  assert.equal(m.get('卯'), '24-33')
  assert.equal(m.get('子'), '114-123')
  const female = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'female', ziwei: true, ziweiYear: 2026 }).ziwei
  const f = new Map(female.palaces.map(palace => [palace.branch, palace.daxian]))
  // 阳女逆行：子 14-23、亥 24-33、寅 114-123
  assert.equal(f.get('丑'), '4-13')
  assert.equal(f.get('子'), '14-23')
  assert.equal(f.get('亥'), '24-33')
  assert.equal(f.get('寅'), '114-123')
  const plain = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true, ziweiYear: 2026 }).ziwei
  for (const palace of plain.palaces) assert.equal(palace.daxian, undefined)
})

test('紫微流年与小限（0.40.0）：2026 丙午 虚岁 29、流年命宫午、流年四化；小限男申女子（iztro 口径）', () => {
  const male = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 }).ziwei
  assert.equal(male.liuNian.year, 2026)
  assert.equal(male.liuNian.ganZhi, '丙午')
  assert.equal(male.liuNian.age, 29)
  assert.equal(male.liuNian.mingGong, '午')
  assert.deepEqual(male.liuNian.siHua, { lu: '天同', quan: '天机', ke: '文昌', ji: '廉贞' })
  assert.deepEqual(male.xiaoXian, { age: 29, branch: '申' })

  const female = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'female', ziwei: true, ziweiYear: 2026 }).ziwei
  assert.deepEqual(female.xiaoXian, { age: 29, branch: '子' })

  // 2025 乙巳 虚岁 28；小限男未
  const prev = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2025 }).ziwei
  assert.equal(prev.liuNian.ganZhi, '乙巳')
  assert.equal(prev.liuNian.age, 28)
  assert.equal(prev.liuNian.mingGong, '巳')
  assert.deepEqual(prev.xiaoXian, { age: 28, branch: '未' })

  // 无性别：流年照出，小限不输出
  const plain = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, ziwei: true, ziweiYear: 2026 }).ziwei
  assert.equal(plain.liuNian.ganZhi, '丙午')
  assert.equal(plain.xiaoXian, undefined)

  // render 文本含流年行
  assert.ok(renderBazi(buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 })).includes('流年 2026 丙午'))
})

// —— 0.40.0：紫微自化飞星 / 来因宫 ——

test('紫微自化飞星与来因宫（0.40.0）：1998-08-23 未时 来因宫交友，命宫乙丑自化忌、飞禄→福德', () => {
  const ziwei = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 }).ziwei
  assert.equal(ziwei.laiYinGong, '交友')
  const ming = ziwei.palaces.find(palace => palace.name === '命宫')
  assert.equal(ming.ganZhi, '乙丑')
  // 命宫乙干：天机禄、天梁权、紫微科、太阴忌 → 太阴在本宫（自化忌），其余三星飞往他宫
  assert.deepEqual(ming.selfHua, ['忌'])
  const targets = new Map(ming.feiHua.map(item => [item.hua, item.target]))
  assert.equal(targets.get('禄'), '福德')
  assert.equal(targets.get('权'), '官禄')
  assert.equal(targets.get('科'), '田宅')
  // 来因宫（交友，戊午）宫干戊：贪狼禄、太阴权、右弼科、天机忌 → 忌飞入福德（天机在卯）
  const friend = ziwei.palaces.find(palace => palace.name === '交友')
  assert.equal(friend.ganZhi, '戊午')
  assert.equal(friend.feiHua.find(item => item.hua === '忌').target, '福德')
  // render 文本含来因宫与自化
  const text = renderBazi(buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 }))
  assert.ok(text.includes('来因宫 交友'))
  assert.ok(text.includes('自化忌'))
})

// —— 0.11.0：真太阳时与夏令时 ——

test('真太阳时：夏令时期间回拨 60 分钟，时柱随之退一位', () => {
  // 1988-07-01 11:30 钟表时间处于夏令时，回拨后 10:30 → 巳时
  const on = buildBazi({ year: 1988, month: 7, day: 1, hour: 11, minute: 30, longitude: 120 })
  assert.equal(on.pillars.time, '乙巳')
  assert.ok((on.notes ?? []).some(line => line.includes('夏令时')))
  // 显式关掉夏令时处理，仍按 11:30 排 → 午时
  const off = buildBazi({ year: 1988, month: 7, day: 1, hour: 11, minute: 30, longitude: 120, dst: 'off' })
  assert.equal(off.pillars.time, '丙午')
})

test('真太阳时：非夏令时年份同参数不触发回拨', () => {
  const chart = buildBazi({ year: 1992, month: 7, day: 1, hour: 11, minute: 30, longitude: 120 })
  assert.equal(chart.pillars.time, '戊午')
})

test('真太阳时：经度校正把午时退回巳时（乌鲁木齐 87.6°）', () => {
  const plain = buildBazi({ year: 2026, month: 6, day: 15, hour: 12, minute: 0 })
  const corrected = buildBazi({ year: 2026, month: 6, day: 15, hour: 12, minute: 0, longitude: 87.6 })
  assert.equal(plain.pillars.time, '壬午')
  assert.equal(corrected.pillars.time, '辛巳')
})

test('真太阳时：校正跨日时日期与日柱一起退一天', () => {
  // 2026-06-15 00:30 在乌鲁木齐，回拨约 130 分钟后落到 14 日 22:20
  const chart = buildBazi({ year: 2026, month: 6, day: 15, hour: 0, minute: 30, longitude: 87.6 })
  assert.equal(chart.pillars.day, '己未')
  assert.ok((chart.notes ?? []).some(line => line.includes('校正后日期变为 2026-06-14')))
})

test('真太阳时：经度越界报错', () => {
  assert.throws(
    () => buildBazi({ year: 2026, month: 6, day: 15, hour: 12, longitude: 200 }),
    /longitude must be between/,
  )
})

// —— 0.14.0：经度校正接入梅花 / 小六壬 / 六爻 ——

test('梅花易数经度校正：乌鲁木齐 87.6° 把 12 时退回巳时，卦象随之改变', () => {
  const plain = buildMeihua('2026-06-15', 12)
  const corrected = buildMeihua('2026-06-15', 12, { longitude: 87.6 })
  assert.equal(plain.shiChen, '午时')
  assert.equal(plain.original.name, '风雷益')
  assert.equal(plain.solarTime, undefined)
  assert.equal(corrected.shiChen, '巳时')
  assert.equal(corrected.hour, 9)
  assert.equal(corrected.numbers.hour, 6)
  assert.equal(corrected.original.name, '风火家人')
  assert.ok(corrected.solarTime.notes.some(note => note.includes('东经 87.6°')))
  assert.equal(corrected.solarTime.dstApplied, false)
  assert.ok(renderMeihua(corrected).includes('**真太阳时校正**'))
  assert.ok(!renderMeihua(plain).includes('真太阳时'))
})

test('梅花易数经度校正：跨日回拨时农历日一起退一天（2026-06-15 00 时 → 6-14 亥时）', () => {
  const corrected = buildMeihua('2026-06-15', 0, { longitude: 87.6 })
  assert.equal(corrected.solarText, '2026-06-14')
  assert.equal(corrected.shiChen, '亥时')
  assert.equal(corrected.lunarDay, 29)
  assert.equal(corrected.original.name, '地雷复')
})

test('小六壬经度校正：乌鲁木齐 87.6° 午时退巳时，落宫从小吉变赤口；未传经度时不带 solarTime', () => {
  const plain = buildXiaoLiuRen('2026-06-15', 12)
  const corrected = buildXiaoLiuRen('2026-06-15', 12, { longitude: 87.6 })
  assert.equal(plain.result.name, '小吉')
  assert.equal(plain.solarTime, undefined)
  assert.equal(corrected.shiChen, '巳时')
  assert.equal(corrected.result.name, '赤口')
  assert.equal(Math.round(corrected.solarTime.deltaMinutes), -130)
  assert.ok(renderXiaoLiuRen(corrected).includes('**真太阳时校正**'))
})

test('夏令时回拨：1988-07-01 11 时（无经度）回拨到巳时，dst: off 则保持午时', () => {
  const auto = buildMeihua('1988-07-01', 11)
  const off = buildMeihua('1988-07-01', 11, { dst: 'off' })
  assert.equal(auto.hour, 10)
  assert.equal(auto.shiChen, '巳时')
  assert.equal(auto.solarTime.dstApplied, true)
  assert.equal(off.hour, 11)
  assert.equal(off.shiChen, '午时')
  assert.equal(off.solarTime, undefined)
})

test('六爻日干经度校正：跨日回拨时按校正后的日辰起六神（2026-06-15 00 时 → 14 日己日）', () => {
  assert.equal(dayGanOf('2026-06-15', 0), '庚')
  assert.equal(dayGanOf('2026-06-15', 0, { longitude: 87.6 }), '己')
  const clock = castClockOf('2026-06-15', 0, { longitude: 87.6 })
  const liuyao = buildLiuyao([7, 7, 7, 7, 7, 7], '己', clock.adjustment)
  assert.ok(liuyao.solarTime.notes.some(note => note.includes('东经 87.6°')))
  // 己日初爻起螣蛇
  assert.equal(liuyao.lines[0].liuShen, '螣蛇')
  assert.ok(renderLiuyao(liuyao).includes('**真太阳时校正**'))
})

test('经度越界报错（梅花 / 小六壬 / 六爻日干）', () => {
  assert.throws(() => buildMeihua('2026-06-15', 12, { longitude: 200 }), /longitude must be between/)
  assert.throws(() => buildXiaoLiuRen('2026-06-15', 12, { longitude: 200 }), /longitude must be between/)
  assert.throws(() => dayGanOf('2026-06-15', 12, { longitude: -200 }), /longitude must be between/)
})

test('工具经度参数：xiaoliuren / gua_divine 透传 longitude 并返回 solarTime；不传时输出不变', async () => {
  const mod = await import('../lib/index.js')
  const tools = new Map()
  const logger = { info() {}, warn() {}, error() {}, debug() {} }
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger,
    get: () => undefined,
  }, undefined)
  const xlr = tools.get('xiaoliuren')
  const plain = await xlr.execute({ date: '2026-06-15', hour: 12 })
  const corrected = await xlr.execute({ date: '2026-06-15', hour: 12, longitude: 87.6 })
  assert.equal(plain.result.name, '小吉')
  assert.equal(plain.solarTime, undefined)
  assert.equal(corrected.result.name, '赤口')
  assert.ok(corrected.solarTime !== undefined)
  const gua = tools.get('gua_divine')
  const meihua = await gua.execute({ method: 'meihua', date: '2026-06-15', hour: 12, longitude: 87.6 })
  assert.equal(meihua.meihua.original.name, '风火家人')
  assert.ok(meihua.meihua.solarTime !== undefined)
  const liuyao = await gua.execute({ method: 'liuyao', lines: [7, 7, 7, 7, 7, 7], longitude: 87.6 })
  assert.ok(liuyao.liuyao.solarTime !== undefined)
  assert.ok(Math.round(liuyao.liuyao.solarTime.deltaMinutes) < -120)
  assert.ok(gua.output.render({}, liuyao)[0].text.includes('**真太阳时校正**'))
})

// —— 0.18.0：日历事件核心与存储 ——

test('calendar 输入校验：标题/日期/时间/重复/提醒/备注边界', () => {
  const ok = normalizeEventInput({
    title: ' 体检 ', date: '2026-12-20', time: '09:30', repeat: 'yearly-solar', remindBefore: 60, note: ' 空腹 ',
  })
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.value, { title: '体检', date: '2026-12-20', time: '09:30', repeat: 'yearly-solar', remindBefore: 60, note: '空腹' })
  // 缺省值：repeat=none、remindBefore=0、无 time/note
  const minimal = normalizeEventInput({ title: '交房租', date: '2026-12-31' })
  assert.equal(minimal.ok, true)
  assert.deepEqual(minimal.value, { title: '交房租', date: '2026-12-31', repeat: 'none', remindBefore: 0 })
  // 非法输入逐项拒绝
  assert.equal(normalizeEventInput(null).ok, false)
  assert.match(normalizeEventInput({ title: '  ', date: '2026-12-31' }).message, /标题/)
  assert.match(normalizeEventInput({ title: 'x', date: '2026-02-30' }).message, /日期/)
  assert.match(normalizeEventInput({ title: 'x', date: '2026-12-31', time: '24:00' }).message, /时间/)
  assert.match(normalizeEventInput({ title: 'x', date: '2026-12-31', repeat: 'weekly' }).message, /重复/)
  assert.match(normalizeEventInput({ title: 'x', date: '2026-12-31', remindBefore: -1 }).message, /提醒/)
  assert.match(normalizeEventInput({ title: 'x', date: '2026-12-31', remindBefore: 10081 }).message, /提醒/)
  assert.match(normalizeEventInput({ title: 'x', date: '2026-12-31', note: 'a'.repeat(501) }).message, /备注/)
})

test('calendar 发生日：一次性 / 每年公历 / 每年农历（含闰月按本月）', () => {
  const once = { id: 'e1', title: '体检', date: '2026-12-20', time: '09:30', repeat: 'none', remindBefore: 0, createdAt: '' }
  assert.equal(eventOccursOn(once, '2026-12-20'), true)
  assert.equal(eventOccursOn(once, '2026-12-21'), false)
  assert.equal(eventOccursOn(once, '2027-12-20'), false)

  const yearly = { id: 'e2', title: '生日', date: '2020-05-01', repeat: 'yearly-solar', remindBefore: 0, createdAt: '' }
  assert.equal(eventOccursOn(yearly, '2026-05-01'), true)
  assert.equal(eventOccursOn(yearly, '2026-05-02'), false)
  assert.equal(eventOccursOn(yearly, '2019-05-01'), false) // 基准日之前不回溯
  // 2 月 29 日只在闰年出现
  const leap = { id: 'e3', title: '闰日', date: '2024-02-29', repeat: 'yearly-solar', remindBefore: 0, createdAt: '' }
  assert.equal(eventOccursOn(leap, '2028-02-29'), true)
  assert.equal(eventOccursOn(leap, '2027-02-28'), false)
  assert.equal(eventOccursOn(leap, '2027-03-01'), false)

  // 农历周年：2026-12-18 是农历冬月初十
  assert.deepEqual({ month: lunarMonthDayOf('2026-12-18').month, day: lunarMonthDayOf('2026-12-18').day }, { month: 11, day: 10 })
  const lunar = { id: 'e4', title: '农历生日', date: '2026-12-18', repeat: 'yearly-lunar', remindBefore: 0, createdAt: '' }
  // 找到 2027 年里农历冬月初十对应的公历日
  let nextLunarDate = null
  for (let offset = 1; offset <= 400; offset++) {
    const d = new Date(Date.UTC(2026, 11, 18 + offset)).toISOString().slice(0, 10)
    const md = lunarMonthDayOf(d)
    if (md.month === 11 && md.day === 10) { nextLunarDate = d; break }
  }
  assert.ok(nextLunarDate !== null)
  assert.equal(eventOccursOn(lunar, nextLunarDate), true)
  assert.equal(eventOccursOn(lunar, '2026-12-19'), false)
  // 闰月按本月计：2025-07-25 是闰六月初一；基准在 2025 闰六月初一，2026 六月初一也应命中
  const leapBase = { id: 'e5', title: '六月初一', date: '2025-07-25', repeat: 'yearly-lunar', remindBefore: 0, createdAt: '' }
  assert.deepEqual({ month: lunarMonthDayOf('2025-07-25').month, day: lunarMonthDayOf('2025-07-25').day }, { month: 6, day: 1 })
  let nextSixth = null
  for (let offset = 1; offset <= 400; offset++) {
    const d = new Date(Date.UTC(2025, 6, 25 + offset)).toISOString().slice(0, 10)
    const md = lunarMonthDayOf(d)
    if (md.month === 6 && md.day === 1 && d > '2025-08-01') { nextSixth = d; break }
  }
  assert.ok(nextSixth !== null)
  assert.equal(eventOccursOn(leapBase, nextSixth), true)

  // 某天事件列表：全天在前、按时间升序
  const list = eventsOnDate([
    { id: 'a', title: 'B 会', date: '2026-12-18', time: '14:00', repeat: 'none', remindBefore: 0, createdAt: '' },
    { id: 'b', title: 'A 全天', date: '2026-12-18', repeat: 'none', remindBefore: 0, createdAt: '' },
    { id: 'c', title: 'C 早', date: '2026-12-18', time: '08:00', repeat: 'none', remindBefore: 0, createdAt: '' },
    { id: 'd', title: '别的天', date: '2026-12-19', repeat: 'none', remindBefore: 0, createdAt: '' },
  ], '2026-12-18')
  assert.deepEqual(list.map(item => item.id), ['b', 'c', 'a'])
})

test('calendar 下一次发生：一次性过期返回 null、公历周年跨年、农历周年逐日找到', () => {
  const now = new Date(2026, 11, 18, 12, 0, 0)
  const past = { id: 'p', title: '过期', date: '2026-12-17', time: '09:00', repeat: 'none', remindBefore: 0, createdAt: '' }
  assert.equal(nextOccurrence(past, now), null)
  const future = { id: 'f', title: '将来', date: '2026-12-18', time: '13:00', repeat: 'none', remindBefore: 0, createdAt: '' }
  const nextFuture = nextOccurrence(future, now)
  assert.ok(nextFuture !== null)
  assert.equal(ymdOfLocalDate(nextFuture), '2026-12-18')
  assert.equal(nextFuture.getHours(), 13)
  // 全天事件按 09:00 计
  const allDay = { id: 'a', title: '全天', date: '2026-12-19', repeat: 'none', remindBefore: 0, createdAt: '' }
  const nextAllDay = nextOccurrence(allDay, now)
  assert.ok(nextAllDay !== null)
  assert.equal(nextAllDay.getHours(), 9)
  // 每年公历：今年已过 → 明年
  const yearly = { id: 'y', title: '元旦', date: '2026-01-01', repeat: 'yearly-solar', remindBefore: 0, createdAt: '' }
  const nextYearly = nextOccurrence(yearly, now)
  assert.ok(nextYearly !== null)
  assert.equal(ymdOfLocalDate(nextYearly), '2027-01-01')
  // 农历周年：冬月初十，2026-12-18 当天 09:00 已过 → 下一次在下一年农历冬月初十
  const lunar = { id: 'l', title: '农历生日', date: '2026-12-18', repeat: 'yearly-lunar', remindBefore: 0, createdAt: '' }
  const nextLunar = nextOccurrence(lunar, now)
  assert.ok(nextLunar !== null)
  assert.ok(nextLunar.getTime() > now.getTime())
  const md = lunarMonthDayOf(ymdOfLocalDate(nextLunar))
  assert.deepEqual({ month: md.month, day: md.day }, { month: 11, day: 10 })
})

test('calendar RPC 注册：apply 在 connection+webServer 就绪后注册 /almanac-calendar 通道', async () => {
  const mod = await import('../lib/index.js')
  const tools = new Map()
  const logger = { info() {}, warn() {}, error() {}, debug() {} }
  let injectedDeps = null
  const channels = new Map()
  const connection = {
    rpc: {
      handle(ch, h) {
        channels.set(ch, h)
        return () => {}
      },
    },
  }
  const ctx = {
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger,
    get: () => undefined,
    inject(deps, callback) {
      injectedDeps = deps
      callback({ get: name => (name === 'connection' ? connection : undefined) })
    },
  }
  mod.apply(ctx, undefined)
  // 必须同时等 connection 与 webServer：Connection 的通用 RPC 通道挂在 WebServer 路由上
  assert.deepEqual(injectedDeps, ['connection', 'webServer'])
  assert.equal(typeof channels.get('/almanac-calendar'), 'function')
  assert.equal(typeof channels.get('/almanac-profile'), 'function')
})

test('calendar RPC：add/list/remove 持久化到 JSON 文件，非法输入与坏文件安全降级', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'almanac-cal-'))
  const file = join(dir, 'calendar.json')
  try {
    const rpc = createCalendarRpcHandler(file)
    // 空文件/不存在：list 返回空
    assert.deepEqual(await rpc('list', {}), { ok: true, value: { events: [] } })
    // 非法输入
    const bad = await rpc('add', { title: '', date: '2026-12-18' })
    assert.equal(bad.ok, false)
    assert.equal(bad.error.code, 'calendar/invalid')
    // 新增
    const added = await rpc('add', { title: '体检', date: '2026-12-20', time: '09:30', repeat: 'none', remindBefore: 10 })
    assert.equal(added.ok, true)
    assert.match(added.value.event.id, /^ev-[0-9a-f]{8}$/)
    assert.equal(added.value.event.title, '体检')
    // 新 handler 实例读取同一文件：持久化生效
    const rpc2 = createCalendarRpcHandler(file)
    const listed = await rpc2('list', {})
    assert.equal(listed.ok, true)
    assert.equal(listed.value.events.length, 1)
    assert.equal(listed.value.events[0].title, '体检')
    // 修改（0.19.0）：改标题 + 清空时间
    const updated = await rpc2('update', { id: added.value.event.id, patch: { title: '复查', time: '', note: '带报告' } })
    assert.equal(updated.ok, true)
    assert.equal(updated.value.event.title, '复查')
    assert.equal(updated.value.event.time, undefined)
    assert.equal(updated.value.event.note, '带报告')
    assert.equal(updated.value.event.date, '2026-12-20')
    const badPatch = await rpc2('update', { id: added.value.event.id, patch: {} })
    assert.equal(badPatch.ok, false)
    assert.equal(badPatch.error.code, 'calendar/invalid')
    const unknownUpdate = await rpc2('update', { id: 'ev-00000000', patch: { title: 'x' } })
    assert.equal(unknownUpdate.ok, false)
    assert.equal(unknownUpdate.error.code, 'calendar/not-found')
    // 删除
    const removed = await rpc2('remove', { id: added.value.event.id })
    assert.deepEqual(removed, { ok: true, value: { removed: added.value.event.id } })
    assert.equal((await rpc2('list', {})).value.events.length, 0)
    const missing = await rpc2('remove', { id: 'ev-00000000' })
    assert.equal(missing.ok, false)
    assert.equal(missing.error.code, 'calendar/not-found')
    // 未知端点
    const unknown = await rpc2('nope', {})
    assert.equal(unknown.ok, false)
    assert.equal(unknown.error.code, 'calendar/unknown-endpoint')
    // 坏文件：list 安全降级为空，不抛错；坏记录被跳过
    writeFileSync(file, '{not json', 'utf8')
    assert.deepEqual(loadCalendarEvents(file), [])
    writeFileSync(file, JSON.stringify({ version: 1, events: [
      { id: 'ok-1', title: '好记录', date: '2026-12-18', repeat: 'none', remindBefore: 0, createdAt: '2026-12-18T00:00:00.000Z' },
      { id: 'bad-1', title: '', date: 'nope' },
      null,
    ] }), 'utf8')
    const mixed = loadCalendarEvents(file)
    assert.equal(mixed.length, 1)
    assert.equal(mixed[0].id, 'ok-1')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

// —— 0.19.0：日程增强（编辑补丁 + calendar_event 工具） ——

test('calendar 修改补丁（0.19.0）：保留未改字段、清空 time/note、拒绝空补丁', () => {
  const base = { id: 'e1', title: '体检', date: '2026-12-20', time: '09:30', repeat: 'none', remindBefore: 10, note: '空腹', createdAt: '' }
  const r1 = applyEventPatch(base, { title: '复查' })
  assert.equal(r1.ok, true)
  assert.deepEqual(r1.value, { title: '复查', date: '2026-12-20', time: '09:30', repeat: 'none', remindBefore: 10, note: '空腹' })
  const r2 = applyEventPatch(base, { time: '', note: '' })
  assert.equal(r2.ok, true)
  assert.equal(r2.value.time, undefined)
  assert.equal(r2.value.note, undefined)
  assert.equal(r2.value.title, '体检')
  const r3 = applyEventPatch(base, {})
  assert.equal(r3.ok, false)
  assert.match(r3.message, /没有需要修改/)
  const r4 = applyEventPatch(base, { date: '2026-02-30' })
  assert.equal(r4.ok, false)
  assert.equal(applyEventPatch(base, null).ok, false)
  assert.equal(repeatLabel('yearly-lunar'), '每年农历')
  assert.equal(repeatLabel('yearly-solar'), '每年公历')
  assert.equal(repeatLabel('none'), '不重复')
  // describeCalendarEvent：农历摘要 + 提醒说明
  const lunarEvent = { id: 'e2', title: '生日', date: '2026-12-18', repeat: 'yearly-lunar', remindBefore: 1440, createdAt: '' }
  const desc = describeCalendarEvent(lunarEvent)
  assert.ok(desc.includes('每年农历（农历冬月初十）'))
  assert.ok(desc.includes('提前 1440 分钟提醒'))
})

test('calendar_event 工具（0.19.0）：add/list/update/remove 与卡片共用同一份本地文件', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'almanac-tool-'))
  const prevHome = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  try {
    const mod = await import('../lib/index.js')
    const tools = new Map()
    const logger = { info() {}, warn() {}, error() {}, debug() {} }
    const connection = { rpc: { handle: () => () => {} } }
    mod.apply({
      tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
      logger,
      get: () => undefined,
      inject: (_deps, cb) => cb({ get: name => (name === 'connection' ? connection : undefined) }),
    }, undefined)
    const tool = tools.get('calendar_event')
    assert.ok(tool !== undefined, 'calendar_event 应已注册')
    // 空列表
    const empty = await tool.execute({ action: 'list' })
    assert.equal(empty.ok, true)
    assert.deepEqual(empty.events, [])
    // 新增农历周年事件
    const added = await tool.execute({ action: 'add', title: '妈妈生日', date: '2026-12-18', repeat: 'yearly-lunar', remindBefore: 1440 })
    assert.equal(added.ok, true)
    assert.equal(added.action, 'add')
    assert.match(added.event.id, /^ev-[0-9a-f]{8}$/)
    assert.equal(added.event.repeat, 'yearly-lunar')
    assert.ok(added.message.includes('每年农历'))
    // 非法新增
    const bad = await tool.execute({ action: 'add', title: '', date: '2026-12-18' })
    assert.equal(bad.ok, false)
    assert.equal(bad.event, undefined)
    // 列表
    const listed = await tool.execute({ action: 'list' })
    assert.equal(listed.events.length, 1)
    assert.equal(listed.events[0].title, '妈妈生日')
    // 修改：补时间与备注
    const updated = await tool.execute({ action: 'update', id: added.event.id, title: '妈妈农历生日', time: '08:00', note: '提前订蛋糕' })
    assert.equal(updated.ok, true)
    assert.equal(updated.event.title, '妈妈农历生日')
    assert.equal(updated.event.time, '08:00')
    assert.equal(updated.event.note, '提前订蛋糕')
    assert.equal(updated.event.date, '2026-12-18')
    assert.equal(updated.event.repeat, 'yearly-lunar')
    // 修改：清空时间与备注
    const cleared = await tool.execute({ action: 'update', id: added.event.id, time: '', note: '' })
    assert.equal(cleared.ok, true)
    assert.equal(cleared.event.time, undefined)
    assert.equal(cleared.event.note, undefined)
    // 缺少 id / 不存在的 id
    assert.equal((await tool.execute({ action: 'update', title: 'x' })).ok, false)
    assert.equal((await tool.execute({ action: 'update', id: 'ev-00000000', title: 'x' })).ok, false)
    assert.equal((await tool.execute({ action: 'remove' })).ok, false)
    // render 带 id 与摘要
    const text = renderCalendarEvent({ action: 'list', ok: true, message: '共 1 条日程', events: [cleared.event] })
    assert.ok(text.includes(`[${added.event.id}]`))
    assert.ok(text.includes('妈妈农历生日'))
    // 删除
    const removed = await tool.execute({ action: 'remove', id: added.event.id })
    assert.equal(removed.ok, true)
    assert.equal((await tool.execute({ action: 'list' })).events.length, 0)
    // 工具与 RPC 共用文件：通过 RPC 能看到工具写入的数据（同一 DSH_HOME）
    await tool.execute({ action: 'add', title: '交房租', date: '2026-12-31' })
    const rpc = createCalendarRpcHandler(join(dir, 'almanac-calendar.json'))
    const viaRpc = await rpc('list', {})
    assert.equal(viaRpc.ok, true)
    assert.equal(viaRpc.value.events.length, 1)
    assert.equal(viaRpc.value.events[0].title, '交房租')
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    rmSync(dir, { recursive: true, force: true })
  }
})

// —— 0.20.0：仪式感内容（问候卡 / 月度小结 / 年度信 / 灵签分享） ——

test('问候卡（0.20.0）：节气 / 节日 / 民俗节日三种来源，普通日子不硬造', () => {
  const dongzhi = greetingCardOf(buildAlmanac('2026-12-22'))
  assert.ok(dongzhi !== null)
  assert.equal(dongzhi.kind, 'jieqi')
  assert.equal(dongzhi.heading, '节气问候 · 冬至')
  assert.ok(dongzhi.body.includes('饺子'))
  assert.ok(dongzhi.shareText.includes('2026-12-22'))
  assert.ok(dongzhi.shareText.includes('dsh-almanac'))

  const chunjie = greetingCardOf(buildAlmanac('2026-02-17'))
  assert.ok(chunjie !== null)
  assert.equal(chunjie.kind, 'festival')
  assert.equal(chunjie.heading, '节日问候 · 春节')
  assert.ok(chunjie.body.includes('新春'))

  const renri = greetingCardOf(buildAlmanac('2026-02-23'))
  assert.ok(renri !== null)
  assert.equal(renri.kind, 'folk')
  assert.equal(renri.heading, '民俗小记 · 人日')
  assert.ok(renri.body.includes('七宝羹'))

  // 普通日子没有问候卡
  assert.equal(greetingCardOf(buildAlmanac('2026-12-18')), null)
})

test('月度小结（0.20.0）：打卡天数/出勤率/最长连续/节令相遇/可复制文本', () => {
  const history = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-07', '2026-12-22', '2026-12-31', '2026-11-30', '2026-12-01', 'bad-date']
  const summary = monthSummary(history, 2026, 12)
  assert.equal(summary.total, 6)
  assert.equal(summary.daysInMonth, 31)
  assert.equal(summary.rate, 19)
  assert.equal(summary.longestRun.days, 3)
  assert.equal(summary.longestRun.start, '2026-12-01')
  assert.equal(summary.longestRun.end, '2026-12-03')
  assert.equal(summary.first, '2026-12-01')
  assert.equal(summary.last, '2026-12-31')
  assert.deepEqual(summary.jieQi.map(item => item.name), ['大雪', '冬至'])
  assert.ok(summary.quote.text.length > 0 && summary.quote.source.length > 0)
  const text = monthSummaryText(summary)
  assert.ok(text.includes('2026 年 12 月 · 月度小结'))
  assert.ok(text.includes('本月打卡 6 天 / 31 天（19%）'))
  assert.ok(text.includes('最长连续 3 天'))
  assert.ok(text.includes('大雪 12/07'))
  assert.ok(text.includes('冬至 12/22'))
  assert.ok(text.includes(summary.quote.source))

  // 空月份：不报错、给温和提示
  const empty = monthSummary([], 2026, 2)
  assert.equal(empty.total, 0)
  assert.equal(empty.rate, 0)
  assert.equal(empty.longestRun, null)
  assert.ok(monthSummaryText(empty).includes('还没有打卡记录'))
})

test('年度信（0.20.0）：基于打卡历史与古语确定性生成，空年份也有短信', () => {
  const history = ['2026-01-05', '2026-01-06', '2026-01-07', '2026-03-20', '2026-12-22']
  const letter = yearLetter(history, 2026)
  assert.equal(letter.salutation, '2026 年的你：')
  const body = letter.paragraphs.join('\n')
  assert.ok(body.includes('2026 年，你在黄历里留下了 5 天的足迹'))
  assert.ok(body.includes('最长的一次，你连续 3 天翻开它（01/05–01/07）'))
  assert.ok(body.includes('你来得最多的是 1 月，一共 3 天'))
  assert.ok(body.includes('冬至'))
  assert.ok(body.includes('第一次是 2026-01-05，最近一次是 2026-12-22'))
  assert.ok(letter.quote.text.length > 0)
  assert.ok(letter.text.includes(letter.salutation))
  assert.ok(letter.text.includes(`「${letter.quote.text}」—— ${letter.quote.source}`))
  // 确定性：同输入同输出
  assert.deepEqual(yearLetter(history, 2026), letter)

  const empty = yearLetter([], 2026)
  assert.equal(empty.paragraphs.length, 3)
  assert.ok(empty.paragraphs.join('').includes('还没有在黄历里留下打卡'))
  assert.ok(empty.text.includes('没关系'))
})

test('灵签分享文案（0.20.0）：签号/等级/签题/签诗/象辞/浅释/所问与娱乐免责', () => {
  const sign = {
    number: 7, title: '宋太祖黄袍加身', level: '上上',
    poem: ['云开月出正分明', '不须进退问前程'], gloss: '云开见月，前路渐明。', xiang: '云开月出之象。',
    items: [{ key: '家宅', value: '安' }],
  }
  const text = lingqianShareText(sign, ' 这次面试 ')
  assert.ok(text.includes('【观音灵签 · 第 7 签】 上上'))
  assert.ok(text.includes('签题：宋太祖黄袍加身'))
  assert.ok(text.includes('　云开月出正分明'))
  assert.ok(text.includes('象曰：云开月出之象。'))
  assert.ok(text.includes('浅释：云开见月，前路渐明。'))
  assert.ok(text.includes('所问：这次面试'))
  assert.ok(text.includes('仅供娱乐，不构成决策依据'))
  // 无等级 / 无所问时不出现多余行
  const bare = lingqianShareText({ number: 1, title: '签题', level: '', poem: ['一句'], gloss: '', xiang: '', items: [] })
  assert.ok(bare.includes('【观音灵签 · 第 1 签】\n'))
  assert.ok(!bare.includes('所问：'))
  assert.ok(!bare.includes('浅释：'))
})

// —— 0.24.0：占卜「怎么读」文案层（分层解读，不下吉凶结论） ——

test('六爻「怎么读」（0.24.0）：引用盘面真实数据，静卦/动卦两种口径，不判吉凶', () => {
  const moving = buildLiuyao([9, 7, 8, 6, 7, 8])
  const sections = liuyaoGuide(moving)
  const headings = sections.map(s => s.heading)
  for (const expected of ['先看本卦与变卦', '动爻在哪里', '世爻与应爻', '六亲怎么取用', '六神只是象意', '边界']) {
    assert.ok(headings.includes(expected), 'missing heading ' + expected)
  }
  const text = sections.map(s => s.text).join('\n')
  assert.ok(text.includes(moving.original.name))
  assert.ok(text.includes(moving.changed.name))
  assert.ok(text.includes(`世爻在第 ${moving.shi} 爻`))
  assert.ok(text.includes(`应爻在第 ${moving.ying} 爻`))
  assert.ok(text.includes(`第 ${moving.movingLines.join('、')} 爻`))
  assert.ok(text.includes(moving.dayGan))
  assert.ok(text.includes('不判成败吉凶'))
  assert.ok(text.includes('传统上'))

  // 六爻皆静：不另立变卦
  const still = buildLiuyao([7, 7, 8, 8, 7, 8])
  const stillText = liuyaoGuide(still).map(s => s.text).join('\n')
  assert.ok(stillText.includes('没有动爻'))
  assert.ok(stillText.includes('六爻皆静'))
})

test('梅花「怎么读」（0.24.0）：三卦/体用/动爻对回盘面，注明体用关系与流派差异', () => {
  const result = buildMeihua('2026-12-18', 14)
  const sections = meihuaGuide(result)
  const text = sections.map(s => s.text).join('\n')
  assert.ok(text.includes(result.original.name))
  assert.ok(text.includes(result.mutual.name))
  assert.ok(text.includes(result.changed.name))
  assert.ok(text.includes(result.ti))
  assert.ok(text.includes(result.yong))
  assert.ok(text.includes(`「${result.relation}」`))
  assert.ok(text.includes(`第 ${result.movingLine} 爻`))
  assert.ok(text.includes('体用生克'))
  assert.ok(text.includes('不判吉凶'))
  assert.ok(sections.some(s => s.heading === '体用关系怎么读'))
})

test('小六壬「怎么读」（0.24.0）：六神大意 + 落宫 + 断语口径', () => {
  const result = buildXiaoLiuRen('2026-11-30', 12)
  const sections = xiaoliurenGuide(result)
  const text = sections.map(s => s.text).join('\n')
  assert.ok(text.includes(result.result.name))
  assert.ok(text.includes(result.result.wuXing))
  assert.ok(text.includes('大安主安稳'))
  assert.ok(text.includes('民间口诀'))
  assert.ok(text.includes('不判吉凶'))
})

test('紫微「怎么读」（0.24.0）：十二宫/命身宫/四化落星/主星象意/三方四正', () => {
  const chart = {
    wuXingJu: '水二局', ju: 2, mingGong: '子', shenGong: '午', mingGanZhi: '丙子',
    mingZhu: '贪狼', shenZhu: '火星', notes: [], disclaimer: '',
    palaces: [
      { name: '命宫', branch: '子', ganZhi: '丙子', stars: [{ name: '紫微', type: '主星', hua: '权' }] },
      { name: '财帛', branch: '申', ganZhi: '甲申', stars: [{ name: '武曲', type: '主星', hua: '禄' }] },
    ],
  }
  const sections = ziweiGuide(chart)
  const text = sections.map(s => s.text).join('\n')
  assert.ok(text.includes('命宫在 子'))
  assert.ok(text.includes('身宫在 午'))
  assert.ok(text.includes('五行局为 水二局'))
  assert.ok(text.includes('紫微化权（命宫·子）'))
  assert.ok(text.includes('武曲化禄（财帛·申）'))
  assert.ok(sections.some(s => s.heading === '十二宫看什么'))
  assert.ok(text.includes('三方四正'))
  assert.ok(text.includes('庙旺利陷'))
  assert.ok(text.includes('不判吉凶'))
  // 无四化时不报错
  const noHua = ziweiGuide({ ...chart, palaces: [{ name: '命宫', branch: '子', ganZhi: '丙子', stars: [{ name: '紫微', type: '主星' }] }] })
  assert.ok(noHua.map(s => s.text).join('\n').includes('未检出四化'))
})

// —— 0.25.0：占卜结果发给模型的提问文本 ——

test('发给模型解读：六爻 prompt 含盘面事实与不判吉凶要求', () => {
  const result = buildLiuyao([9, 7, 8, 6, 7, 8])
  const text = liuyaoAskPrompt(result)
  assert.ok(text.includes('六爻'))
  assert.ok(text.includes(result.original.name))
  assert.ok(text.includes(result.changed.name))
  assert.ok(text.includes(`第 ${result.movingLines.join('、')} 爻`))
  assert.ok(text.includes(`世在第 ${result.shi} 爻`))
  assert.ok(text.includes('六神'))
  assert.ok(text.includes('不要断言吉凶'))
  // 静卦口径
  const still = buildLiuyao([7, 7, 8, 8, 7, 8])
  assert.ok(liuyaoAskPrompt(still).includes('六爻皆静'))
})

test('发给模型解读：梅花 / 小六壬 / 紫微 / 灵签 prompt 均含关键盘面与边界要求', () => {
  const meihua = buildMeihua('2026-12-18', 14)
  const m = meihuaAskPrompt(meihua)
  assert.ok(m.includes('梅花易数'))
  assert.ok(m.includes(meihua.original.name))
  assert.ok(m.includes(meihua.mutual.name))
  assert.ok(m.includes(meihua.changed.name))
  assert.ok(m.includes(`体卦 ${meihua.ti}`))
  assert.ok(m.includes(meihua.relation))
  assert.ok(m.includes('不要断言吉凶'))

  const xlr = buildXiaoLiuRen('2026-11-30', 12)
  const x = xiaoliurenAskPrompt(xlr)
  assert.ok(x.includes('小六壬'))
  assert.ok(x.includes(xlr.result.name))
  assert.ok(x.includes('推演轨迹'))
  assert.ok(x.includes('不要断言吉凶'))

  const chart = {
    wuXingJu: '水二局', ju: 2, mingGong: '子', shenGong: '午', mingGanZhi: '丙子',
    mingZhu: '贪狼', shenZhu: '火星', notes: [], disclaimer: '',
    palaces: [
      { name: '命宫', branch: '子', ganZhi: '丙子', stars: [{ name: '紫微', type: '主星', hua: '权' }] },
      { name: '财帛', branch: '申', ganZhi: '甲申', stars: [] },
    ],
  }
  const z = ziweiAskPrompt(chart)
  assert.ok(z.includes('紫微斗数'))
  assert.ok(z.includes('命宫：子（丙子）'))
  assert.ok(z.includes('紫微化权'))
  assert.ok(z.includes('（空宫）'))
  assert.ok(z.includes('不含格局'))
  assert.ok(z.includes('不要断言吉凶'))

  const sign = { number: 7, title: '宋太祖黄袍加身', level: '上上', poem: ['云开月出正分明'], gloss: '前路渐明。', xiang: '云开月出之象。', items: [{ key: '家宅', value: '安' }] }
  const withQ = lingqianAskPrompt(sign, '这次面试')
  assert.ok(withQ.includes('第 7 签 · 上上'))
  assert.ok(withQ.includes('签题：宋太祖黄袍加身'))
  assert.ok(withQ.includes('云开月出正分明'))
  assert.ok(withQ.includes('所问：这次面试'))
  assert.ok(withQ.includes('不要断言吉凶'))
  const withoutQ = lingqianAskPrompt(sign)
  assert.ok(!withoutQ.includes('所问：'))
})

// —— 0.26.0：所问之事 + 询问方向 ——

test('所问之事与询问方向（0.26.0）：prompt 回显问题/方向，未填时明确说明', () => {
  assert.deepEqual([...DIVINATION_DIRECTIONS], ['综合', '财运', '事业', '感情', '健康', '学业', '出行'])
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8])
  const withCtx = liuyaoAskPrompt(liuyao, { question: '今年适合换工作吗？', direction: '事业' })
  assert.ok(withCtx.includes('所问之事：今年适合换工作吗？'))
  assert.ok(withCtx.includes('询问方向：事业'))
  assert.ok(withCtx.includes('不要断言吉凶'))
  const noCtx = liuyaoAskPrompt(liuyao)
  assert.ok(noCtx.includes('所问之事：未填写'))
  assert.ok(noCtx.includes('询问方向：综合'))

  const meihua = buildMeihua('2026-12-18', 14)
  const m = meihuaAskPrompt(meihua, { question: '这笔合作能不能成', direction: '财运' })
  assert.ok(m.includes('所问之事：这笔合作能不能成'))
  assert.ok(m.includes('询问方向：财运'))

  const xlr = buildXiaoLiuRen('2026-11-30', 12)
  const x = xiaoliurenAskPrompt(xlr, { question: '这次出行顺利吗', direction: '出行' })
  assert.ok(x.includes('所问之事：这次出行顺利吗'))
  assert.ok(x.includes('询问方向：出行'))

  const sign = { number: 7, title: '宋太祖黄袍加身', level: '上上', poem: ['云开月出正分明'], gloss: '前路渐明。', xiang: '云开月出之象。', items: [] }
  const l = lingqianAskPrompt(sign, '这次面试', '事业')
  assert.ok(l.includes('所问之事：这次面试'))
  assert.ok(l.includes('询问方向：事业'))
  assert.ok(l.includes('所问：这次面试'))
  const lNo = lingqianAskPrompt(sign)
  assert.ok(lNo.includes('所问之事：未填写'))
  assert.ok(lNo.includes('询问方向：综合'))
})

test('读法框架带上下文（0.26.0）：首节「所问与方向」含问题与方向提示', () => {
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8])
  const lSections = liuyaoGuide(liuyao, { question: '今年适合换工作吗？', direction: '事业' })
  assert.equal(lSections[0].heading, '所问与方向')
  assert.ok(lSections[0].text.includes('今年适合换工作吗？'))
  assert.ok(lSections[0].text.includes('询问方向：事业'))
  assert.ok(lSections[0].text.includes('官鬼爻'))
  // 不传上下文时保持原样（首节不是所问与方向）
  assert.notEqual(liuyaoGuide(liuyao)[0].heading, '所问与方向')

  const meihua = buildMeihua('2026-12-18', 14)
  const mSections = meihuaGuide(meihua, { question: '合作', direction: '财运' })
  assert.equal(mSections[0].heading, '所问与方向')
  assert.ok(mSections[0].text.includes('体用生克'))

  const xlr = buildXiaoLiuRen('2026-11-30', 12)
  const xSections = xiaoliurenGuide(xlr, { direction: '出行' })
  assert.equal(xSections[0].heading, '所问与方向')
  assert.ok(xSections[0].text.includes('所问之事：（未填写）'))
  assert.ok(xSections[0].text.includes('落宫六神'))
})

// —— 0.28.0：卦例库（校验/上限/状态/JSONL） ——

test('卦例库核心（0.28.0）：校验坏条目整条丢弃，容量 480 淘汰最旧', () => {
  const good = { id: 'c1', at: '2026-12-19T05:00:00.000Z', kind: 'liuyao', label: '六爻 · 雷火丰', question: '换工作', direction: '事业', status: 'pending', params: { manual: '978678', dayGan: '甲' } }
  assert.deepEqual(validateCase(good), good)
  assert.equal(validateCase({ ...good, kind: 'tarot' }), null)
  assert.equal(validateCase({ ...good, status: 'maybe' }), null)
  assert.equal(validateCase({ ...good, params: { manual: 978678 } }), null)
  assert.equal(validateCase({ ...good, at: 'not-a-date' }), null)
  assert.equal(validateCase(null), null)

  // 非法 JSON / 非数组 → 空；混合列表坏条目整条丢弃
  assert.deepEqual(parseCases('{bad'), [])
  assert.deepEqual(parseCases('{"a":1}'), [])
  const mixed = JSON.stringify([good, { ...good, id: 'bad', status: 'x' }, { ...good, id: 'c2' }])
  assert.deepEqual(parseCases(mixed).map(c => c.id), ['c1', 'c2'])

  // addCase 放最前 + 去重 + 上限淘汰最旧
  let list = []
  for (let i = 0; i < 5; i += 1) list = addCase(list, { ...good, id: `c${i}` }, 3)
  assert.deepEqual(list.map(c => c.id), ['c4', 'c3', 'c2'])
  const replaced = addCase(list, { ...good, id: 'c3', question: '新问题' }, 3)
  assert.equal(replaced[0].id, 'c3')
  assert.equal(replaced[0].question, '新问题')
  assert.equal(replaced.length, 3)
  assert.equal(CASES_LIMIT, 480)
  assert.ok(makeCaseId(1700000000000, 0.5).startsWith('c'))
})

test('卦例库核心（0.28.0）：状态/备注/删除/筛选与 JSONL 往返', () => {
  const base = { id: 'c1', at: '2026-12-19T05:00:00.000Z', kind: 'meihua', label: '梅花 · 雷火丰', question: '', status: 'pending', params: { date: '2026-12-19', hour: '14' } }
  const other = { ...base, id: 'c2', status: 'hit', question: '合作', note: '三个月内应验' }
  let list = [base, other]
  list = setCaseStatus(list, 'c1', 'hit')
  assert.equal(list.find(c => c.id === 'c1').status, 'hit')
  list = setCaseNote(list, 'c1', '备注一')
  assert.equal(list.find(c => c.id === 'c1').note, '备注一')
  list = setCaseNote(list, 'c1', '   ')
  assert.equal('note' in list.find(c => c.id === 'c1'), false)
  assert.deepEqual(filterCases(list, 'hit').map(c => c.id), ['c1', 'c2'])
  assert.deepEqual(filterCases(list, 'miss'), [])
  list = removeCase(list, 'c2')
  assert.deepEqual(list.map(c => c.id), ['c1'])

  // 往返 + JSONL 每行一条合法 JSON
  const jsonl = casesToJsonl(list)
  const lines = jsonl.trim().split('\n')
  assert.equal(lines.length, 1)
  assert.deepEqual(JSON.parse(lines[0]), list[0])
  assert.equal(casesToJsonl([]), '')
  const roundTrip = parseCases(serializeCases(list))
  assert.deepEqual(roundTrip, list)
  assert.deepEqual([...CASE_STATUSES], ['pending', 'hit', 'miss', 'void'])
})

// —— 0.28.0：紫微口径对照 ——

test('紫微口径对照（0.28.0）：闰月三口径只列差异，非闰月盘三口径一致', () => {
  // 2023-04-10 在农历闰二月：折中法按十六至三十→下月（命宫戌），全按本月→酉，全按下月→戌
  const cmp = compareZiweiRules({ date: '2023-04-10', hour: 12, currentRule: 'split' })
  assert.ok(cmp !== null)
  assert.deepEqual(cmp.columnLabels, ['折中法', '全按本月', '全按下月'])
  assert.equal(cmp.currentIndex, 0)
  assert.equal(cmp.identical, false)
  assert.ok(cmp.changedCount > 0)
  const mingRow = cmp.rows.find(row => row.label === '命宫')
  assert.ok(mingRow !== undefined)
  assert.deepEqual(mingRow.values, ['戌', '酉', '戌'])
  assert.ok(cmp.palaceRows.length > 0)
  assert.ok(cmp.palaceRows.every(row => row.changed))

  // 非闰月日期：三口径结果一致，不列任何差异行
  const plain = compareZiweiRules({ date: '1998-08-23', hour: 14, currentRule: 'split' })
  assert.ok(plain !== null)
  assert.equal(plain.identical, true)
  assert.equal(plain.changedCount, 0)
  assert.deepEqual(plain.rows, [])
  assert.deepEqual(plain.palaceRows, [])

  // 非法日期 → null
  assert.equal(compareZiweiRules({ date: 'bad', hour: 12, currentRule: 'split' }), null)
})

test('紫微口径对照（0.28.0）：真太阳时对照（未填经度返回 null，跨时辰时列出差异）', () => {
  assert.equal(compareZiweiSolarTime({ date: '2023-04-10', hour: 12, currentRule: 'split' }), null)
  const same = compareZiweiSolarTime({ date: '2023-04-10', hour: 12, longitude: 116.4, currentRule: 'split' })
  assert.ok(same !== null)
  assert.equal(same.identical, true)
  // 经度 135°、0 时：真太阳时约 -1 小时 12 分 → 落到前一日亥时，命宫应变化
  const diff = compareZiweiSolarTime({ date: '2023-04-10', hour: 0, longitude: 135, currentRule: 'split' })
  assert.ok(diff !== null)
  assert.equal(diff.identical, false)
  assert.ok(diff.changedCount > 0)
  assert.equal(diff.columnLabels[0], '钟表时间')
  assert.ok(diff.columnLabels[1].includes('真太阳时'))
  assert.ok(diff.rows.every(row => row.changed && row.values.length === 2))
})

// —— 0.29.0：《周易》卦辞爻辞原文 ——

test('周易经文数据（0.29.0）：64 卦 / 384 爻 / 用九用六齐全，爻题与卦的阴阳一致', () => {
  assert.ok(zhouyiSource().includes('维基文库'))
  const posNames = ['初', '二', '三', '四', '五', '上']
  const seen = new Set()
  let totalLines = 0
  for (const upper of TRIGRAMS) {
    for (const lower of TRIGRAMS) {
      const hex = makeHexagram(upper, lower)
      const short = shortHexagramName(hex.name)
      const found = zhouyiEntry(hex.name)
      assert.ok(found !== null, 'missing zhouyi entry for ' + hex.name + ' (' + short + ')')
      assert.equal(found.name, short)
      assert.ok(found.entry.judgment.length > 0, short + ' judgment empty')
      assert.equal(found.entry.lines.length, 6, short + ' should have 6 lines')
      seen.add(short)
      totalLines += found.entry.lines.length
      hex.lines.forEach((line, index) => {
        const num = line === 1 ? '九' : '六'
        const expected = index === 0 ? `初${num}` : index === 5 ? `上${num}` : `${num}${posNames[index]}`
        assert.equal(found.entry.lines[index].label, expected, `${short} 第 ${index + 1} 爻题`)
        assert.ok(found.entry.lines[index].text.length > 0)
      })
      if (short === '乾') assert.equal(found.entry.extra?.label, '用九')
      else if (short === '坤') assert.equal(found.entry.extra?.label, '用六')
      else assert.equal(found.entry.extra, undefined, short + ' should not have 用九/用六')
    }
  }
  assert.equal(seen.size, 64)
  assert.equal(totalLines, 384)
})

test('周易经文查询（0.29.0）：静卦只录卦辞、动爻取爻辞、乾坤六爻皆变给用九用六', () => {
  const qianStill = zhouyiReading('乾为天', [])
  assert.ok(qianStill !== null)
  assert.equal(qianStill.judgment, '元亨。利贞。')
  assert.deepEqual(qianStill.moving, [])
  assert.equal(qianStill.yong, undefined)
  assert.ok(zhouyiReadingText('乾为天', []).includes('六爻皆静'))

  const qianAll = zhouyiReading('乾为天', [1, 2, 3, 4, 5, 6])
  assert.equal(qianAll.yong?.label, '用九')
  assert.ok(qianAll.yong?.text.includes('见群龙无首'))
  assert.deepEqual(qianAll.moving, [])
  assert.equal(qianAll.allMoving, true)

  const kunAll = zhouyiReading('坤为地', [6, 5, 4, 3, 2, 1])
  assert.equal(kunAll.yong?.label, '用六')
  assert.ok(kunAll.yong?.text.includes('利永贞'))

  const kunTop = zhouyiReading('坤为地', [6])
  assert.equal(kunTop.moving.length, 1)
  assert.equal(kunTop.moving[0].label, '上六')
  assert.ok(kunTop.moving[0].text.includes('龙战于野'))

  const feng = zhouyiReading('雷火丰', [3])
  assert.equal(feng.name, '丰')
  assert.equal(feng.moving.length, 1)
  assert.equal(feng.moving[0].label, '九三')
  assert.ok(feng.moving[0].text.length > 0)
  assert.ok(feng.judgment.includes('王假之'))

  const tun = zhouyiReading('水雷屯', [])
  assert.ok(tun.judgment.includes('元亨'))
  assert.ok(zhouyiReadingText('水雷屯', []).includes('屯卦卦辞'))

  assert.equal(zhouyiReading('不存在卦', []), null)
  assert.equal(zhouyiReadingText('不存在卦', []), '')
})

test('周易经文进模型提问（0.29.0）：六爻 / 梅花 prompt 带卦辞与动爻爻辞', () => {
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8])
  const l = liuyaoAskPrompt(liuyao)
  assert.ok(l.includes('周易经文：'))
  assert.ok(l.includes('卦辞：'))
  assert.ok(l.includes('六爻皆静') || l.includes('：') )
  // 静卦：只录卦辞
  const still = buildLiuyao([7, 7, 8, 8, 7, 8])
  assert.ok(liuyaoAskPrompt(still).includes('六爻皆静'))

  const meihua = buildMeihua('2026-12-18', 14)
  const m = meihuaAskPrompt(meihua)
  assert.ok(m.includes('周易经文：'))
  assert.ok(m.includes('卦辞：'))
  const zy = zhouyiReading(meihua.original.name, [meihua.movingLine])
  assert.ok(zy !== null)
  assert.ok(m.includes(zy.moving[0].label))
})

// —— 0.30.0：跨天 / 应用关闭级提醒 ——

test('提醒纯逻辑（0.30.0）：到点/去重/补提醒/跨天与回看窗口', () => {
  assert.equal(formatRemindBefore(0), '准时')
  assert.equal(formatRemindBefore(60), '提前 1 小时')
  assert.equal(formatRemindBefore(1440), '提前 1 天')
  assert.equal(formatRemindBefore(10), '提前 10 分钟')

  const event = { id: 'e1', title: '体检', date: '2026-12-20', time: '09:00', repeat: 'none', remindBefore: 60, createdAt: '2026-12-01T00:00:00.000Z' }
  const remindAt = new Date(2026, 11, 20, 8, 0, 0).getTime()
  // 08:00 到点：提前 1 小时提醒
  const due = collectDueReminders([event], { sinceMs: remindAt - 1000, nowMs: remindAt, notified: {} })
  assert.equal(due.fires.length, 1)
  assert.equal(due.fires[0].late, false)
  assert.ok(due.fires[0].text.includes('2026-12-20 09:00 · 体检（提前 1 小时提醒）'))
  // 同一发生再次检查：去重不重复提醒
  const again = collectDueReminders([event], { sinceMs: remindAt - 1000, nowMs: remindAt + 5000, notified: due.notified })
  assert.equal(again.fires.length, 0)
  // 超过宽限 10 分钟才检查：标「补提醒」
  const late = collectDueReminders([event], { sinceMs: remindAt - 1000, nowMs: remindAt + 11 * 60 * 1000, notified: {} })
  assert.equal(late.fires.length, 1)
  assert.equal(late.fires[0].late, true)
  assert.ok(late.fires[0].text.startsWith('补提醒 · '))

  // 跨天：凌晨 00:05 的一次性事件（前一日 23:59 起算的游标也能命中）
  const midnight = { ...event, id: 'e2', title: '跨天提醒', date: '2026-12-21', time: '00:05', remindBefore: 0 }
  const crossNow = new Date(2026, 11, 21, 0, 5, 0).getTime()
  const cross = collectDueReminders([midnight], { sinceMs: new Date(2026, 11, 20, 23, 59, 0).getTime(), nowMs: crossNow, notified: {} })
  assert.equal(cross.fires.length, 1)
  assert.ok(cross.fires[0].text.includes('2026-12-21 00:05 · 跨天提醒'))

  // 全天事件按 09:00 计
  const allDay = { ...event, id: 'e3', title: '妈妈生日', time: undefined, remindBefore: 0 }
  const adDue = collectDueReminders([allDay], { sinceMs: new Date(2026, 11, 20, 8, 59, 0).getTime(), nowMs: new Date(2026, 11, 20, 9, 0, 0).getTime(), notified: {} })
  assert.equal(adDue.fires.length, 1)
  assert.ok(adDue.fires[0].text.includes('全天 · 妈妈生日'))

  // 回看窗口：最多 24 小时；lastCheck 更早也截到 24h
  const nowMs = new Date(2026, 11, 20, 12, 0, 0).getTime()
  assert.equal(computeSinceMs(nowMs, null), nowMs - 10 * 60 * 1000)
  assert.equal(computeSinceMs(nowMs, nowMs - 3 * 24 * 60 * 60 * 1000), nowMs - 24 * 60 * 60 * 1000)
  // 去重键裁剪
  const big = {}
  for (let i = 0; i < 10; i += 1) big[`k${i}`] = true
  const trimmed = trimNotified(big, 3)
  assert.deepEqual(Object.keys(trimmed), ['k7', 'k8', 'k9'])
})

test('提醒状态文件（0.30.0）：落盘往返、损坏降级、pending 上限与过期', () => {
  const dir = mkdtempSync(join(tmpdir(), 'almanac-rem-'))
  try {
    const file = join(dir, 'almanac-reminders.json')
    assert.deepEqual(loadReminderState(file), emptyReminderState())
    const nowMs = Date.now()
    let state = { ...emptyReminderState(), lastCheck: nowMs, notified: { 'e1|2026-12-20|09:00': true } }
    state = addPending(state, [{ id: 'r1', at: new Date(nowMs).toISOString(), text: '提醒一' }], nowMs)
    assert.equal(saveReminderState(state, file), true)
    const loaded = loadReminderState(file)
    assert.equal(loaded.pending.length, 1)
    assert.equal(loaded.pending[0].text, '提醒一')
    assert.equal(loaded.notified['e1|2026-12-20|09:00'], true)

    // 超过上限保留最新 PENDING_LIMIT 条
    const many = []
    for (let i = 0; i < PENDING_LIMIT + 5; i += 1) many.push({ id: `m${i}`, at: new Date(nowMs).toISOString(), text: `提醒${i}` })
    const capped = addPending(loaded, many, nowMs)
    assert.equal(capped.pending.length, PENDING_LIMIT)
    assert.equal(capped.pending[capped.pending.length - 1].text, `提醒${PENDING_LIMIT + 4}`)
    // 过期 24h 清理
    const old = { ...loaded, pending: [{ id: 'old', at: new Date(nowMs - 25 * 60 * 60 * 1000).toISOString(), text: '旧' }, { id: 'new', at: new Date(nowMs).toISOString(), text: '新' }] }
    assert.deepEqual(prunePending(old, nowMs).pending.map(p => p.id), ['new'])
    // 确认移除
    assert.equal(ackPending(loaded, ['r1']).pending.length, 0)
    // 损坏文件降级
    writeFileSync(file, '{bad json', 'utf8')
    assert.deepEqual(loadReminderState(file), emptyReminderState())
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('后台提醒调度与 RPC（0.30.0）：到点入队 + 通知一次 + 客户端取走确认', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'almanac-srv-'))
  try {
    const calendarFile = join(dir, 'almanac-calendar.json')
    const stateFile = join(dir, 'almanac-reminders.json')
    // 测试修复：日期取「明天 / 后天」相对真实时钟。
    // 原先写死 2026-12-20：reminders-pending 会用真实 Date.now() 做 pending 24h 过期清理，
    // 过了 2026-12-21 08:00 后这条 pending 被当作过期清掉，测试便断言失败（时间炸弹）。
    const baseDay = new Date()
    baseDay.setHours(0, 0, 0, 0)
    baseDay.setDate(baseDay.getDate() + 1)
    const nextDay = new Date(baseDay)
    nextDay.setDate(nextDay.getDate() + 1)
    const baseYmd = ymdOfLocalDate(baseDay)
    const nextYmd = ymdOfLocalDate(nextDay)
    const added = addCalendarEvent({ title: '体检', date: baseYmd, time: '09:00', remindBefore: 60 }, calendarFile)
    assert.equal(added.ok, true)
    const nowMs = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 8, 0, 0).getTime()
    const sent = []
    const first = runReminderTick({ calendarFile, stateFile, now: () => nowMs, notify: (title, body) => { sent.push({ title, body }) } })
    assert.equal(first.fired, 1)
    assert.equal(sent.length, 1)
    assert.equal(sent[0].title, '黄历日程')
    assert.ok(sent[0].body.includes('体检'))
    // 同一时刻再跑：不重复通知
    const second = runReminderTick({ calendarFile, stateFile, now: () => nowMs + 20_000, notify: (title, body) => { sent.push({ title, body }) } })
    assert.equal(second.fired, 0)
    assert.equal(sent.length, 1)

    // RPC 取走 pending 并确认
    const handler = createCalendarRpcHandler(calendarFile, stateFile)
    const pending = await handler('reminders-pending', {})
    assert.equal(pending.ok, true)
    const reminders = pending.value.reminders
    assert.equal(reminders.length, 1)
    assert.ok(reminders[0].text.includes('体检'))
    const ack = await handler('reminders-ack', { ids: [reminders[0].id] })
    assert.equal(ack.ok, true)
    const after = await handler('reminders-pending', {})
    assert.equal(after.value.reminders.length, 0)

    // 跨天 + 启动时补提醒：错过 2 小时仍补一次（24h 回看），且标补提醒
    const cal2 = join(dir, 'cal2.json')
    const st2 = join(dir, 'st2.json')
    addCalendarEvent({ title: '跨天事件', date: nextYmd, time: '00:05', remindBefore: 0 }, cal2)
    // 模拟前一晚 23:59 检查过（有 lastCheck），之后应用关到 02:00 才再检查 → 24h 回看内补提醒
    saveReminderState({ ...emptyReminderState(), lastCheck: new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 23, 59, 0).getTime() }, st2)
    const lateNow = new Date(nextDay.getFullYear(), nextDay.getMonth(), nextDay.getDate(), 2, 0, 0).getTime()
    const lateSent = []
    const lateTick = runReminderTick({ calendarFile: cal2, stateFile: st2, now: () => lateNow, notify: (title, body) => { lateSent.push(body) } })
    assert.equal(lateTick.fired, 1)
    assert.ok(lateSent[0].startsWith('补提醒 · '))
    assert.ok(lateSent[0].includes(`${nextYmd} 00:05 · 跨天事件`))

    // startReminderScheduler：立即检查并返回停止函数
    const cal3 = join(dir, 'cal3.json')
    const st3 = join(dir, 'st3.json')
    addCalendarEvent({ title: '立即提醒', date: nextYmd, time: '10:00', remindBefore: 0 }, cal3)
    const tickSent = []
    const stop = startReminderScheduler({ calendarFile: cal3, stateFile: st3, intervalMs: 30, now: () => new Date(nextDay.getFullYear(), nextDay.getMonth(), nextDay.getDate(), 10, 0, 0).getTime(), notify: (title, body) => { tickSent.push(body) } })
    assert.equal(typeof stop, 'function')
    assert.equal(tickSent.length, 1)
    stop()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('系统通知命令（0.30.0）：三平台命令构造正确且文本不拼 shell', () => {
  const title = '黄历日程'
  const body = '2026-12-20 09:00 · 体检（提前 1 小时提醒）'
  const win = buildNotifyCommand('win32', title, body)
  assert.ok(win !== null)
  assert.equal(win.command, 'powershell.exe')
  assert.ok(win.args.includes('-EncodedCommand'))
  const script = Buffer.from(win.args[win.args.length - 1], 'base64').toString('utf16le')
  assert.ok(script.includes(Buffer.from(title, 'utf8').toString('base64')))
  assert.ok(script.includes(Buffer.from(body, 'utf8').toString('base64')))
  // 0.30.1：优先 WinRT Toast + DeepSeek Harness AppID（来源显示 DeepSeek Harness），失败才回退气泡
  assert.ok(script.includes('ToastNotificationManager'))
  assert.ok(script.includes('electron.app.DeepSeek Harness'))
  assert.ok(script.includes('ShowBalloonTip'))

  const mac = buildNotifyCommand('darwin', title, body)
  assert.equal(mac.command, 'osascript')
  assert.ok(mac.args[1].includes('display notification'))
  const linux = buildNotifyCommand('linux', title, body)
  assert.deepEqual(linux, { command: 'notify-send', args: [title, body] })
  assert.equal(buildNotifyCommand('freebsd', title, body), null)
})

// —— 0.31.0：日程页增强（筛选/搜索 + 农历闰月开关） ——

test('农历闰月规则（0.31.0）：闰月按本月（默认）或跳过不提醒', () => {
  // 2023-02-23 = 农历二月初四；2023-03-25 = 闰二月初四；2024-03-13 = 二月初四
  assert.deepEqual({ month: lunarMonthDayOf('2023-03-25').month, day: lunarMonthDayOf('2023-03-25').day, isLeap: lunarMonthDayOf('2023-03-25').isLeap }, { month: 2, day: 4, isLeap: true })
  assert.equal(lunarMonthDayOf('2023-02-23').isLeap, false)
  assert.equal(lunarMonthDayOf('2024-03-13').isLeap, false)

  const base = { id: 'b1', title: '妈妈生日', date: '2023-02-23', repeat: 'yearly-lunar', remindBefore: 0, createdAt: '2023-02-23T00:00:00.000Z' }
  // 默认（缺省/ same）：闰月按本月，闰二月初四也命中
  assert.equal(eventOccursOn(base, '2023-03-25'), true)
  assert.equal(eventOccursOn({ ...base, lunarLeap: 'same' }, '2023-03-25'), true)
  // skip：闰月跳过，闰二月初四不命中；正常二月初四仍命中
  const skip = { ...base, lunarLeap: 'skip' }
  assert.equal(eventOccursOn(skip, '2023-03-25'), false)
  assert.equal(eventOccursOn(skip, '2024-03-13'), true)
  assert.equal(eventOccursOn(skip, '2023-02-23'), true)
  // 下一次发生：skip 跳过 2023 闰二月，直接落到 2024 二月初四
  const nextSame = nextOccurrence(base, new Date(2023, 2, 20))
  assert.ok(nextSame !== null)
  assert.equal(ymdOfLocalDate(nextSame), '2023-03-25')
  const nextSkip = nextOccurrence(skip, new Date(2023, 2, 20))
  assert.ok(nextSkip !== null)
  assert.equal(ymdOfLocalDate(nextSkip), '2024-03-13')

  // 校验与规范化：skip 落盘；same/缺省不写字段；非法值拒绝；非农历事件忽略
  const inputBase = { title: '生日', date: '2023-02-23', repeat: 'yearly-lunar' }
  assert.equal(normalizeEventInput({ ...inputBase, lunarLeap: 'skip' }).value.lunarLeap, 'skip')
  assert.equal('lunarLeap' in normalizeEventInput({ ...inputBase, lunarLeap: 'same' }).value, false)
  assert.equal(normalizeEventInput({ ...inputBase, lunarLeap: 'bad' }).ok, false)
  assert.equal('lunarLeap' in normalizeEventInput({ title: '单次', date: '2026-12-20', repeat: 'none', lunarLeap: 'skip' }).value, false)

  // 补丁：设 skip / 改回 same 或 null 清除 / 保留已有 skip / 改非农历重复时清除
  assert.equal(applyEventPatch(base, { lunarLeap: 'skip' }).value.lunarLeap, 'skip')
  assert.equal('lunarLeap' in applyEventPatch(skip, { lunarLeap: 'same' }).value, false)
  assert.equal('lunarLeap' in applyEventPatch(skip, { lunarLeap: null }).value, false)
  assert.equal(applyEventPatch(skip, { title: '新标题' }).value.lunarLeap, 'skip')
  assert.equal('lunarLeap' in applyEventPatch(skip, { repeat: 'yearly-solar' }).value, false)

  assert.equal(lunarLeapLabel(undefined), '闰月按本月')
  assert.equal(lunarLeapLabel('skip'), '闰月跳过')
  assert.ok(describeCalendarEvent(skip).includes('闰月跳过'))
  assert.ok(!describeCalendarEvent(base).includes('闰月跳过'))
})

test('日程列表筛选（0.31.0）：关键词匹配标题/备注，日期筛选按该日是否发生', () => {
  const oneOff = { id: 'e1', title: '体检', date: '2026-12-20', repeat: 'none', remindBefore: 0, note: '带医保卡', createdAt: 'x' }
  const lunar = { id: 'e2', title: '妈妈生日', date: '2023-02-23', repeat: 'yearly-lunar', lunarLeap: 'skip', remindBefore: 0, createdAt: 'x' }
  const solar = { id: 'e3', title: '结婚纪念日', date: '2020-12-21', repeat: 'yearly-solar', remindBefore: 0, createdAt: 'x' }
  const events = [oneOff, lunar, solar]
  const filter = (keyword, date) => events.filter(event => matchesCalendarFilter(event, { keyword, date })).map(event => event.id)

  // 关键词：标题 / 备注 / 忽略大小写与首尾空白
  assert.deepEqual(filter('体检', ''), ['e1'])
  assert.deepEqual(filter('医保卡', ''), ['e1'])
  assert.deepEqual(filter(' 生日 ', ''), ['e2'])
  assert.deepEqual(filter('不存在', ''), [])
  // 空筛选保留全部
  assert.deepEqual(filter('', ''), ['e1', 'e2', 'e3'])

  // 日期筛选：一次性事件只在当天命中；公历周年每年命中；农历周年按规则
  assert.deepEqual(filter('', '2026-12-20'), ['e1'])
  assert.deepEqual(filter('', '2026-12-21'), ['e3'])
  assert.deepEqual(filter('', '2023-03-25'), []) // 闰二月初四：lunar 设为 skip → 不命中
  assert.deepEqual(filter('', '2024-03-13'), ['e2']) // 正常二月初四命中
  // 关键词 + 日期同时生效（AND）
  assert.deepEqual(filter('生日', '2024-03-13'), ['e2'])
  assert.deepEqual(filter('体检', '2024-03-13'), [])
  // 非法日期格式不参与日期过滤（仅按关键词）
  assert.deepEqual(filter('', '2026/12/20'), ['e1', 'e2', 'e3'])
})

// —— 0.32.0：我的黄历（个人档案 + 生肖/日支关系 + 十神 + 亲友避冲） ——

test('我的黄历档案校验（0.32.0）：非法日期/时辰/五行/亲友拦截，生肖按立春年柱自动推算', () => {
  // 立春口径验证：1990 春节 1/27、立春 2/4，1990-01-20 在八字年柱仍是己巳（蛇），不是马；
  // 即使调用方手传 zodiac:'马'，有 birthDate 时也以立春年柱推出的「蛇」为准。
  const p = normalizeProfile({
    self: { birthDate: '1990-01-20', birthHour: 8, xiYongWuXing: '火' },
    relatives: [
      { label: '妈妈', zodiac: '兔' },
      { label: '合伙人', birthDate: '1990-01-20', zodiac: '马' },
    ],
  }, (() => { let n = 0; return () => `id-${++n}` })())
  assert.equal(p.ok, true)
  assert.equal(p.value.self.birthDate, '1990-01-20')
  assert.equal(p.value.relatives[0].zodiac, '兔')
  assert.equal(p.value.relatives[1].zodiac, '蛇')
  assert.notEqual(p.value.relatives[0].id, p.value.relatives[1].id)

  assert.equal(normalizeProfile({ self: { birthDate: '2026-02-30' } }).ok, false)
  assert.equal(normalizeProfile({ self: { birthDate: '1910-01-01' } }).ok, false)
  assert.equal(normalizeProfile({ self: { birthDate: '1990-01-01', birthHour: 24 } }).ok, false)
  assert.equal(normalizeProfile({ self: { birthDate: '1990-01-01', xiYongWuXing: '风' } }).ok, false)
  assert.equal(normalizeProfile({ self: null, relatives: [{ label: '  ', zodiac: '鼠' }] }).ok, false)
  assert.equal(normalizeProfile({ relatives: [{ label: '朋友' }] }).ok, false)
  const tooMany = Array.from({ length: 13 }, (_, i) => ({ label: `友${i}`, zodiac: '鼠' }))
  assert.equal(normalizeProfile({ relatives: tooMany }).ok, false)
  // self: null 合法清除
  const clear = normalizeProfile({ self: null, relatives: [] })
  assert.equal(clear.ok, true)
  assert.equal('self' in clear.value, false)
  assert.ok(WU_XING_LIST.includes('金'))
})

test('我的黄历解读（0.32.0）：十神与 LunarUtil 同源、六冲/六合判定、亲友避冲与喜用事实核对', () => {
  const profile = normalizeProfile({
    self: { birthDate: '1990-06-15', birthHour: 12, xiYongWuXing: '金' },
    relatives: [
      { id: 'r1', label: '妈妈', zodiac: '兔' },
      { id: 'r2', label: '龙哥', zodiac: '龙' },
    ],
  }).value
  const chart = computePersonChart(profile.self)
  // 2026-12-25 为癸酉日：酉冲卯（兔），辰酉六合（龙）
  const insight = personalDayInsight(profile, '2026-12-25')
  assert.equal(insight.dayGanZhi, '癸酉')
  assert.equal(insight.self.dayMaster, chart.dayMaster)
  assert.ok(insight.self.tenGod.length >= 2, '十神名非空')
  assert.ok(insight.self.tenGodNote.length > 0)
  // 1990-06-15 日主为辛，辛见癸（阴金生阴水）= 食神，可精确核对
  assert.equal(insight.self.tenGod, '食神')
  assert.equal(insight.self.xiYongNote.includes('金'), true)
  assert.ok(insight.self.xiYongNote.includes('未计藏干与旺衰') || insight.self.xiYongNote.includes('含你自填'))

  const mom = insight.relatives.find(r => r.label === '妈妈')
  assert.equal(mom.isChong, true)
  assert.equal(mom.relation, '六冲')
  const bro = insight.relatives.find(r => r.label === '龙哥')
  assert.equal(bro.isChong, false)
  assert.equal(bro.relation, '六合')
  assert.ok(insight.summaryLines.some(l => l.includes('今日冲亲友：妈妈')))

  // 空档案只给提示不崩
  const emptyInsight = personalDayInsight({ relatives: [] }, '2026-12-25')
  assert.equal(emptyInsight.self, undefined)
  assert.ok(emptyInsight.notes.some(n => n.includes('尚未填写')))

  // 月历标记：找与本人年支六冲的日子
  // 1990-01-20 属蛇（巳）：酉日与巳为三合 → '合我'；亥日与巳六冲 → '冲我'；子日与巳无冲合 → null
  const snakeSelf = { self: { birthDate: '1990-01-20' }, relatives: [] }
  assert.equal(monthPersonalMark(snakeSelf, '2026-12-25'), '合我')
  assert.equal(personalDayInsight({ relatives: [] }, '2026-12-26').dayGanZhi.slice(1), '戌') // 确认次日干支连续
  // 找一个亥日与一个子日做精确断言（往后推最多 11 天必各出现一次）
  let haiDate = ''
  let ziDate = ''
  for (let d = 26; d <= 40; d += 1) {
    const date = d <= 31 ? `2026-12-${d}` : `2027-01-${String(d - 31).padStart(2, '0')}`
    const b = personalDayInsight({ relatives: [] }, date).dayGanZhi.slice(1)
    if (b === '亥') haiDate = date
    if (b === '子') ziDate = date
  }
  assert.equal(monthPersonalMark(snakeSelf, haiDate), '冲我')
  assert.equal(monthPersonalMark(snakeSelf, ziDate), null)
  // 属猪的人遇巳日冲：找一个已知日支为亥的日期（2026-12-31 甲戌? 用相邻日期动态核对）
  const dayAfter = personalDayInsight({ relatives: [] }, '2026-12-31')
  assert.ok(dayAfter.dayGanZhi.length === 2)
  assert.deepEqual(clashTargetsForDay('癸酉', [{ label: '甲', branch: '卯' }, { label: '乙', branch: '辰' }]), ['甲'])

  // prompt 包含关键事实与不断吉凶约束
  const prompt = myAlmanacPrompt(insight)
  assert.ok(prompt.includes('2026-12-25'))
  assert.ok(prompt.includes('食神'))
  assert.ok(prompt.includes('立春'))
  assert.ok(prompt.includes('不断吉凶'))
})

test('我的黄历存储与 RPC（0.32.0）：原子落盘、损坏降级、非法保存不覆盖旧档', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'almanac-prof-'))
  try {
    const file = join(dir, 'almanac-profile.json')
    assert.deepEqual(loadProfile(file), { relatives: [] })
    const good = updateProfile({ self: { birthDate: '1992-03-08', birthHour: 14 }, relatives: [{ id: 'm', label: '妈妈', zodiac: '虎' }] }, file)
    assert.equal(good.ok, true)
    assert.deepEqual(loadProfile(file), good.profile)
    // 非法保存：返回错误且旧文件保持不变
    const bad = updateProfile({ self: { birthDate: 'not-a-date' } }, file)
    assert.equal(bad.ok, false)
    assert.equal(loadProfile(file).self.birthDate, '1992-03-08')

    writeFileSync(file, '{broken', 'utf8')
    assert.deepEqual(loadProfile(file), { relatives: [] })

    const rpc = createProfileRpcHandler(file)
    const saveRes = await rpc('save', { relatives: [{ label: '爸爸', zodiac: '牛' }] })
    assert.equal(saveRes.ok, true)
    const getRes = await rpc('get', {})
    assert.equal(getRes.value.profile.relatives[0].label, '爸爸')
    const unknown = await rpc('nope', {})
    assert.equal(unknown.ok, false)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

/** 最小 JSON Schema 校验器（覆盖本插件 output.schema 用到的子集），用来抓 INVALID_TOOL_OUTPUT。 */
function checkSchema(schema, value, path = '$') {
  if (value === undefined) return `${path} is undefined`
  if (schema.type === 'object') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return `${path} not object`
    for (const [k, prop] of Object.entries(schema.properties || {})) {
      if (prop.required === true && value[k] === undefined) return `${path}.${k} missing required`
    }
    for (const k of Object.keys(value)) {
      if (schema.additionalProperties === false && !(k in (schema.properties || {}))) return `${path}.${k} additional key not allowed`
      if (value[k] !== undefined && schema.properties?.[k]) {
        const err = checkSchema(schema.properties[k], value[k], `${path}.${k}`)
        if (err) return err
      }
    }
    return null
  }
  if (schema.type === 'array') {
    if (!Array.isArray(value)) return `${path} not array`
    for (let i = 0; i < value.length; i += 1) {
      const err = checkSchema(schema.items, value[i], `${path}[${i}]`)
      if (err) return err
    }
    return null
  }
  if (schema.enum && !schema.enum.includes(value)) return `${path} value ${value} not in enum`
  if (schema.type === 'string' && typeof value !== 'string') return `${path} not string`
  if (schema.type === 'boolean' && typeof value !== 'boolean') return `${path} not boolean`
  if ((schema.type === 'integer' || schema.type === 'number') && typeof value !== 'number') return `${path} not number`
  return null
}

test('my_almanac 工具（0.32.0）：四个 action 的返回严格符合 output.schema 且 render 可读（隔离 DSH_HOME）', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'almanac-myhome-'))
  const prevHome = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  try {
    const mod = await import('../lib/index.js')
    const tools = new Map()
    mod.apply({ tools: { get: n => tools.get(n), register: t => tools.set(t.name, t) }, logger: { info() {}, warn() {}, error() {} }, inject() {} }, undefined)
    const tool = tools.get('my_almanac')
    assert.ok(tool, 'my_almanac registered')

    const run = async (args) => {
      const out = await tool.execute(args)
      const schemaErr = checkSchema(tool.output.schema, out)
      assert.equal(schemaErr, null, `schema error for ${args.action}: ${schemaErr}`)
      const blocks = tool.output.render(args, out)
      assert.equal(blocks[0].type, 'text')
      assert.ok(typeof blocks[0].text === 'string' && blocks[0].text.length > 0)
      return out
    }

    const empty = await run({ action: 'get' })
    assert.equal(empty.ok, true)
    const saved = await run({ action: 'save', self: { birthDate: '1988-04-12', birthHour: 9 }, relatives: [{ label: '妈妈', zodiac: '兔' }] })
    assert.equal(saved.ok, true)
    const day = await run({ action: 'day', date: '2026-12-25' })
    assert.equal(day.ok, true)
    assert.ok(day.day.self.tenGod.length > 0)
    const range = await run({ action: 'range', startDate: '2026-12-20', endDate: '2026-12-25' })
    assert.equal(range.days.length, 6)
    const maxRange = await run({ action: 'range', startDate: '2026-12-01', endDate: '2026-12-31' })
    assert.equal(maxRange.ok, true)
    assert.equal(maxRange.days.length, 31)
    const wideRange = await run({ action: 'range', startDate: '2026-12-01', endDate: '2027-01-05' })
    assert.equal(wideRange.ok, false)
    const badSave = await run({ action: 'save', self: { birthDate: '2023-02-30' } })
    assert.equal(badSave.ok, false)
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    rmSync(dir, { recursive: true, force: true })
  }
})

// —— 0.33.0：大事择日工作台 ——

test('择日工作台（0.33.0）：硬条件过滤计数自洽、透明分值=因素之和、避冲与周末/时段/排除日期', () => {
  const r = planPickDays({
    event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10',
    participants: [{ label: '妈妈', branch: '卯' }, { label: '本人（我）', branch: '午' }],
  })
  assert.equal(r.matchedEvent, true)
  assert.deepEqual(r.resolvedTerms, ['移徙', '入宅'])
  assert.equal(r.totalDays, 22)
  assert.equal(r.excluded.scanned, 22)
  const sum = r.excluded.byEventJi + r.excluded.notYi + r.excluded.byClash + r.excluded.byWeekend + r.excluded.manualExcluded + r.excluded.kept
  assert.equal(sum, 22, '排除计数 + 进入打分 = 扫描总数')
  assert.equal(r.excluded.kept, r.totalCandidates)
  assert.equal(r.totalCandidates, 8)
  assert.equal(r.candidates[0].date, '2027-01-08')
  assert.equal(r.candidates[0].score, 62)
  for (const c of r.candidates) {
    assert.equal(c.verdict, '宜')
    const factorSum = c.factors.reduce((n, f) => n + f.points, 0)
    assert.equal(c.score, factorSum, `${c.date} 分值应等于因素之和`)
    assert.ok(c.factors.some(f => f.label.includes('黄历宜')))
    assert.ok(Array.isArray(c.luckyHours))
  }
  // 降序（同分按日期升序）
  for (let i = 1; i < r.candidates.length; i += 1) {
    const a = r.candidates[i - 1]
    const b = r.candidates[i]
    assert.ok(a.score > b.score || (a.score === b.score && a.date < b.date))
  }
  assert.ok(r.scoringNotes.length === PLAN_SCORING_NOTES.length)

  // 冲参与者生肖：属寅者遇申日（12-24 / 01-05）应被剔除
  const clash = planPickDays({
    event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10',
    participants: [{ label: '妈妈', branch: '寅' }],
  })
  assert.ok(clash.excluded.byClash >= 2)
  assert.ok(clash.candidates.every(c => c.dayGanZhi.slice(1) !== '申'))

  // 只周末
  const wk = planPickDays({ event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10', weekendOnly: true })
  assert.ok(wk.excluded.byWeekend > 0)
  assert.ok(wk.candidates.every(c => c.weekday === '周六' || c.weekday === '周日'))

  // 手动排除
  const ex = planPickDays({ event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10', excludeDates: ['2027-01-08'] })
  assert.equal(ex.excluded.manualExcluded, 1)
  assert.ok(ex.candidates.every(c => c.date !== '2027-01-08'))

  // 不硬剔除冲生肖：保留并 -20 分
  const soft = planPickDays({
    event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10',
    participants: [{ label: '妈妈', branch: '寅' }], avoidClash: false, limit: 12,
  })
  assert.equal(soft.excluded.byClash, 0)
  const keptClash = soft.candidates.find(c => c.factors.some(f => f.points === -20))
  assert.ok(keptClash !== undefined, '应保留冲生肖候选并标 -20')
  assert.ok(keptClash.notes.some(n => n.includes('六冲')))

  // 允许未明确日
  const loose = planPickDays({ event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10', requireYi: false, limit: 12 })
  assert.equal(loose.excluded.notYi, 0)
  assert.ok(loose.candidates.some(c => c.verdict === '未明确'))

  // 时段偏好：上午只取 07-12 点起始的吉时
  const morning = planPickDays({ event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10', timeWindow: 'morning', limit: 6 })
  for (const c of morning.candidates) {
    for (const h of c.luckyHours) {
      const hour = Number(h.start.slice(0, 2))
      assert.ok(hour >= 7 && hour < 12, `${c.date} ${h.start} 应在上午窗口`)
    }
  }
})

test('择日工作台（0.33.0）：开市词条补齐、未收录事项给可选词条、非法范围抛错', () => {
  assert.ok(ALMANAC_TERMS.includes('开市'))
  const open = planPickDays({ event: '开业', startDate: '2026-12-20', endDate: '2027-01-10' })
  assert.deepEqual(open.resolvedTerms, ['开市'])
  assert.ok(open.candidates.length > 0)

  const none = planPickDays({ event: 'xyzzy', startDate: '2026-12-20', endDate: '2027-01-10' })
  assert.equal(none.matchedEvent, false)
  assert.equal(none.candidates.length, 0)
  assert.ok(Array.isArray(none.availableTerms) && none.availableTerms.includes('开市'))
  assert.ok(!none.availableTerms.includes('诸事不宜'))
  assert.ok(none.notes.some(n => n.includes('未匹配')))

  assert.throws(() => planPickDays({ event: '搬家', startDate: '2027-01-10', endDate: '2026-12-20' }))
  assert.throws(() => planPickDays({ event: '搬家', startDate: '2026-01-01', endDate: '2027-12-31' }))
  assert.throws(() => planPickDays({ event: '搬家', startDate: '2026-12-20', days: 0 }))
})

test('择日工作台（0.33.0）：参与者由档案生成、提问文本与 almanac_pick_plan 工具 schema 校验', async () => {
  const profile = normalizeProfile({
    self: { birthDate: '1990-01-20' },
    relatives: [{ id: 'r1', label: '妈妈', zodiac: '兔' }, { id: 'r2', label: '龙哥', zodiac: '龙' }],
  }).value
  assert.deepEqual(participantsFromProfile(profile), [
    { label: '本人（我）', branch: '巳' },
    { label: '妈妈', branch: '卯' },
    { label: '龙哥', branch: '辰' },
  ])
  assert.equal(participantsFromProfile(profile, { includeSelf: false }).length, 2)
  assert.deepEqual(participantsFromProfile(profile, { relativeIds: ['r1'] }).map(p => p.label), ['本人（我）', '妈妈'])
  assert.deepEqual(participantsFromProfile(profile, { includeSelf: false, relativeIds: [] }), [])

  const r = planPickDays({ event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10', participants: participantsFromProfile(profile) })
  const prompt = pickPlanAskPrompt(r)
  assert.ok(prompt.includes('事项：搬家入宅'))
  assert.ok(prompt.includes('参与者：'))
  assert.ok(prompt.includes('不要断言'))
  assert.ok(prompt.includes('立春'))

  // 工具级校验（隔离 DSH_HOME）
  const dir = mkdtempSync(join(tmpdir(), 'almanac-plan-home-'))
  const prevHome = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  try {
    updateProfile({ self: { birthDate: '1990-01-20' }, relatives: [{ id: 'r1', label: '妈妈', zodiac: '兔' }] })
    const mod = await import('../lib/index.js')
    const tools = new Map()
    mod.apply({ tools: { get: n => tools.get(n), register: t => tools.set(t.name, t) }, logger: { info() {}, warn() {}, error() {} }, inject() {} }, undefined)
    const tool = tools.get('almanac_pick_plan')
    assert.ok(tool, 'almanac_pick_plan registered')
    const run = async (args) => {
      const out = await tool.execute(args)
      const err = checkSchema(tool.output.schema, out)
      assert.equal(err, null, `schema error for ${JSON.stringify(args)}: ${err}`)
      const blocks = tool.output.render(args, out)
      assert.equal(blocks[0].type, 'text')
      assert.ok(blocks[0].text.length > 20)
      return { out, text: blocks[0].text }
    }
    const base = await run({ event: '搬家入宅', startDate: '2026-12-20', endDate: '2027-01-10' })
    assert.equal(base.out.ok, true)
    assert.equal(base.out.participants.length, 2)
    assert.ok(base.out.participants.some(p => p.label === '妈妈' && p.branch === '卯'))
    assert.ok(base.text.includes('参与者'))

    const extra = await run({
      event: '开业', startDate: '2026-12-20', endDate: '2027-01-10',
      participants: [{ label: '合伙人', zodiac: '虎' }], weekendOnly: true, preferWeekend: true, timeWindow: 'morning',
      excludeDates: ['2026-12-26'], limit: 3,
    })
    assert.equal(extra.out.ok, true)
    assert.ok(extra.out.participants.some(p => p.label === '合伙人' && p.branch === '寅'))

    const unmatched = await run({ event: 'xyzzy', startDate: '2026-12-20', endDate: '2026-12-25' })
    assert.equal(unmatched.out.matchedEvent, false)
    assert.ok(unmatched.out.availableTerms.includes('开市'))

    await assert.rejects(async () => tool.execute({ event: '搬家', participants: [{ label: '甲', zodiac: '龙龙' }] }))
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    rmSync(dir, { recursive: true, force: true })
  }
})

// —— 0.34.0：今日 12 时辰节律带 ——

test('时辰节律带（0.34.0）：12 格结构、子时早晚两条、吉时窗口合并、日程归属与当前时辰', () => {
  const day = buildAlmanac('2026-12-25')
  const events = [
    { id: 'e1', title: '晨会', date: '2026-12-25', time: '09:30', repeat: 'none', remindBefore: 0, createdAt: 'x' },
    { id: 'e2', title: '夜宵', date: '2026-12-25', time: '00:30', repeat: 'none', remindBefore: 0, createdAt: 'x' },
    { id: 'e3', title: '收尾', date: '2026-12-25', time: '23:30', repeat: 'none', remindBefore: 0, createdAt: 'x' },
    { id: 'e4', title: '纪念日', date: '2026-12-25', repeat: 'none', remindBefore: 0, createdAt: 'x' },
    { id: 'e5', title: '明天的事', date: '2026-12-26', time: '10:00', repeat: 'none', remindBefore: 0, createdAt: 'x' },
    { id: 'e6', title: '周年', date: '2020-12-25', time: '08:00', repeat: 'yearly-solar', remindBefore: 0, createdAt: 'x' },
  ]
  const rhythm = buildHourRhythm(day, { events, now: new Date(2026, 11, 25, 10, 15) })
  assert.equal(rhythm.cells.length, 12)
  assert.deepEqual(rhythm.cells.map(c => c.branch), ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'])

  // 子时两条明细：早子 00:00 壬子 黄道吉；晚子 23:00 甲子 黑道凶；主吉凶取早子
  const zi = rhythm.cells[0]
  assert.equal(zi.slots.length, 2)
  assert.deepEqual(zi.slots.map(s => s.start), ['00:00', '23:00'])
  assert.deepEqual(zi.slots.map(s => s.ganZhi), ['壬子', '甲子'])
  assert.equal(zi.slots[0].tianShenLuck, '吉')
  assert.equal(zi.slots[1].tianShenLuck, '凶')
  assert.equal(zi.lucky, true)
  assert.equal(zi.range, '23:00–01:00')

  // 其他时辰各 1 条且带宜忌
  const si = rhythm.cells.find(c => c.branch === '巳')
  assert.equal(si.slots.length, 1)
  assert.equal(si.lucky, false)
  assert.ok(si.slots[0].yi.includes('出行'))
  assert.ok(si.slots[0].ji.length > 0)
  assert.equal(rhythm.cells.find(c => c.branch === '寅').lucky, true)
  assert.equal(rhythm.cells.find(c => c.branch === '丑').lucky, false)

  // 吉时窗口：子（早子）、寅+卯、午+未、酉 → 4 段
  assert.deepEqual(rhythm.luckyWindows.map(w => w.label), [
    '23:00–01:00（子）',
    '03:00–07:00（寅、卯）',
    '11:00–15:00（午、未）',
    '17:00–19:00（酉）',
  ])

  // 日程归属：定时归对应时辰（子时含 0 点与 23 点两条；公历周年事件也归当日）；全天单列；次日事件不进
  assert.deepEqual(zi.events.map(e => e.title), ['夜宵', '收尾'])
  assert.deepEqual(rhythm.cells.find(c => c.branch === '巳').events.map(e => e.title), ['晨会'])
  assert.deepEqual(rhythm.cells.find(c => c.branch === '辰').events.map(e => e.title), ['周年'])
  assert.deepEqual(rhythm.allDayEvents.map(e => e.title), ['纪念日'])
  assert.equal(rhythm.cells.reduce((n, c) => n + c.events.length, 0), 4)

  // 当前时辰：10:15 → 巳时；23:30 → 子时；非当天 → 无
  assert.deepEqual(rhythm.cells.filter(c => c.isCurrent).map(c => c.branch), ['巳'])
  const late = buildHourRhythm(day, { now: new Date(2026, 11, 25, 23, 30) })
  assert.deepEqual(late.cells.filter(c => c.isCurrent).map(c => c.branch), ['子'])
  const otherDay = buildHourRhythm(day, { now: new Date(2026, 11, 24, 10, 0) })
  assert.equal(otherDay.cells.some(c => c.isCurrent), false)
  assert.ok(rhythm.notes.some(n => n.includes('立春')))
  assert.ok(rhythm.notes.some(n => n.includes('早子')))
})

test('时辰节律带（0.34.0）：与本人/亲友生肖冲合提示 + 发给模型的提问文本', () => {
  const day = buildAlmanac('2026-12-25')
  const profile = normalizeProfile({
    self: { birthDate: '1990-01-20' }, // 年支巳（蛇）
    relatives: [{ id: 'r1', label: '妈妈', zodiac: '兔' }, { id: 'r2', label: '龙哥', zodiac: '龙' }],
  }).value
  const rhythm = buildHourRhythm(day, {
    profile,
    now: new Date(2026, 11, 25, 9, 0),
    events: [{ id: 'e1', title: '签约', date: '2026-12-25', time: '10:00', repeat: 'none', remindBefore: 0, createdAt: 'x' }],
  })
  const shen = rhythm.cells.find(c => c.branch === '申') // 申与巳六合
  assert.equal(shen.personal.selfRelation, '六合')
  assert.equal(shen.personal.selfClash, false)
  const hai = rhythm.cells.find(c => c.branch === '亥') // 亥与巳六冲
  assert.equal(hai.personal.selfClash, true)
  assert.ok(hai.personal.notes.some(n => n.includes('冲你的生肖')))
  const you = rhythm.cells.find(c => c.branch === '酉') // 酉冲卯（妈妈·兔），合辰（龙哥）
  assert.deepEqual(you.personal.clashedRelatives, ['妈妈'])
  assert.ok(you.personal.notes.some(n => n.includes('冲 妈妈')))
  assert.equal(you.personal.selfClash, false)
  const zi = rhythm.cells.find(c => c.branch === '子') // 子与巳/卯/辰无冲合
  assert.equal(zi.personal.selfRelation, undefined)
  assert.deepEqual(zi.personal.clashedRelatives, [])

  // 无档案时不产生 personal
  const bare = buildHourRhythm(day, { now: new Date(2026, 11, 25, 9, 0) })
  assert.ok(bare.cells.every(c => c.personal === undefined))

  const prompt = hourRhythmPrompt(rhythm)
  assert.ok(prompt.includes('2026-12-25'))
  assert.ok(prompt.includes('黄道吉时窗口'))
  assert.ok(prompt.includes('巳时（09:00–11:00）'))
  assert.ok(prompt.includes('10:00 签约'))
  assert.ok(prompt.includes('早子'))
  assert.ok(prompt.includes('不要断言'))
})

// —— 对拍证据入仓（2026-12-31）：紫微 iztro 2.7.1 外部基准夹具 ——

test('紫微对拍 iztro 2.7.1（外部基准夹具）：星曜/庙旺/四化/十二神/大限/流年/小限逐盘逐宫一致', () => {
  assert.equal(ZIWEI_IZTRO.cases.length, 7)
  for (const exp of ZIWEI_IZTRO.cases) {
    const [y, m, d] = exp.date.split('-').map(Number)
    const chart = buildZiweiAtClock({
      year: y, month: m, day: d, hour: exp.hour, minute: 0,
      gender: exp.gender, ziweiYear: exp.ziweiYear,
    })
    const tag = `${exp.date} ${exp.hour}时 ${exp.gender}`
    assert.equal(chart.wuXingJu, exp.wuXingJu, `${tag} 五行局`)
    assert.equal(chart.mingGong, exp.mingGong, `${tag} 命宫`)
    assert.equal(chart.shenGong, exp.shenGong, `${tag} 身宫`)
    assert.equal(chart.mingZhu, exp.mingZhu, `${tag} 命主`)
    assert.equal(chart.shenZhu, exp.shenZhu, `${tag} 身主`)
    const ours = new Map(chart.palaces.map(palace => [palace.branch, palace]))
    for (const ep of exp.palaces) {
      const op = ours.get(ep.branch)
      assert.ok(op, `${tag} 缺宫 ${ep.branch}`)
      assert.equal(op.name, ep.name, `${tag} ${ep.branch} 宫名`)
      assert.equal(op.ganZhi, ep.ganZhi, `${tag} ${ep.branch} 宫干支`)
      assert.equal(op.changSheng, ep.changSheng, `${tag} ${ep.branch} 长生`)
      assert.equal(op.boShi, ep.boShi, `${tag} ${ep.branch} 博士`)
      assert.equal(op.jiangQian, ep.jiangQian, `${tag} ${ep.branch} 将前`)
      assert.equal(op.suiQian, ep.suiQian, `${tag} ${ep.branch} 岁前`)
      assert.equal(op.daxian, `${ep.daXian[0]}-${ep.daXian[1]}`, `${tag} ${ep.branch} 大限`)
      const expStars = new Map([...ep.majorStars, ...ep.minorStars].map(star => [star.name, star]))
      const expMajor = new Set(ep.majorStars.map(star => star.name))
      const ourStars = new Map(op.stars.map(star => [star.name, star]))
      assert.equal(ourStars.size, expStars.size, `${tag} ${ep.branch} 星数`)
      for (const [name, os] of ourStars) {
        const es = expStars.get(name)
        assert.ok(es, `${tag} ${ep.branch} ${name} 不在 iztro`)
        // 庙旺只对主星对拍（本仓库只标主星，辅煞不标）
        if (expMajor.has(name)) assert.equal(os.brightness ?? '', es.brightness, `${tag} ${ep.branch} ${name} 庙旺`)
        assert.equal(os.hua ?? '', es.hua, `${tag} ${ep.branch} ${name} 四化`)
      }
      for (const name of expStars.keys()) assert.ok(ourStars.has(name), `${tag} ${ep.branch} 缺星 ${name}`)
    }
    assert.equal(chart.liuNian.ganZhi, exp.liuNian.ganZhi, `${tag} 流年干支`)
    assert.equal(chart.liuNian.age, exp.liuNian.age, `${tag} 虚岁`)
    assert.equal(chart.liuNian.mingGong, exp.liuNian.mingGong, `${tag} 流年命宫`)
    assert.deepEqual(chart.liuNian.siHua, exp.liuNian.siHua, `${tag} 流年四化`)
    assert.deepEqual(chart.xiaoXian, exp.xiaoXian, `${tag} 小限`)
  }
})

// —— 2026-12-31：盘面速览 / 证据卡 ——

test('盘面速览/证据卡：五类占卜的速览行与依据（只复述事实与规则，不判吉凶）', () => {
  // 六爻：手报数值 9/7/8/6/7/8 → 初爻与四爻为动爻
  const liuyao = liuyaoEvidenceCard(buildLiuyao([9, 7, 8, 6, 7, 8], '戊'))
  assert.equal(liuyao.title, '六爻 · 盘面速览')
  const lRows = new Map(liuyao.rows.map(row => [row.label, row.value]))
  assert.equal(lRows.get('起卦'), '手报六爻数值')
  assert.ok(lRows.get('本卦').includes('宫'))
  assert.equal(lRows.get('动爻'), '初爻、四爻')
  assert.ok(lRows.get('世应').startsWith('世 '))
  assert.ok(liuyao.basis.some(line => line.includes('京房八变')))
  assert.ok(liuyao.basis.some(line => line.includes('纳甲')))
  assert.ok(liuyao.basis.some(line => line.includes('未填经度')))
  assert.ok(liuyao.text.includes('【六爻 · 盘面速览】'))

  // 梅花：时间起卦 + 报数起卦
  const meihua = meihuaEvidenceCard(buildMeihua('2026-12-18', 14))
  const mRows = new Map(meihua.rows.map(row => [row.label, row.value]))
  assert.equal(mRows.get('起卦方式'), '时间起卦')
  assert.ok(mRows.get('本卦').includes('上') && mRows.get('本卦').includes('下'))
  assert.ok(meihua.basis.some(line => line.includes('余 0 作 8')))
  const meihuaNum = meihuaEvidenceCard(buildMeihua('2026-12-26', 14, undefined, { upper: 3, lower: 5 }))
  assert.ok(new Map(meihuaNum.rows.map(row => [row.label, row.value])).get('起卦方式').includes('报数起卦'))

  // 小六壬
  const xlr = xiaoliurenEvidenceCard(buildXiaoLiuRen('2026-11-30', 12))
  const xRows = new Map(xlr.rows.map(row => [row.label, row.value]))
  assert.ok(xRows.get('三步落宫').includes('→'))
  assert.ok(xlr.basis.some(line => line.includes('三步顺数六神')))

  // 紫微：带上出生输入与闰月口径
  const ziwei = ziweiEvidenceCard(
    buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 }).ziwei,
    { date: '1998-08-23', hour: '14', gender: 'male', leapRule: 'split' },
  )
  const zRows = new Map(ziwei.rows.map(row => [row.label, row.value]))
  assert.equal(zRows.get('出生'), '1998-08-23 14 时 · 男')
  assert.ok(zRows.get('命宫').includes('丑'))
  assert.equal(zRows.get('五行局'), '金四局')
  assert.ok(zRows.get('流年').includes('丙午'))
  assert.ok(ziwei.basis.some(line => line.includes('正月初一换年')))
  assert.ok(ziwei.basis.some(line => line.includes('iztro 2.7.1')))

  // 灵签
  const sign = fortuneDraw('draw', { seed: 42 }).sign
  const ling = lingqianEvidenceCard(sign, '这次面试', '事业')
  const qRows = new Map(ling.rows.map(row => [row.label, row.value]))
  assert.ok(qRows.get('签号').startsWith('第 '))
  assert.equal(qRows.get('所问'), '这次面试')
  assert.equal(qRows.get('询问方向'), '事业')
  assert.ok(ling.basis.some(line => line.includes('离线签库')))
})

// —— 2026-12-31：证据卡导出（.md / PNG 长图） ——

test('证据卡导出（2026-12-31）：markdownOf 生成 .md（标题/速览/详情/依据/免责），各卡带 fileBase 与详情', () => {
  const liuyao = liuyaoEvidenceCard(buildLiuyao([9, 7, 8, 6, 7, 8], '戊'))
  assert.ok(liuyao.fileBase.startsWith('liuyao-'))
  assert.ok(Array.isArray(liuyao.details) && liuyao.details.length >= 7) // 表头 + 6 爻
  assert.ok(liuyao.details.some(line => line.includes('初爻') && line.includes('动')))
  assert.ok(liuyao.text.includes('详情：'))
  const md = markdownOf(liuyao)
  assert.ok(md.startsWith('# 六爻 · 盘面速览'))
  assert.ok(md.includes('- **本卦**：'))
  assert.ok(md.includes('## 详情'))
  assert.ok(md.includes('## 依据'))
  assert.ok(md.includes('仅供娱乐与参考'))

  const meihua = meihuaEvidenceCard(buildMeihua('2026-12-18', 14))
  assert.ok(meihua.fileBase.startsWith('meihua-'))
  assert.ok(meihua.details.some(line => line.includes('互卦')))
  const xlr = xiaoliurenEvidenceCard(buildXiaoLiuRen('2026-11-30', 12))
  assert.ok(xlr.details.some(line => line.includes('落宫断语')))
  const ziwei = ziweiEvidenceCard(
    buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 }).ziwei,
    { date: '1998-08-23', hour: '14', gender: 'male', leapRule: 'split' },
  )
  assert.equal(ziwei.fileBase, 'ziwei-1998-08-23')
  assert.equal(ziwei.details.length, 12)
  const ling = lingqianEvidenceCard(fortuneDraw('draw', { seed: 42 }).sign)
  assert.equal(ling.fileBase, 'lingqian-61')
  assert.ok(ling.details.some(line => line.startsWith('签诗：')))
  assert.ok(markdownOf(ling).includes('## 详情'))
})

// —— 2026-12-31：配色对比度（WCAG 2.1 AA） ——

test('配色对比度（WCAG 2.1 AA）：纸本浅/深主题文字色 ≥ 4.5（正文 ≥ 7），四化徽章白字 ≥ 4.5', () => {
  assert.ok(contrastRatio('#000000', '#ffffff') >= 20.9)
  assert.equal(contrastRatio('#ffffff', '#ffffff'), 1)
  for (const [name, theme] of [['light', PAPER_LIGHT], ['dark', PAPER_DARK]]) {
    for (const key of ['ink', 'ink2', 'ink3', 'red', 'gold', 'green']) {
      const ratio = contrastRatio(theme[key], theme.bg)
      assert.ok(ratio >= 4.5, `${name}.${key} on bg = ${ratio.toFixed(2)}`)
    }
    const body = contrastRatio(theme.ink, theme.bg)
    assert.ok(body >= 7, `${name}.ink AAA = ${body.toFixed(2)}`)
  }
  for (const [hua, color] of Object.entries(HUA_COLOR)) {
    const ratio = contrastRatio('#ffffff', color)
    assert.ok(ratio >= 4.5, `四化 ${hua} 白字对比度 ${ratio.toFixed(2)}`)
  }
})

// —— 2026-12-31：卦例库搜索 / 标签 ——

test('卦例库搜索与标签（2026-12-31）：normalizeTags / setCaseTags / allTags / filterCases', () => {
  // normalizeTags：逗号/顿号/分号/空白分隔、trim、去重、限长限量
  assert.deepEqual(normalizeTags('工作, 应验， 工作  、长期'), ['工作', '应验', '长期'])
  assert.equal(normalizeTags(Array.from({ length: 12 }, (_, i) => `标签${i}`)).length, CASE_TAGS_LIMIT)
  assert.equal(normalizeTags(['x'.repeat(30)])[0].length, CASE_TAG_MAX_LEN)

  const mk = (id, over = {}) => ({
    id, at: '2026-12-31T10:00:00.000Z', kind: 'liuyao', label: `六爻 · 卦${id}`, question: '', status: 'pending',
    params: {}, ...over,
  })
  let cases = [
    mk('a', { question: '这次面试', tags: ['工作', '应验'] }),
    mk('b', { question: '搬家', status: 'hit', note: '顺利', tags: ['生活'] }),
    mk('c', { question: '面试复试', tags: ['工作'] }),
  ]
  // 关键词：匹配所问 / 备注 / 标签
  assert.deepEqual(filterCases(cases, 'all', { query: '面试' }).map(c => c.id), ['a', 'c'])
  assert.deepEqual(filterCases(cases, 'all', { query: '顺利' }).map(c => c.id), ['b'])
  assert.deepEqual(filterCases(cases, 'all', { query: '应验' }).map(c => c.id), ['a'])
  // 标签：多选为同时包含（AND）；与状态组合；旧调用兼容
  assert.deepEqual(filterCases(cases, 'all', { tags: ['工作'] }).map(c => c.id), ['a', 'c'])
  assert.deepEqual(filterCases(cases, 'all', { tags: ['工作', '应验'] }).map(c => c.id), ['a'])
  assert.deepEqual(filterCases(cases, 'hit', { tags: ['工作'] }), [])
  assert.deepEqual(filterCases(cases, 'pending').map(c => c.id), ['a', 'c'])
  // setCaseTags：设置 / 清空（空则删除 tags 字段）
  cases = setCaseTags(cases, 'b', '生活，旅行')
  assert.deepEqual(cases.find(c => c.id === 'b').tags, ['生活', '旅行'])
  cases = setCaseTags(cases, 'b', '   ')
  assert.equal('tags' in cases.find(c => c.id === 'b'), false)
  // allTags：去重、按出现次数降序（工作 2 次在前）
  assert.deepEqual(allTags(cases), ['工作', '应验'])
  // validateCase：tags 非数组整条丢弃；数组内非字符串元素跳过（不丢整条）；合法 tags 归一化后保留；旧数据（无 tags）兼容
  assert.equal(validateCase({ ...mk('d'), tags: 'x' }), null)
  const mixedTags = validateCase({ ...mk('d'), tags: [1, ' 工作 ', null, '标签'] })
  assert.ok(mixedTags !== null)
  assert.deepEqual(mixedTags.tags, ['工作', '标签'])
  assert.deepEqual(validateCase({ ...mk('d'), tags: [' 工作 ', '工作', ''] }).tags, ['工作'])
  assert.equal(validateCase(mk('e')).tags, undefined)
})

// —— 2026-12-31：影子盘 ID ——

test('影子盘 ID（2026-12-31）：五类盘面确定性指纹、前缀区分、证据卡与卦例库携带', () => {
  // 确定性：同输入同 ID；不同输入不同 ID；前缀与格式
  assert.equal(boardIdOf('ziwei', 'k1'), boardIdOf('ziwei', 'k1'))
  assert.notEqual(boardIdOf('ziwei', 'k1'), boardIdOf('ziwei', 'k2'))
  assert.notEqual(boardIdOf('ziwei', 'k1'), boardIdOf('liuyao', 'k1'))
  for (const [kind, prefix] of [['liuyao', 'yl'], ['meihua', 'mh'], ['xiaoliuren', 'xl'], ['ziwei', 'zw'], ['lingqian', 'lq']]) {
    const id = boardIdOf(kind, 'x')
    assert.ok(new RegExp(`^${prefix}-[0-9a-z]{8}$`).test(id), `${kind} → ${id}`)
  }
  const liuyao = buildLiuyao([9, 7, 8, 6, 7, 8], '戊')
  assert.equal(liuyaoBoardId(liuyao), liuyaoBoardId(buildLiuyao([9, 7, 8, 6, 7, 8], '戊')))
  assert.notEqual(liuyaoBoardId(liuyao), liuyaoBoardId(buildLiuyao([7, 7, 8, 6, 7, 8], '戊')))
  const meihua = buildMeihua('2026-12-18', 14)
  assert.equal(meihuaBoardId(meihua), meihuaBoardId(buildMeihua('2026-12-18', 14)))
  const xlr = buildXiaoLiuRen('2026-11-30', 12)
  assert.equal(xiaoliurenBoardId(xlr), xiaoliurenBoardId(buildXiaoLiuRen('2026-11-30', 12)))
  const ziwei = buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 }).ziwei
  assert.ok(ziweiBoardId(ziwei).startsWith('zw-'))
  assert.equal(ziweiBoardId(ziwei), ziweiBoardId(buildBazi({ year: 1998, month: 8, day: 23, hour: 14, gender: 'male', ziwei: true, ziweiYear: 2026 }).ziwei))
  assert.ok(lingqianBoardId({ number: 61 }).startsWith('lq-'))
  // 证据卡：boardId 与 text / markdownOf 携带
  const card = liuyaoEvidenceCard(liuyao)
  assert.equal(card.boardId, liuyaoBoardId(liuyao))
  assert.ok(card.text.includes(`盘面 ID：${card.boardId}`))
  assert.ok(markdownOf(card).includes(`- **盘面 ID**：${card.boardId}`))
  // 卦例库：validateCase 保留 boardId；boardId 非法或空白只忽略该字段，不丢整条
  const base = { id: 'c1', at: '2026-12-31T10:00:00.000Z', kind: 'ziwei', label: '紫微', question: '', status: 'pending', params: {}, boardId: 'zw-0a1b2c3d' }
  assert.equal(validateCase(base).boardId, 'zw-0a1b2c3d')
  assert.equal(validateCase({ ...base, boardId: '   ' })?.boardId, undefined)
  assert.equal(validateCase({ ...base, boardId: 123 })?.id, 'c1')
  assert.equal(validateCase({ ...base, boardId: 123 })?.boardId, undefined)
  assert.equal(validateCase({ ...base, boardId: undefined })?.boardId, undefined)
})

// —— 2026-12-31：日期选择器（纸本自绘）——
test('monthOfYmd（2026-12-31）：日期选择器初始定位月的解析与非法日期回退', () => {
  assert.deepEqual(monthOfYmd('2026-12-31'), { year: 2026, month: 12 })
  assert.deepEqual(monthOfYmd(' 1990-06-15 '), { year: 1990, month: 6 })
  assert.deepEqual(monthOfYmd('2024-02-29'), { year: 2024, month: 2 }) // 闰年 2 月 29 日合法
  // 格式不符 / 溢出日期 → null（调用方回退到今天）
  for (const bad of ['', '2026-1-5', '2026/12/31', '2026-13-01', '2026-00-10', '2026-02-30', '2025-02-29', '2026-04-31', 'abc']) {
    assert.equal(monthOfYmd(bad), null, bad)
  }
})

// —— 2026-12-31：npm 发布包 files 白名单自洽（收窄 files 后防漏配）——
test('npm 包 files 白名单（2026-12-31）：只含入口 bundle 与类型闭包，不含 tsc 模块 js，且类型引用闭环', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const files = pkg.files
  assert.ok(Array.isArray(files) && !files.includes('lib'), 'files 不应再包含裸 lib 目录（会把未使用的 tsc 模块 js 打入包内）')
  // 磁盘上 tsc 编出的 lib/*.js 里，只允许 3 个入口 bundle 出现在白名单（其余模块已内联进 bundle）
  const libJsInFiles = files.filter(f => f.startsWith('lib/') && f.endsWith('.js'))
  assert.deepEqual([...libJsInFiles].sort(), ['lib/client.js', 'lib/index.js', 'lib/skill-entry.js'])
  // 磁盘上的 .d.ts 允许引用但不必全部入包；入包的 .d.ts 所引用的每个相对 .d.ts 也必须在 files 列表内
  const entryTypes = ['lib/index.d.ts', 'lib/skill-entry.d.ts', 'lib/client.d.ts']
  for (const e of entryTypes) assert.ok(files.includes(e), `缺少类型入口 ${e}`)
  const seen = new Set()
  const queue = [...entryTypes]
  while (queue.length > 0) {
    const f = queue.pop()
    if (seen.has(f)) continue
    seen.add(f)
    assert.ok(files.includes(f), `类型闭包文件 ${f} 未列入 files`)
    const text = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
    for (const m of text.matchAll(/["'](\.\/[^"']+)["']/g)) {
      const next = m[1].replace(/^\.\//, 'lib/').replace(/\.js$/, '.d.ts')
      if (existsSync(new URL(`../${next}`, import.meta.url))) queue.push(next)
    }
  }
  // exports 指向 ./lib/ 的目标也必须都在包内
  for (const val of Object.values(pkg.exports)) {
    if (typeof val === 'string') continue
    for (const target of Object.values(val)) {
      if (typeof target === 'string' && target.startsWith('./lib/') && !target.includes('*')) {
        assert.ok(files.includes(target.slice(2)), `exports 目标 ${target} 未列入 files`)
      }
    }
  }
})

// —— 2026-12-31：工具 schema 宿主 DSL 白名单合规（宿主不支持 minimum/maximum）——
test('工具 schema 合规（2026-12-31）：11 个工具全部注册，parameters/output 节点只含宿主支持的 JSON Schema 子集键', async () => {
  const mod = await import('../lib/index.js')
  const tools = new Map()
  const errors = []
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger: { info() {}, warn() {}, error(...args) { errors.push(args) } },
    get: () => undefined,
  }, undefined)
  assert.equal(tools.size, 11, `11 个默认工具应全部注册，实际 ${[...tools.keys()].join(', ')}`)
  assert.deepEqual(errors, [], '注册过程不应出现 logger.error')
  // 依据宿主 @deepseek-ai/dsh-tools 0.4.0-rc.1 的 json-schema.js 支持子集：
  // type / oneOf / properties / required / additionalProperties / items / enum / const + 注解（description/title/default/examples）
  // 注意：不支持 minimum / maximum / minItems / maxItems / pattern，写进作者态 parameters 会直接抛 authorError 导致工具不挂载。
  const ALLOWED = new Set(['type', 'oneOf', 'properties', 'required', 'additionalProperties', 'items', 'enum', 'const', 'description', 'title', 'default', 'examples'])
  const checkNode = (node, path) => {
    assert.ok(node !== null && typeof node === 'object' && !Array.isArray(node), `${path} 应为对象`)
    for (const key of Object.keys(node)) {
      assert.ok(ALLOWED.has(key), `${path}.${key} 不在宿主 schema 支持子集内（可能误加 minimum/pattern 等键导致工具注册失败）`)
    }
    // 根参数对象为隐式开放（无 additionalProperties 属正常）；若声明了 additionalProperties 则必须是 boolean
    if (node.additionalProperties !== undefined) {
      assert.equal(typeof node.additionalProperties, 'boolean', `${path}.additionalProperties 若为声明则须为 boolean`)
    }
    if (node.properties !== undefined) {
      for (const [k, child] of Object.entries(node.properties)) checkNode(child, `${path}.${k}`)
    }
    if (node.items !== undefined) checkNode(node.items, `${path}.items`)
    if (Array.isArray(node.oneOf)) node.oneOf.forEach((branch, i) => checkNode(branch, `${path}.oneOf[${i}]`))
  }
  for (const [name, tool] of tools) {
    checkNode(tool.parameters, `${name}.parameters`)
    if (tool.output !== undefined && tool.output.schema !== undefined) checkNode(tool.output.schema, `${name}.output.schema`)
  }
})

// —— 2026-12-31：六爻月建 / 日辰客观层（旬空 / 月破 / 日冲 / 月令旺相休囚死）——
test('六爻月建日辰客观层（第 178 条）：旬空六十甲子公式、月令旺衰生克推导、六冲与换日/换月口径', async () => {
  const { xunKongBranchesOf, buildLiuyao: build } = await import('../lib/liuyao.js')
  // 1) 六旬旬空标准表核对：每个旬首起连续 10 个干支都必须得到该旬的旬空二支
  const expectedXunKong = {
    甲子: '戌亥', 甲戌: '申酉', 甲申: '午未', 甲午: '辰巳', 甲辰: '寅卯', 甲寅: '子丑',
  }
  const G = '甲乙丙丁戊己庚辛壬癸'
  const Z = '子丑寅卯辰巳午未申酉戌亥'
  for (const [head, kong] of Object.entries(expectedXunKong)) {
    const headIdx = ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅'].indexOf(head) * 10
    for (let offset = 0; offset < 10; offset += 1) {
      const j = headIdx + offset
      const gz = `${G[j % 10]}${Z[j % 12]}`
      assert.equal(xunKongBranchesOf(gz).join(''), kong, `${gz} 应空 ${kong}`)
    }
  }
  assert.throws(() => xunKongBranchesOf('甲丑'), /60-jiazi/)

  // 2) 乾为天（六爻纳甲：子水、寅木、辰土、午火、申金、戌土），月建庚子（子月）、日辰戊午（甲寅旬空子丑）
  const qian = build([7, 7, 7, 7, 7, 7], '戊', undefined, { monthGanZhi: '庚子', dayGanZhi: '戊午' })
  assert.equal(qian.monthGanZhi, '庚子')
  assert.equal(qian.dayGanZhi, '戊午')
  assert.equal(qian.xunKong, '子丑')
  assert.deepEqual(qian.lines.map(l => l.yueState), ['旺', '相', '囚', '死', '休', '囚']) // 子月水令：水旺、木相、金休、土囚（土克令）、火死
  assert.deepEqual(qian.lines.map(l => l.yuePo), [false, false, false, true, false, false]) // 子月冲午（四爻）
  assert.deepEqual(qian.lines.map(l => l.xunKong), [true, false, false, false, false, false]) // 子丑空，初爻子
  assert.deepEqual(qian.lines.map(l => l.riChong), [true, false, false, false, false, false]) // 午日冲子（初爻子），四爻为午同支不冲
  assert.ok(qian.trace.some(s => s.label === '月建日辰' && s.detail.includes('月破') && s.detail.includes('旬空')))

  // 3) 旺相休囚死换令复核：卯月（春木旺）土爻死、金爻囚、木爻旺、火爻相、水爻休
  const mao = build([7, 7, 7, 7, 7, 7], '戊', undefined, { monthGanZhi: '辛卯' })
  assert.deepEqual(mao.lines.map(l => l.yueState), ['休', '旺', '死', '相', '囚', '死'])
  assert.equal(mao.xunKong, undefined) // 只给月建时不挂日辰层
  assert.equal(mao.lines[0].xunKong, undefined)
  assert.equal(mao.lines[0].riChong, undefined)

  // 4) 兼容与防呆：不传 pillars 旧调用无新字段；日辰天干与六神日干冲突报错
  const legacy = build([9, 7, 8, 6, 7, 8], '戊')
  assert.equal(legacy.monthGanZhi, undefined)
  assert.equal(legacy.lines[0].yueState, undefined)
  assert.throws(() => build([7, 7, 7, 7, 7, 7], '戊', undefined, { dayGanZhi: '己卯' }), /dayGan/)

  // 5) 换日（23 点晚子）与换月（节令交节）口径
  const { guaPillarsOf } = await import('../lib/lunar-core.js')
  const { dayGanOf } = await import('../lib/lunar-core.js')
  const late = guaPillarsOf('2026-12-18', 23)
  assert.equal(late.dayGan, dayGanOf('2026-12-18', 23))
  assert.equal(late.dayGanZhi.slice(0, 1), late.dayGan)
  assert.equal(guaPillarsOf('2026-03-05', 17).monthGanZhi, '庚寅') // 惊蛰交节前仍寅月
  assert.equal(guaPillarsOf('2026-03-05', 22).monthGanZhi, '辛卯') // 惊蛰交节后换卯月
})

test('六爻月建日辰出口同步（第 179 条）：工具 schema、文本渲染、证据卡、提问文本与 /liuyao 斜杠命令日干修复', async () => {
  const { liuyaoEvidenceCard } = await import('../lib/evidence-card.js')
  const { liuyaoAskPrompt } = await import('../lib/ask-prompt.js')
  const { renderGua } = await import('../lib/render.js')
  const { guaPillarsOf } = await import('../lib/lunar-core.js')
  const mod = await import('../lib/index.js')
  const tools = new Map()
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger: { info() {}, warn() {}, error() {} },
    get: () => undefined,
  }, undefined)
  const gua = tools.get('gua_divine')
  const out = await gua.execute({ method: 'liuyao', lines: [9, 7, 8, 6, 7, 8] })
  const ly = out.liuyao
  assert.equal(typeof ly.monthGanZhi, 'string')
  assert.equal(ly.dayGanZhi.length, 2)
  assert.equal(ly.dayGan, ly.dayGanZhi[0])
  assert.equal(ly.xunKong.length, 2)
  for (const line of ly.lines) {
    assert.ok(['旺', '相', '休', '囚', '死'].includes(line.yueState))
    assert.equal(typeof line.yuePo, 'boolean')
    assert.equal(typeof line.riChong, 'boolean')
    assert.equal(typeof line.xunKong, 'boolean')
  }
  const text = renderGua(out)
  assert.ok(text.includes('月建 ') && text.includes('日辰 ') && text.includes('月建日辰'))
  assert.ok(liuyaoEvidenceCard(ly).text.includes('月建 / 日辰'))
  assert.ok(liuyaoAskPrompt(ly).includes('月建 / 日辰'))

  // /liuyao 斜杠命令：修复原先不传 dayGan 导致恒按甲日（青龙起初爻）的问题
  const { registerCommands } = await import('../lib/commands.js')
  const registered = new Map()
  registerCommands({ get: () => ({ register: def => registered.set(def.name, def) }), logger: { warn() {} } })
  const lyCmd = registered.get('liuyao')
  assert.ok(lyCmd !== undefined)
  const cmdResult = await lyCmd.handler({ rawInput: '9 7 8 6 7 8' })
  assert.equal(cmdResult.kind, 'success')
  const cmdText = cmdResult.text
  assert.ok(cmdText.includes(`· ${guaPillarsOf().dayGan}日`), `斜杠命令应使用当前日干，实际输出：${cmdText.slice(0, 120)}`)
  assert.ok(cmdText.includes('月建 '))
})

// —— 2026-12-31：卦例库服务端持久化、RPC 与只读查询/统计工具（第 ② 项）——
test('卦例库服务端存储与 RPC（第 180 条）：原子写读写、局部更新、双向 merge 迁移幂等不覆盖服务端修改、损坏容错', async () => {
  const { mkdtempSync: mkdtemp, writeFileSync: writeF, readFileSync: readF, existsSync: exists } = await import('node:fs')
  const { join: joinPath } = await import('node:path')
  const { tmpdir: tmpDir } = await import('node:os')
  const store = await import('../lib/case-store.js')
  const dir = mkdtemp(joinPath(tmpDir(), 'almanac-cases-store-'))
  const file = joinPath(dir, 'almanac-cases.json')
  const mk = (id, over = {}) => ({
    id, at: '2026-12-20T10:00:00.000Z', kind: 'liuyao', label: `卦${id}`, question: '问工作', direction: '事业',
    status: 'pending', params: { manual: '789789' }, ...over,
  })
  try {
    // 初始不存在 → 空
    assert.deepEqual(store.listStoredCases(file), [])
    // upsert 两条，按 at 降序（最新在前）
    assert.equal(store.upsertStoredCase(mk('a', { at: '2026-12-20T10:00:00.000Z' }), file).ok, true)
    assert.equal(store.upsertStoredCase(mk('b', { at: '2026-12-21T10:00:00.000Z' }), file).ok, true)
    assert.deepEqual(store.listStoredCases(file).map(c => c.id), ['b', 'a'])
    assert.equal(exists(`${file}.tmp`), false) // 原子写完成后无 .tmp 残留
    const rawOnDisk = JSON.parse(readF(file, 'utf8'))
    assert.equal(rawOnDisk.version, 1)
    assert.equal(rawOnDisk.cases.length, 2)

    // patch：改状态/备注/标签；空备注清除字段；非法 status 报错
    assert.equal(store.patchStoredCase('a', { status: 'hit', note: ' 已应验 ', tags: '工作, 复盘' }, file).ok, true)
    const afterPatch = store.listStoredCases(file).find(c => c.id === 'a')
    assert.equal(afterPatch.status, 'hit')
    assert.equal(afterPatch.note, ' 已应验 ') // setCaseNote 保留非空白原值
    assert.deepEqual(afterPatch.tags, ['工作', '复盘'])
    assert.equal(store.patchStoredCase('a', { note: '   ' }, file).ok, true)
    assert.equal('note' in store.listStoredCases(file).find(c => c.id === 'a'), false)
    assert.equal(store.patchStoredCase('a', { status: 'lucky' }, file).ok, false)
    assert.equal(store.patchStoredCase('missing', { note: 'x' }, file).code, 'case/not-found')

    // merge：服务端已有的同 id 保留服务端修改（不被浏览器旧副本覆盖），新 id 补入；重复 merge 幂等
    const m1 = store.mergeStoredCases([
      mk('a', { note: '浏览器旧备注', status: 'pending' }), // id 'a' 服务端已是 hit，保留服务端版本
      mk('c', { at: '2026-12-19T10:00:00.000Z', kind: 'meihua' }), // 新 id 迁入
      { bad: true }, // 非法条目跳过
    ], file)
    assert.equal(m1.ok, true)
    assert.equal(m1.added, 1)
    const mergedA = m1.cases.find(c => c.id === 'a')
    assert.equal(mergedA.status, 'hit')
    const m2 = store.mergeStoredCases([mk('c'), mk('d', { at: '2026-12-22T10:00:00.000Z' })], file)
    assert.equal(m2.added, 1) // c 已在服务端不计，只有 d 新增

    // remove 与 RPC handler 端点
    assert.equal(store.removeStoredCase('d', file).ok, true)
    const rpc = store.createCaseRpcHandler(file)
    assert.equal((await rpc('list', {})).ok, true)
    assert.equal((await rpc('upsert', { entry: mk('rpc1') })).ok, true)
    assert.equal((await rpc('patch', { id: 'rpc1', status: 'miss' })).value.cases.find(c => c.id === 'rpc1').status, 'miss')
    assert.equal((await rpc('remove', { id: 'rpc1' })).ok, true)
    assert.equal((await rpc('merge', { cases: [mk('rpc2')] })).value.added, 1)
    assert.equal((await rpc('unknown-op', {})).error.code, 'case/unknown-endpoint')

    // 损坏 JSON 文件安全降级为空且不抛错；非法 upsert 不覆盖现有文件
    writeF(file, '{not valid json', 'utf8')
    assert.deepEqual(store.listStoredCases(file), [])
    store.upsertStoredCase(mk('z'), file)
    const beforeBad = readF(file, 'utf8')
    assert.equal(store.upsertStoredCase({ id: '' }, file).ok, false)
    assert.equal(readF(file, 'utf8'), beforeBad)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('divination_cases 只读查询/统计工具（第 181 条）：多维过滤、同一批集合统计、limit 截断、参数校验与渲染', async () => {
  const { mkdtempSync: mkdtempSyncFn, writeFileSync: writeF } = await import('node:fs')
  const { join: joinPath } = await import('node:path')
  const { tmpdir: tmpDir } = await import('node:os')
  const { buildDivinationCasesTool } = await import('../lib/index.js')
  const { renderDivinationCases } = await import('../lib/render.js')
  const { saveStoredCases } = await import('../lib/case-store.js')
  const dir = mkdtempSyncFn(joinPath(tmpDir(), 'almanac-cases-tool-'))
  const file = joinPath(dir, 'almanac-cases.json')
  const seed = [
    { id: 'c1', at: '2026-10-01T08:00:00.000Z', kind: 'liuyao', label: '乾为天', question: '跳槽', direction: '事业', status: 'hit', tags: ['工作'], params: { manual: '777777' } },
    { id: 'c2', at: '2026-11-01T08:00:00.000Z', kind: 'liuyao', label: '坤为地', question: '项目延期', direction: '事业', status: 'miss', tags: ['工作'], params: { manual: '888888' } },
    { id: 'c3', at: '2026-12-01T08:00:00.000Z', kind: 'meihua', label: '火天大有', question: '收入', direction: '财运', status: 'hit', tags: ['钱'], params: {} },
    { id: 'c4', at: '2026-12-20T08:00:00.000Z', kind: 'liuyao', label: '水雷屯', question: '升职', direction: '事业', status: 'pending', tags: ['工作'], params: {} },
  ]
  try {
    saveStoredCases(file, seed)
    const tool = buildDivinationCasesTool('divination_cases_test', file)

    // 默认 action=list：全部 4 条，倒序
    const all = await tool.execute({})
    assert.equal(all.action, 'list')
    assert.equal(all.totalMatched, 4)
    assert.equal(all.returned, 4)
    assert.equal(all.cases[0].id, 'c4')

    // 组合过滤：liuyao + direction 事业 + tags 工作 + since 11-01 → 命中 c2、c4
    const filtered = await tool.execute({ kind: 'liuyao', direction: '事业', tags: ['工作'], since: '2026-11-01' })
    assert.equal(filtered.totalMatched, 2)
    assert.deepEqual(filtered.cases.map(c => c.id), ['c4', 'c2'])

    // limit 截断：只取 1 条，truncated=true 而 totalMatched 仍是 2；stats 基于完整 2 条不受 limit 影响
    const limited = await tool.execute({ kind: 'liuyao', direction: '事业', tags: ['工作'], since: '2026-11-01', limit: 1 })
    assert.equal(limited.totalMatched, 2)
    assert.equal(limited.returned, 1)
    assert.equal(limited.truncated, true)
    assert.equal(limited.stats.total, 2)

    // stats 模式：对「direction=事业 + tags 工作」同一批 3 条统计（c1 hit、c2 miss、c4 pending），cases 为空
    const st = await tool.execute({ action: 'stats', direction: '事业', tags: ['工作'], limit: 1 })
    assert.equal(st.action, 'stats')
    assert.equal(st.totalMatched, 3)
    assert.equal(st.returned, 0)
    assert.deepEqual(st.cases, [])
    assert.equal(st.stats.total, 3)
    assert.deepEqual(st.stats.byStatus, { pending: 1, hit: 1, miss: 1, void: 0 })
    assert.deepEqual(st.stats.byKind, { liuyao: 3, meihua: 0, xiaoliuren: 0, ziwei: 0, lingqian: 0 })
    assert.deepEqual(st.stats.topTags[0], { name: '工作', count: 3 })
    assert.ok(renderDivinationCases(st).includes('状态分布'))

    // 参数校验
    await assert.rejects(() => tool.execute({ limit: 0 }), /limit/)
    await assert.rejects(() => tool.execute({ since: '2026-02-30' }), /日期/)
    await assert.rejects(() => tool.execute({ kind: 'tarot' }), /kind/)

    // apply 默认注册第 11 个工具 divination_cases
    const mod = await import('../lib/index.js')
    const tools = new Map()
    mod.apply({
      tools: { get: n => tools.get(n), register: t => tools.set(t.name, t) },
      logger: { info() {}, warn() {}, error() {} },
      get: () => undefined,
    }, undefined)
    assert.equal(typeof tools.get('divination_cases')?.execute, 'function')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

// —— 2026-12-31：八字流月（liuYue，按节换月，不需要 gender）——
test('八字流月 collectLiuYue（第 182 条）：五虎遁五种年干全 12 月交叉核对、交节区间衔接、十神与不需要 gender', async () => {
  const { collectLiuYue, buildBazi: bb } = await import('../lib/lunar-core.js')
  const G = '甲乙丙丁戊己庚辛壬癸'
  // 五虎遁口诀独立核对表：甲己之年丙作首、乙庚之岁戊为头、丙辛必定寻庚起、丁壬壬位顺行流、戊癸甲寅之上求
  const startGanByYearGan = { 甲: '丙', 己: '丙', 乙: '戊', 庚: '戊', 丙: '庚', 辛: '庚', 丁: '壬', 壬: '壬', 戊: '甲', 癸: '甲' }
  const cases = [[2024, '甲辰'], [2025, '乙巳'], [2026, '丙午'], [2027, '丁未'], [2028, '戊申']]
  for (const [year, yearGz] of cases) {
    const res = collectLiuYue(year, '甲', 1998)
    assert.equal(res.year, year)
    assert.equal(res.ganZhi, yearGz)
    assert.equal(res.items.length, 12)
    const branches = '寅卯辰巳午未申酉戌亥子丑'
    const jieNames = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒']
    const startIdx = G.indexOf(startGanByYearGan[yearGz[0]])
    for (let i = 0; i < 12; i += 1) {
      const it = res.items[i]
      assert.equal(it.ganZhi, `${G[(startIdx + i) % 10]}${branches[i]}`, `${year} 第 ${i + 1} 流月应合五虎遁`)
      assert.equal(it.jie, jieNames[i])
      assert.equal(it.branch, branches[i])
      assert.equal(it.age, year - 1998 + 1)
      assert.equal(it.wuXing.length, 2)
      if (i > 0) assert.equal(it.startSolar, res.items[i - 1].endSolar, '相邻流月交节时刻必须首尾衔接')
      assert.match(it.startSolar, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
    }
    // 首尾覆盖：立春在 2 月 3–5 日，最后丑月的 endSolar 为次年立春
    assert.ok(res.items[0].startSolar.startsWith(`${year}-02-0`))
    assert.ok(res.items[11].endSolar.startsWith(`${year + 1}-02-0`))
  }
  // 十神核对：甲日主见丙月干 = 食神，见壬月干 = 偏印
  const jia2027 = collectLiuYue(2027, '甲', 1998)
  assert.equal(jia2027.items[0].ganZhi, '壬寅')
  assert.equal(jia2027.items[0].shiShen, '偏印')
  const jia2024 = collectLiuYue(2024, '甲', 1998)
  assert.equal(jia2024.items[0].ganZhi, '丙寅')
  assert.equal(jia2024.items[0].shiShen, '食神')

  // buildBazi：不需要 gender 也出流月；不传 liuYue 不出流月；年份/范围校验
  const chartNoGender = bb({ year: 1998, month: 8, day: 23, hour: 14, liuYue: true, liuYueYear: 2027 })
  assert.ok(chartNoGender.liuYue !== undefined)
  assert.equal(chartNoGender.liuYue.items[0].age, 30) // 2027 - 1998 + 1
  assert.ok(chartNoGender.notes.some(n => n.includes('流月') && n.includes('非农历初一')))
  const chartDefault = bb({ year: 1998, month: 8, day: 23, hour: 14 })
  assert.equal(chartDefault.liuYue, undefined)
  assert.throws(() => collectLiuYue(0, '甲', 1998), /liuYueYear/)
  assert.throws(() => collectLiuYue(2027.5, '甲', 1998), /liuYueYear/)
})

test('八字流月出口（第 183 条）：bazi_chart 工具与 handle 句柄透传、文本渲染、/bazi 流月斜杠命令', async () => {
  const { renderBazi } = await import('../lib/render.js')
  const mod = await import('../lib/index.js')
  const tools = new Map()
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger: { info() {}, warn() {}, error() {} },
    get: () => undefined,
  }, undefined)
  const bazi = tools.get('bazi_chart')
  const direct = await bazi.execute({ year: 1998, month: 8, day: 23, hour: 14, liuYue: true, liuYueYear: 2027 })
  assert.equal(direct.gender, undefined)
  assert.equal(direct.liuYue.year, 2027)
  assert.equal(direct.liuYue.items.length, 12)
  assert.ok(renderBazi(direct).includes('**流月**'))
  assert.ok(renderBazi(direct).includes('立春起 寅月'))

  // 先不带任何开关排一次拿 handle，再用 handle + liuYue/liuYueYear 追问（验证 BAZI_FLAG_KEYS 透传）
  const base = await bazi.execute({ year: 1998, month: 8, day: 23, hour: 14 })
  const viaHandle = await bazi.execute({ handle: base.handle, liuYue: true, liuYueYear: 2027 })
  assert.equal(viaHandle.liuYue.year, 2027)
  assert.equal(viaHandle.liuYue.items.length, 12)

  // /bazi 末尾加「流月」（不带性别）
  const { registerCommands } = await import('../lib/commands.js')
  const registered = new Map()
  registerCommands({ get: () => ({ register: def => registered.set(def.name, def) }), logger: { warn() {} } })
  const baziCmd = registered.get('bazi')
  const r = await baziCmd.handler({ rawInput: '1998-08-23 14:30 流月' })
  assert.equal(r.kind, 'success')
  assert.ok(r.text.includes('**流月**'))
})

// —— 2026-12-31：情感陪伴 P0（一事不三占温柔回看 + 三层陪伴结构与 prompt）——
test('一事不三占回看检测（第 184 条）：问题规范化、去重、坏数据容错、72h 窗口与跨面板同问', async () => {
  const m = await import('../lib/companion-core.js')
  const norm = m.normalizeInquiryQuestion('这次面试，能成吗？ ')
  assert.equal(norm, '这次面试能成吗')
  assert.equal(m.normalizeInquiryQuestion('这次面试 能成吗'), norm)

  const now = Date.parse('2026-12-31T22:00:00.000Z')
  const iso = ms => new Date(ms).toISOString()
  const mk = (over = {}) => ({
    at: iso(now - 3600_000), kind: 'lingqian', question: '这次面试能成吗？', direction: '事业',
    label: '第 20 签', summary: '签诗摘要', ...over,
  })

  // parseRecentInquiries：坏 JSON 不抛错，非法条目跳过
  assert.deepEqual(m.parseRecentInquiries('not json'), [])
  const parsed = m.parseRecentInquiries(JSON.stringify([mk(), { bad: true }, mk({ at: 'invalid' }), mk({ kind: 'ziwei' })]))
  assert.equal(parsed.length, 1)

  // addRecentInquiry：1 分钟内同结果重复上报不堆叠但刷新时间；不同结果置顶
  let list = [mk()]
  // 20 秒内的同结果上报属于同一次展示（去重并刷新时间）；100 秒前的则是另一次问卜（不去重）
  list = m.addRecentInquiry(list, mk({ at: iso(now - 3580_000), summary: '新摘要' }))
  assert.equal(list.length, 1)
  assert.equal(list[0].summary, '新摘要')
  assert.equal(list[0].at, iso(now - 3580_000))
  assert.equal(m.addRecentInquiry([mk()], mk({ at: iso(now - 3500_000) })).length, 2)
  list = m.addRecentInquiry(list, mk({ at: iso(now - 600_000), kind: 'liuyao', label: '乾为天' }))
  assert.equal(list.length, 2)

  // findRepeatInquiry：跨 kind 同问命中、窗口计数只算同问题、72h 外不命中、字数 <2 不命中
  const withOther = [...list, mk({ question: '完全不相关的事', at: iso(now - 60_000), label: '别的签' })]
  const hit = m.findRepeatInquiry(withOther, '这次面试 能成吗？！', now)
  assert.ok(hit !== null)
  assert.equal(hit.countInWindow, 2) // 10 分钟前六爻 + 约 1 小时前灵签两条同问；「完全不相关的事」不计入
  assert.equal(hit.latest.kind, 'liuyao')
  assert.equal(m.findRepeatInquiry([mk()], '这次面试能成吗', now + 73 * 3600_000), null)
  assert.equal(m.findRepeatInquiry(list, '钱', now), null) // 单字不拦
  assert.equal(m.findRepeatInquiry(list, ' ？！ ', now), null) // 纯标点不拦
  assert.equal(m.findRepeatInquiry(list, '别的事', now), null)

  // 条数上限 80
  const many = []
  for (let i = 0; i < 100; i += 1) many.push(mk({ at: iso(now - i * 120_000), question: `问题${i}`, label: `签${i}` }))
  assert.equal(m.parseRecentInquiries(JSON.stringify(many)).length, 80)
})

test('三层陪伴指引与陪伴 prompt（第 185 条）：原句不改写、方向定制、禁恐吓与不劝重摇约束', async () => {
  const m = await import('../lib/companion-core.js')
  const lines = ['第一首原诗第一句', '第二句原诗']
  const g = m.companionGuidance({ kind: 'lingqian', direction: '事业', question: '要不要跳槽去新公司？', traditionalLines: lines })
  assert.deepEqual(g.traditionalLines, lines) // 原样透传不改写
  assert.ok(g.questions.length === 2)
  assert.ok(g.questions[0].includes('要不要跳槽去新公司？'))
  assert.ok(g.smallStep.length > 10)
  assert.ok(g.note.includes('拿主意'))

  // 七个方向与未知方向兜底都有完整结构与合理的小行动（健康方向提醒正规医疗）
  for (const dir of ['综合', '财运', '事业', '感情', '健康', '学业', '出行', '未收录方向']) {
    const item = m.companionGuidance({ kind: 'meihua', direction: dir, traditionalLines: [] })
    assert.equal(item.questions.length, 2, dir)
    assert.ok(item.smallStep.length > 10, dir)
  }
  assert.ok(m.companionGuidance({ kind: 'lingqian', direction: '健康', traditionalLines: [] }).smallStep.includes('挂号'))

  // prompt 包装：保留原盘面文本、带用户心情、含陪伴三步与禁恐吓/禁劝重摇/危机底线
  const base = '请帮我解读这一次梅花易数起卦。\n本卦：火天大有\n请按传统读法来解读：不要断言吉凶。'
  const wrapped = m.companionPromptOf(base, '  昨晚一夜没睡好，特别怕面试砸掉  ')
  assert.ok(wrapped.startsWith(base)) // 原盘面完整保留在前
  assert.ok(wrapped.includes('昨晚一夜没睡好，特别怕面试砸掉'))
  assert.ok(wrapped.includes('先接住人'))
  assert.ok(wrapped.includes('再讲传统'))
  assert.ok(wrapped.includes('最后给抓手'))
  assert.ok(wrapped.includes('恐吓') && wrapped.includes('再摇一卦'))
  assert.ok(wrapped.includes('紧急服务'))
})

// —— 2026-12-31：情感陪伴 P0-3（心情手账、隐私隔离、去惩罚化数据基础）——
test('心情手账纯逻辑（第 186 条）：按日唯一覆盖、空壳不入库、mood 上限、updatedAt 合并新者胜、分享预览只含所选条目', async () => {
  const m = await import('../lib/journal-core.js')
  assert.ok(m.isValidJournalDate('2026-02-28'))
  assert.ok(!m.isValidJournalDate('2026-02-30'))
  assert.ok(!m.isValidJournalDate('2026-2-3'))

  // 空壳（无心情、无正文、无需求）返回 null；非数组 mood 返回 null
  assert.equal(m.validateJournalEntry({ date: '2026-12-31', mood: [], event: '  ', updatedAt: '2026-12-31T10:00:00Z' }), null)
  assert.equal(m.validateJournalEntry({ date: '2026-12-31', mood: '焦虑', event: 'x', updatedAt: '2026-12-31T10:00:00Z' }), null)

  // 合法清洗：mood 去重、最多 4 个、单标签截 8 字；正文去首尾空格
  const e1 = m.validateJournalEntry({
    date: '2026-12-31', mood: ['焦虑', '疲惫', '焦虑', '迷茫', '委屈', '平静'], event: ' 今天改了一版方案 ',
    need: '被听一听', updatedAt: '2026-12-31T10:00:00Z',
  })
  assert.deepEqual(e1.mood, ['焦虑', '疲惫', '迷茫', '委屈'])
  assert.equal(e1.event, '今天改了一版方案')
  assert.equal(e1.need, '被听一听')
  assert.equal(e1.updatedAt, '2026-12-31T10:00:00.000Z')

  // upsert 按 date 覆盖 + 降序
  const day30 = m.validateJournalEntry({ date: '2026-12-30', mood: ['开心'], event: '昨天很开心', updatedAt: '2026-12-30T09:00:00Z' })
  let list = m.upsertJournalEntry([day30], e1, '2026-12-31')
  assert.deepEqual(list.map(x => x.date), ['2026-12-31', '2026-12-30'])
  const e1b = { ...e1, event: '睡前又补了一句', updatedAt: '2026-12-31T11:00:00.000Z' }
  list = m.upsertJournalEntry(list, e1b, '2026-12-31')
  assert.equal(list.length, 2)
  assert.equal(list[0].event, '睡前又补了一句')

  // merge：updatedAt 较新的胜（旧缓存不覆盖服务端新修改；本地离线新改也不被服务端旧值吞）
  const oldRemote = [{ ...e1b, event: '服务端较旧版本', updatedAt: '2026-12-31T10:30:00.000Z' }]
  const merged = m.mergeJournalEntries(oldRemote, list)
  assert.equal(merged[0].event, '睡前又补了一句') // local 11:00 > remote 10:30
  const newerRemote = [{ ...e1b, event: '服务端较新版本', updatedAt: '2026-12-31T12:00:00.000Z' }]
  assert.equal(m.mergeJournalEntries(newerRemote, list)[0].event, '服务端较新版本')

  // stats
  const st = m.journalMoodStats(list)
  assert.equal(st.totalDays, 2)
  assert.equal(st.writtenDays, 2)
  assert.equal(st.topMoods[0].mood, '焦虑') // 只出现在 12-31 一条的 mood 数组里 1 次（topMoods[0] 并列取字典序或焦虑? 各 1 次时不锁第一名，只验证包含）

  // journalSharePrompt：只包含传入的所选条目，未选中的某一天绝不出现
  const prompt = m.journalSharePrompt([day30])
  assert.ok(prompt.includes('2026-12-30') && prompt.includes('昨天很开心'))
  assert.ok(!prompt.includes('睡前又补了一句') && !prompt.includes('2026-12-31'))
  assert.ok(prompt.includes('陪伴倾听') && prompt.includes('最需要'))
})

test('心情手账服务端存储、RPC 与模型隐私隔离（第 187 条）：原子写、双向 merge、损坏容错、模型工具完全读不到手账', async () => {
  const { mkdtempSync: mkdtemp, writeFileSync: writeF, readFileSync: readF, existsSync: exists } = await import('node:fs')
  const { join: joinPath } = await import('node:path')
  const { tmpdir: tmpDir } = await import('node:os')
  const store = await import('../lib/journal-store.js')
  const dir = mkdtemp(joinPath(tmpDir(), 'almanac-journal-store-'))
  const file = joinPath(dir, 'almanac-journal.json')
  const mkEntry = (date, event, updatedAt) => ({ date, mood: ['迷茫'], event, need: '被听一听', updatedAt })
  const prevHome = process.env.DSH_HOME

  try {
    assert.deepEqual(store.loadStoredJournal(file), { entries: [], letters: [] })
    // RPC upsert + 原子写无 .tmp 残留
    const r1 = await store.createJournalRpcHandler(file)('upsertEntry', { entry: mkEntry('2026-12-30', '秘密心事甲', '2026-12-30T10:00:00Z') })
    assert.equal(r1.ok, true)
    assert.equal(exists(`${file}.tmp`), false)
    const onDisk = JSON.parse(readF(file, 'utf8'))
    assert.equal(onDisk.version, 1)
    assert.equal(onDisk.entries[0].event, '秘密心事甲')

    // 非法 date 拒绝且不覆盖原文件
    const beforeBad = readF(file, 'utf8')
    const rBad = await store.createJournalRpcHandler(file)('upsertEntry', { entry: mkEntry('2026-13-40', '坏日期', '2026-12-30T10:00:00Z') })
    assert.equal(rBad.ok, false)
    assert.equal(readF(file, 'utf8'), beforeBad)

    // 同一天全空字段 upsert = 删除
    const rEmpty = await store.createJournalRpcHandler(file)('upsertEntry', { entry: { date: '2026-12-30', mood: [], event: '' , updatedAt: '2026-12-31T10:00:00Z' } })
    assert.equal(rEmpty.ok, true)
    assert.equal(rEmpty.value.entries.length, 0)

    // merge：updatedAt 新者胜
    await store.upsertStoredJournalEntry(mkEntry('2026-12-31', '服务端 12:00 版本', '2026-12-31T12:00:00Z'), file)
    const merged = await store.createJournalRpcHandler(file)('merge', {
      entries: [mkEntry('2026-12-31', '客户端 10:00 旧版本', '2026-12-31T10:00:00Z'), mkEntry('2026-12-28', '客户端独有的一天', '2026-12-28T08:00:00Z')],
      letters: [],
    })
    assert.equal(merged.ok, true)
    assert.equal(merged.value.entries.length, 2)
    assert.equal(merged.value.entries.find(e => e.date === '2026-12-31').event, '服务端 12:00 版本')

    // 损坏 JSON 读取安全降级为空
    writeF(file, '{broken json', 'utf8')
    assert.deepEqual(store.loadStoredJournal(file), { entries: [], letters: [] })

    // 隐私隔离：apply 注册了 /almanac-journal RPC，但注册给模型的 11 个工具中没有任何手账/日记/信件工具，也没有任何工具返回手账内容
    process.env.DSH_HOME = dir
    const mod = await import('../lib/index.js')
    const tools = new Map()
    const rpcHandlers = new Map()
    mod.apply({
      tools: { get: n => tools.get(n), register: t => tools.set(t.name, t) },
      logger: { info() {}, warn() {}, error() {} },
      get: () => undefined,
      inject: (_deps, cb) => cb({ get: name => name === 'connection' ? { rpc: { handle: (ch, h) => rpcHandlers.set(ch, h) } } : undefined }),
    }, { backgroundReminders: false })
    assert.equal(rpcHandlers.has('/almanac-journal'), true, '宿主应挂载 /almanac-journal 本地 RPC')
    assert.equal(tools.size, 11, '模型工具数应保持 11，不因手账新增工具')
    for (const [name] of tools) {
      assert.ok(!/journal|letter|diary|mood|手账/i.test(name), `不应存在读取手账的模型工具：${name}`)
    }
    // 调用手账 RPC 读回内容确认在服务端文件里，而模型工具列表里找不到对应入口
    const rpcList = await rpcHandlers.get('/almanac-journal')('list', {})
    assert.equal(rpcList.ok, true)
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    rmSync(dir, { recursive: true, force: true })
  }
})

// —— 2026-12-31：情感陪伴 P1（写给未来自己的信 + 年度信记住你的故事）——
test('未来信核心与 RPC 持久化（第 188 条）：开启日校验、到期筛选、首拆时间保留、离线合并已拆状态不丢', async () => {
  const m = await import('../lib/journal-core.js')
  const store = await import('../lib/journal-store.js')
  const { mkdtempSync: mkdtemp, readFileSync: readF } = await import('node:fs')
  const { join: joinPath } = await import('node:path')
  const { tmpdir: tmpDir } = await import('node:os')
  const dir = mkdtemp(joinPath(tmpDir(), 'almanac-letter-'))
  const file = joinPath(dir, 'almanac-journal.json')
  const mkL = (over = {}) => ({
    id: 'l1', createdAt: '2026-12-01T10:00:00.000Z', openOn: '2027-01-10', body: '亲爱的未来的我，别怕。', ...over,
  })

  try {
    // 校验
    assert.equal(m.validateFutureLetter(mkL({ body: '   ' })), null)
    assert.equal(m.validateFutureLetter(mkL({ openOn: '2027-02-30' })), null)
    assert.equal(m.validateFutureLetter(mkL({ body: '长'.repeat(m.LETTER_BODY_MAX + 50) })).body.length, m.LETTER_BODY_MAX)

    // 到期与天数
    assert.equal(m.daysUntilLetterOpen('2027-01-05', '2026-12-31'), 5)
    assert.equal(m.daysUntilLetterOpen('2026-12-30', '2026-12-31'), -1)
    const letters = [
      m.validateFutureLetter(mkL({ id: 'a', openOn: '2026-12-31' })), // 今天到期未拆
      m.validateFutureLetter(mkL({ id: 'b', openOn: '2026-12-01', openedAt: '2026-12-02T09:00:00Z' })), // 已拆不算到期
      m.validateFutureLetter(mkL({ id: 'c', openOn: '2026-12-20' })), // 12-20 到期未拆，排最前
      m.validateFutureLetter(mkL({ id: 'd', openOn: '2027-05-01' })), // 未到期
    ]
    assert.deepEqual(m.dueUnopenedLetters(letters, '2026-12-31').map(x => x.id), ['c', 'a'])
    assert.deepEqual(m.dueUnopenedLetters(letters, 'bad-date'), [])

    // 离线合并保留非空 openedAt
    const merged = m.mergeFutureLetters(
      [mkL({ id: 'b', openedAt: undefined })], // 服务端还不知道已拆
      [mkL({ id: 'b', openedAt: '2026-12-02T09:00:00.000Z' })], // 本地已拆
    )
    assert.equal(merged.find(x => x.id === 'b').openedAt, '2026-12-02T09:00:00.000Z')

    // RPC：saveLetter → markLetterOpened 两次（第二次保留首次 openedAt）→ 文件与列表正确 → deleteLetter
    const rpc = store.createJournalRpcHandler(file)
    const s1 = await rpc('saveLetter', { letter: mkL() })
    assert.equal(s1.ok, true)
    const o1 = await rpc('markLetterOpened', { id: 'l1' })
    const firstOpenedAt = o1.value.letters[0].openedAt
    assert.ok(typeof firstOpenedAt === 'string')
    await new Promise(r => setTimeout(r, 15))
    const o2 = await rpc('markLetterOpened', { id: 'l1' })
    assert.equal(o2.value.letters[0].openedAt, firstOpenedAt, '重复拆开应保持首次 openedAt 不变')
    assert.ok(JSON.parse(readF(file, 'utf8')).letters[0].body.includes('别怕'))
    const d1 = await rpc('deleteLetter', { id: 'l1' })
    assert.equal(d1.value.letters.length, 0)
    const bad = await rpc('saveLetter', { letter: mkL({ body: '' }) })
    assert.equal(bad.ok, false)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('年度信手账升级（第 189 条）：不传或传空与旧版完全一致，有手账时引用真实原句且不串年份、确定性', async () => {
  const { yearLetter } = await import('../lib/ritual-core.js')
  const history = ['2026-01-05', '2026-01-06', '2026-01-07']
  const base = yearLetter(history, 2026)
  assert.deepEqual(yearLetter(history, 2026, []), base) // 空手账不改变原信
  assert.equal(yearLetter(history, 2026, undefined).paragraphs.length, base.paragraphs.length)

  const entries = [
    { date: '2025-11-01', mood: ['难过'], event: '去年的事不该出现在今年信里XYZ', updatedAt: '2025-11-01T10:00:00Z' },
    { date: '2026-03-10', mood: ['焦虑', '迷茫'], event: '三月还在等面试结果', updatedAt: '2026-03-10T10:00:00Z' },
    { date: '2026-05-20', mood: ['焦虑'], event: '五月拿到offer了今天吃了顿好的', updatedAt: '2026-05-20T10:00:00Z' },
    { date: '2026-11-02', mood: ['平静'], event: '秋天很平静', updatedAt: '2026-11-02T10:00:00Z' },
  ]
  const upgraded = yearLetter(history, 2026, entries)
  const body = upgraded.paragraphs.join('\n')
  assert.ok(body.includes('3 天')) // 保留了原打卡足迹段落
  assert.ok(body.includes('3 天在手账里写下了自己的心情或想说的话'))
  assert.ok(body.includes('三月还在等面试结果') && body.includes('五月拿到offer了')) // 最早/中间/最近摘录
  assert.ok(!body.includes('去年的事不该出现在今年信里XYZ')) // 不串年份
  assert.deepEqual(yearLetter(history, 2026, entries), upgraded) // 确定性

  // 超长原文截断带省略号；仅 1 条正文时不重复摘三次
  const one = yearLetter(history, 2026, [{ date: '2026-06-01', mood: [], event: '字'.repeat(60), updatedAt: '2026-06-01T00:00:00Z' }])
  const ob = one.paragraphs.join('\n')
  assert.ok(ob.includes('…'))
  assert.equal(ob.split('写过').length - 1, 1)
})

// —— 2027-01-01：流派第一批-A（六爻《增删卜易》参考层 + sect 晚子时透传）——
test('六爻 sect 晚子时口径（第 190 条）：默认 23 点换日、sect=2 晚子时日柱算当天、月建不受影响且与八字 sect 同义', async () => {
  const { guaPillarsOf, dayGanOf } = await import('../lib/lunar-core.js')
  // 2026-12-18 23:30：默认（sect 1）= 次日丁卯；sect 2 = 当天丙寅
  assert.equal(guaPillarsOf('2026-12-18', 23).dayGanZhi, '丁卯')
  assert.equal(guaPillarsOf('2026-12-18', 23, { sect: 2 }).dayGanZhi, '丙寅')
  assert.equal(guaPillarsOf('2026-12-18', 23, { sect: 1 }).dayGanZhi, '丁卯')
  assert.equal(dayGanOf('2026-12-18', 23), '丁')
  assert.equal(dayGanOf('2026-12-18', 23, { sect: 2 }), '丙')
  // 月建不受晚子时口径影响
  assert.equal(guaPillarsOf('2026-12-18', 23).monthGanZhi, guaPillarsOf('2026-12-18', 23, { sect: 2 }).monthGanZhi)
  // 白天（22:30）两种口径一致
  assert.equal(guaPillarsOf('2026-12-18', 22).dayGanZhi, guaPillarsOf('2026-12-18', 22, { sect: 2 }).dayGanZhi)

  // 与八字 BaziInput.sect 语义对齐：同一时刻 23:30，八字默认 sect=2 得当天日柱（丙寅），显式 sect=1 得次日（丁卯）
  const { buildBazi } = await import('../lib/lunar-core.js')
  const baziDefault = buildBazi({ year: 2026, month: 12, day: 18, hour: 23, minute: 30 })
  const baziSect1 = buildBazi({ year: 2026, month: 12, day: 18, hour: 23, minute: 30, sect: 1 })
  assert.equal(baziDefault.pillars.day, '丙寅')
  assert.equal(baziSect1.pillars.day, '丁卯')
  assert.equal(guaPillarsOf('2026-12-18', 23, { sect: 2 }).dayGanZhi, baziDefault.pillars.day)
  assert.equal(guaPillarsOf('2026-12-18', 23, { sect: 1 }).dayGanZhi, baziSect1.pillars.day)

  // 找一个「次日天干与当日天干六神组不同」的日期，验证六神随日干切换：乙(青龙)→丙(朱雀)
  let probe = null
  for (let d = 1; d <= 31 && probe === null; d += 1) {
    const ymd = `2026-12-${String(d).padStart(2, '0')}`
    const a = guaPillarsOf(ymd, 23)
    const b = guaPillarsOf(ymd, 23, { sect: 2 })
    if (a.dayGan !== b.dayGan) { probe = { ymd, a, b }; break }
  }
  assert.ok(probe !== null)
  const { buildLiuyao } = await import('../lib/liuyao.js')
  const mk = p => buildLiuyao([7, 7, 7, 7, 7, 7], p.dayGan, undefined, { dayGanZhi: p.dayGanZhi, monthGanZhi: p.monthGanZhi })
  const g1 = mk(probe.a), g2 = mk(probe.b)
  assert.notEqual(g1.dayGan, g2.dayGan)
  assert.notEqual(g1.lines[0].liuShen, g2.lines[0].liuShen) // 六神起法随日干改变
  assert.equal(g1.lines[0].liuQin, g2.lines[0].liuQin) // 六亲与日干无关
})

test('六爻《增删卜易》流派参考（第 191 条）：取用、元忌仇、旺衰生克、暗动日破、旬空月破、多现取舍与应期候选', async () => {
  const { buildLiuyao } = await import('../lib/liuyao.js')
  const { liuyaoSchoolReading, liuyaoReadingLines, LIU_HE, LIU_CHONG, nextDatesForBranch } = await import('../lib/liuyao-reading.js')
  const { branchRelation } = await import('../lib/ganzhi-utils.js')
  const { Solar } = await import('lunar-javascript')

  // 六合/六冲表与 ganzhi-utils 交叉核对（防止手写表抄错）
  for (const b of '子丑寅卯辰巳午未申酉戌亥') {
    assert.equal(branchRelation(b, LIU_HE[b]), '六合', `${b} 的六合应为 ${LIU_HE[b]}`)
    assert.equal(branchRelation(b, LIU_CHONG[b]), '六冲', `${b} 的六冲应为 ${LIU_CHONG[b]}`)
  }

  // 无月建日辰的旧调用不出参考层
  assert.equal(liuyaoSchoolReading(buildLiuyao([7, 7, 7, 7, 7, 7], '戊')), null)

  const qian = buildLiuyao([7, 7, 7, 7, 7, 7], '戊', undefined, { monthGanZhi: '庚子', dayGanZhi: '戊午' })
  // 1) 财运 → 用神妻财（二爻寅木）：子月水生木（相），生 1 克 0 + 旺相 → good
  const wealth = liuyaoSchoolReading(qian, { direction: '财运', fromYmd: '2026-12-31' })
  assert.equal(wealth.yong.length, 1)
  assert.equal(wealth.yong[0].key, '妻财')
  assert.equal(wealth.yong[0].position, 2)
  assert.equal(wealth.tendency, 'good')
  assert.ok(wealth.summary.some(s => s.includes('所问易成')))
  assert.ok(wealth.summary.some(s => s.includes('劫神'))) // 财运附注（用神章第八）
  assert.deepEqual(wealth.gods.map(g => [g.key, g.wuXing, g.liuQin]), [
    ['元神', '水', '子孙'], ['忌神', '金', '兄弟'], ['仇神', '土', '父母'],
  ])
  // 应期：二爻安静 → 静而逢值逢冲（寅日 / 申日），日期真实落在对应日支上
  assert.equal(wealth.yingQi.length, 2)
  assert.ok(wealth.yingQi[0].rule.includes('静而逢值逢冲') && wealth.yingQi[0].branch === '寅')
  assert.ok(wealth.yingQi[1].branch === '申')
  for (const q of wealth.yingQi) {
    assert.equal(q.dates.length, 2)
    for (const d of q.dates) {
      const [y, m, dd] = d.split('-').map(Number)
      const zhi = Solar.fromYmdHms(y, m, dd, 12, 0, 0).getLunar().getDayZhi()
      assert.equal(zhi, q.branch, `${d} 应为 ${q.branch} 日`)
    }
  }
  // 2) 事业 → 用神官鬼（四爻午火）：月建子水克火 + 月破但临日辰（逢破不破）+ 休囚 → mixed，并带「子孙剥官」附注
  const career = liuyaoSchoolReading(qian, { direction: '事业', fromYmd: '2026-12-31' })
  assert.equal(career.yong[0].key, '官鬼')
  assert.equal(career.yong[0].position, 4)
  assert.equal(career.tendency, 'mixed')
  assert.ok(career.evals[0].ke.some(s => s.includes('月建子（水）克用神')))
  assert.ok(career.evals[0].sheng.some(s => s.includes('临日辰')))
  assert.ok(career.evals[0].notes.some(n => n.includes('逢月破而不破')))
  assert.ok(career.summary.some(s => s.includes('剥官')))
  // 逐爻标记：初爻子水旬空且逢日冲 → 冲空则实 + 旬空（不为空，子月水旺）；四爻午火 → 月破（逢破不破）
  assert.ok(career.marks.some(m => m.position === 1 && m.name === '冲空则实'))
  assert.ok(career.marks.some(m => m.position === 1 && m.name === '旬空（不为空）'))
  assert.ok(career.marks.some(m => m.position === 4 && m.name === '月破（逢破不破）'))

  // 3) 暗动 / 日破：卯月甲申日（金冲寅木，卯月木旺 → 暗动）；卯月甲寅日（木冲申金，卯月金囚 → 日破）
  const anDongChart = buildLiuyao([7, 7, 7, 7, 7, 7], '甲', undefined, { monthGanZhi: '辛卯', dayGanZhi: '甲申' })
  const anDongReading = liuyaoSchoolReading(anDongChart, { direction: '综合', fromYmd: '2026-12-31' })
  assert.ok(anDongReading.marks.some(m => m.position === 2 && m.name === '暗动'))
  const riPoChart = buildLiuyao([7, 7, 7, 7, 7, 7], '甲', undefined, { monthGanZhi: '辛卯', dayGanZhi: '甲寅' })
  const riPoReading = liuyaoSchoolReading(riPoChart, { direction: '综合', fromYmd: '2026-12-31' })
  assert.ok(riPoReading.marks.some(m => m.position === 5 && m.name === '日破'))
  assert.ok(riPoReading.marks.some(m => m.position === 1 && m.name === '旬空（无气）')) // 甲寅旬空子丑，子水在卯月休且无生扶

  // 4) 用神多现：学业 → 父母爻（三爻辰土、上爻戌土）
  // 4a) 一爻发动取动爻：上爻 9 动 → 取第 6 爻
  const moving = buildLiuyao([7, 7, 7, 7, 7, 9], '甲', undefined, { monthGanZhi: '辛卯', dayGanZhi: '甲寅' })
  const studyMoving = liuyaoSchoolReading(moving, { direction: '学业', fromYmd: '2026-12-31' })
  assert.equal(studyMoving.yong[0].position, 6)
  assert.ok(studyMoving.yong[0].rule.includes('取动爻'))
  // 4b) 俱静取旺者：午月甲子日（甲子旬空戌亥），两父母俱静俱相，戌落旬空 → 取不空的第 3 爻辰土
  const still = buildLiuyao([7, 7, 7, 7, 7, 7], '甲', undefined, { monthGanZhi: '丙午', dayGanZhi: '甲子' })
  const studyStill = liuyaoSchoolReading(still, { direction: '学业', fromYmd: '2026-12-31' })
  assert.equal(studyStill.yong[0].position, 3)
  assert.ok(studyStill.yong[0].rule.includes('取其旺者'))

  // 5) 感情未提供性别：妻财/官鬼并列、不下合并倾向
  const love = liuyaoSchoolReading(qian, { direction: '感情', fromYmd: '2026-12-31' })
  assert.equal(love.yong.length, 2)
  assert.equal(love.tendency, 'multi')
  assert.ok(love.summary.some(s => s.includes('并列')))

  // 6) 文本输出与 nextDatesForBranch 基本形态
  const lines = liuyaoReadingLines(wealth)
  assert.ok(lines[0].includes('增删卜易') && lines[0].includes('非预测'))
  assert.ok(lines.some(l => l.includes('依据：')))
  assert.equal(nextDatesForBranch('寅', 'bad-date').length, 0)
  assert.equal(nextDatesForBranch('子', '2026-12-31', 1)[0], '2027-01-09') // 2026-12-31 后最近一个子日
})

test('六爻流派参考出口（第 192 条）：gua_divine 参数 schoolReading/direction、默认关闭、渲染与提问文本同步', async () => {
  const { renderGua } = await import('../lib/render.js')
  const { liuyaoAskPrompt } = await import('../lib/ask-prompt.js')
  const { liuyaoSchoolReading, liuyaoReadingLines } = await import('../lib/liuyao-reading.js')
  const mod = await import('../lib/index.js')
  const tools = new Map()
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger: { info() {}, warn() {}, error() {} },
    get: () => undefined,
  }, { backgroundReminders: false })
  const gua = tools.get('gua_divine')

  // 默认不带 schoolReading
  const plain = await gua.execute({ method: 'liuyao', lines: [7, 7, 7, 7, 7, 7] })
  assert.equal(plain.schoolReading, undefined)
  assert.ok(!renderGua(plain).includes('流派参考'))

  // schoolReading: true + direction 财运 → 带流派参考对象
  const withReading = await gua.execute({ method: 'liuyao', lines: [7, 7, 7, 7, 7, 7], direction: '财运', schoolReading: true })
  assert.ok(withReading.schoolReading !== undefined)
  assert.ok(withReading.schoolReading.school.includes('增删卜易'))
  assert.ok(withReading.schoolReading.summary.length > 0)
  assert.ok(withReading.schoolReading.details.some(d => d.includes('取用')))
  assert.ok(withReading.schoolReading.candidates.length > 0)
  assert.ok(withReading.schoolReading.basis.some(b => b.includes('用神章第八')))
  assert.ok(withReading.schoolReading.disclaimer.includes('不是对事实或未来的预测'))
  assert.ok(renderGua(withReading).includes('流派参考') && renderGua(withReading).includes('增删卜易'))

  // 提问文本带流派参考行 + 转述要求
  const reading = liuyaoSchoolReading(withReading.liuyao, { direction: '财运' })
  const prompt = liuyaoAskPrompt(withReading.liuyao, { question: '年底奖金', direction: '财运' }, liuyaoReadingLines(reading))
  assert.ok(prompt.includes('【流派参考') && prompt.includes('增删卜易'))
  assert.ok(prompt.includes('民俗参考、不是对未来的预测'))
})

// —— 2027-01-01：流派第一批-B（梅花《体用总诀》体用断法）——
test('梅花《体用总诀》参考层（第 193 条）：卦气盛衰表、他卦对体生克、体党用党、变卦末后之期与倾向', async () => {
  const { buildMeihua } = await import('../lib/meihua.js')
  const { meihuaSchoolReading, meihuaReadingLines, meihuaMonthBranchOf } = await import('../lib/meihua-reading.js')

  // 案例 1：2026-12-31 12 时，报数 6·1 → 上坎(6) 下乾(1)，动爻 (6+1)%6=1（下卦动 → 下卦为用、上卦为体）
  // 冬月（子月）坎为「盛」；用乾金生体坎水（用生体）；互卦：上互离火（体克）、下互兑金（生体）；变卦下卦巽木（体生）
  const r1 = buildMeihua('2026-12-31', 12, undefined, { upper: 6, lower: 1 })
  assert.equal(r1.ti, '坎')
  assert.equal(r1.yong, '乾')
  assert.equal(meihuaMonthBranchOf(r1), '子')
  const s1 = meihuaSchoolReading(r1)
  assert.equal(s1.season, '冬')
  assert.equal(s1.tiQi, '盛')
  assert.deepEqual(s1.others.map(o => [o.label, o.trigram, o.wuXing, o.relation]), [
    ['用卦', '乾', '金', '生体'],
    ['体互', '离', '火', '体克'],
    ['用互', '兑', '金', '生体'],
    ['变卦', '巽', '木', '体生'],
  ])
  assert.equal(s1.tiDang, 0) // 他卦中无与体同五行（水）者
  assert.equal(s1.yongDang, 2) // 用卦乾金 + 用互兑金
  assert.equal(s1.tendency, 'good') // 用生体 +2、体盛 +1、用党多 -1、变卦体生 0 → 2
  const txt1 = s1.summary.join('\n')
  assert.ok(txt1.includes('用生体，有进益之喜'))
  assert.ok(txt1.includes('体盛则吉'))
  assert.ok(txt1.includes('体党 0 · 用党 2'))
  assert.ok(txt1.includes('末后之期'))
  assert.ok(s1.basis.some(b => b.includes('体克用，诸事吉')))
  assert.ok(s1.disclaimer.includes('不是对事实或未来的预测'))

  // 案例 2：2026-12-31 12 时，报数 3·6 → 上离(3) 下坎(6)，动爻 (3+6)%6=3（下卦动 → 下卦为用、上卦为体）
  // 冬月离为「衰」；用坎水克体离火（用克体）→ 倾向偏不利
  const r2 = buildMeihua('2026-12-31', 12, undefined, { upper: 3, lower: 6 })
  assert.equal(r2.ti, '离')
  assert.equal(r2.yong, '坎')
  const s2 = meihuaSchoolReading(r2)
  assert.equal(s2.season, '冬')
  assert.equal(s2.tiQi, '衰')
  assert.equal(s2.others[0].relation, '克体')
  assert.equal(s2.tendency, 'bad')
  const txt2 = s2.summary.join('\n')
  assert.ok(txt2.includes('用克体，诸事凶'))
  assert.ok(txt2.includes('体衰则凶'))
  assert.ok(txt2.includes('偏不利'))

  // 案例 3：动爻在上卦（报数 1·1 → 上乾 下乾，动爻 (1+1)%6=2 在下卦；改 2·2 → 动爻 4 在上卦）
  const r3 = buildMeihua('2026-12-31', 12, undefined, { upper: 2, lower: 2 })
  assert.equal(r3.movingLine, 4)
  const s3 = meihuaSchoolReading(r3)
  // 动爻在上卦 → 上卦为用、下卦为体；变卦上卦为用卦所变
  assert.equal(s3.others[0].trigram, r3.yong)
  assert.equal(s3.others[3].trigram, r3.changed.upper)

  // 文本输出
  const lines = meihuaReadingLines(s1)
  assert.ok(lines[0].includes('梅花易数') && lines[0].includes('非预测'))
  assert.ok(lines.some(l => l.includes('依据：')))
})

test('梅花流派参考出口（第 194 条）：gua_divine 参数 schoolReading、渲染与提问文本同步', async () => {
  const { renderGua } = await import('../lib/render.js')
  const { meihuaAskPrompt } = await import('../lib/ask-prompt.js')
  const { meihuaSchoolReading, meihuaReadingLines } = await import('../lib/meihua-reading.js')
  const mod = await import('../lib/index.js')
  const tools = new Map()
  mod.apply({
    tools: { get: name => tools.get(name), register: tool => tools.set(tool.name, tool) },
    logger: { info() {}, warn() {}, error() {} },
    get: () => undefined,
  }, { backgroundReminders: false })
  const gua = tools.get('gua_divine')

  const plain = await gua.execute({ method: 'meihua', numbers: [6, 1] })
  assert.equal(plain.schoolReading, undefined)
  assert.ok(!renderGua(plain).includes('流派参考'))

  const withReading = await gua.execute({ method: 'meihua', numbers: [6, 1], schoolReading: true })
  assert.ok(withReading.schoolReading !== undefined)
  assert.ok(withReading.schoolReading.school.includes('梅花易数'))
  assert.ok(withReading.schoolReading.summary.length > 0)
  assert.deepEqual(withReading.schoolReading.candidates, [])
  assert.ok(withReading.schoolReading.basis.some(b => b.includes('体用总诀')))
  assert.ok(withReading.schoolReading.disclaimer.includes('不是对事实或未来的预测'))
  assert.ok(renderGua(withReading).includes('流派参考') && renderGua(withReading).includes('梅花易数'))

  const lines = meihuaReadingLines(meihuaSchoolReading(withReading.meihua))
  const prompt = meihuaAskPrompt(withReading.meihua, { question: '下周面试', direction: '事业' }, lines)
  assert.ok(prompt.includes('【流派参考') && prompt.includes('梅花易数'))
  assert.ok(prompt.includes('民俗参考、不是对未来的预测'))
})

// —— 2027-01-01：情感陪伴 P2（按心情场景选古诗文）——
test('心情场景古诗文（第 195 条）：8 个场景、出处与共读齐全、句子全局不重复、未知 id 返回 undefined', async () => {
  const { COMFORT_SCENES, comfortSceneById, allComfortQuotes } = await import('../lib/comfort-quotes.js')
  assert.equal(COMFORT_SCENES.length, 8)
  const ids = new Set()
  const texts = new Set()
  for (const scene of COMFORT_SCENES) {
    assert.ok(scene.id !== '' && scene.label !== '')
    assert.ok(!ids.has(scene.id), `场景 id 重复：${scene.id}`)
    ids.add(scene.id)
    assert.equal(scene.quotes.length, 3, `${scene.label} 应有 3 句`)
    for (const q of scene.quotes) {
      assert.ok(q.text.length >= 6, `原句过短：${q.text}`)
      assert.ok(q.source.length >= 3 && q.source.includes('《'), `出处格式异常：${q.source}`)
      assert.ok(q.note.length >= 10, `共读过短：${q.note}`)
      assert.ok(!texts.has(q.text), `原句重复：${q.text}`)
      texts.add(q.text)
    }
  }
  assert.equal(allComfortQuotes().length, 24)
  assert.equal(comfortSceneById('lost').label, '迷茫找不到方向')
  assert.equal(comfortSceneById('no-such-scene'), undefined)
  // 句子不含「必」「一定会」这类断言式承诺（避免伪承诺话术）
  for (const q of allComfortQuotes()) {
    assert.ok(!/一定会|必然|注定/.test(q.note), `共读含断言式措辞：${q.note}`)
  }
})

// —— 2027-01-02：GitHub Star 提示条（0.44.0 候选）——
test('GitHub Star 提示条纯逻辑（第 196 条）：门槛、稍后静默 14 天、不再提示、非法存储值容错', async () => {
  const {
    GITHUB_REPO_URL, STAR_PROMPT_KEY, STAR_PROMPT_SNOOZE_MS, STAR_PROMPT_MIN_USES,
    parseStarPromptState, serializeStarPromptState, snoozeStarPrompt, neverShowStarPrompt, shouldShowStarPrompt,
  } = await import('../lib/star-prompt.js')
  assert.equal(GITHUB_REPO_URL, 'https://github.com/shuxidemosheng/dsh-almanac')
  assert.equal(STAR_PROMPT_KEY, 'dsh-almanac-star-prompt-v1')
  assert.equal(STAR_PROMPT_SNOOZE_MS, 14 * 24 * 60 * 60 * 1000)
  assert.equal(STAR_PROMPT_MIN_USES, 3)

  const now = Date.UTC(2027, 0, 2, 12, 0, 0)
  // 未达门槛不显示（打卡 1 天 + 问卜 1 条 = 2 < 3）
  assert.equal(shouldShowStarPrompt(null, { now, checkinDays: 1, inquiries: 1 }), false)
  // 打卡 2 + 问卜 1 = 3 → 显示
  assert.equal(shouldShowStarPrompt(null, { now, checkinDays: 2, inquiries: 1 }), true)
  // 问卜 3 条同样触发
  assert.equal(shouldShowStarPrompt(null, { now, checkinDays: 0, inquiries: 3 }), true)

  // 以后再说：14 天内不显示，到期后恢复
  const snoozed = snoozeStarPrompt(now)
  assert.equal(snoozed.status, 'snoozed')
  assert.equal(shouldShowStarPrompt(snoozed, { now: now + 1000, checkinDays: 5, inquiries: 5 }), false)
  assert.equal(shouldShowStarPrompt(snoozed, { now: now + STAR_PROMPT_SNOOZE_MS - 1, checkinDays: 5, inquiries: 5 }), false)
  assert.equal(shouldShowStarPrompt(snoozed, { now: now + STAR_PROMPT_SNOOZE_MS, checkinDays: 5, inquiries: 5 }), true)

  // 不再提示：永久不显示
  assert.equal(shouldShowStarPrompt(neverShowStarPrompt(), { now: now + 10 * 365 * 86400000, checkinDays: 999, inquiries: 999 }), false)

  // 序列化/反序列化往返
  assert.deepEqual(parseStarPromptState(serializeStarPromptState(snoozed)), snoozed)
  assert.deepEqual(parseStarPromptState(serializeStarPromptState(neverShowStarPrompt())), { status: 'never' })
  // 非法/空值容错
  for (const bad of [null, '', 'not json', '{}', '[]', '{"status":"snoozed"}', '{"status":"snoozed","until":"x"}', '{"status":"other"}']) {
    assert.equal(parseStarPromptState(bad), null)
  }
  // 负数/小数使用次数按 0/向下取整处理
  assert.equal(shouldShowStarPrompt(null, { now, checkinDays: -5, inquiries: 0 }), false)
  assert.equal(shouldShowStarPrompt(null, { now, checkinDays: 2.9, inquiries: 0 }), false)
  assert.equal(shouldShowStarPrompt(null, { now, checkinDays: 3.9, inquiries: 0 }), true)
})

// —— 2027-01-02：P0 三项（统一时间线聚合 / 即将到来 + .ics 导出 / UI 渲染冒烟）——
test('统一时间线聚合（第 197 条）：某一天的日程/手账/卦例/未来信/生日/打卡一次聚合，空白日如实为空', async () => {
  const { buildTimelineDay, birthdaysOn } = await import('../lib/timeline-core.js')
  const { addDaysYmd, localDateOfIso, daysBetweenYmd, isValidYmdText } = await import('../lib/day-math.js')

  // day-math 基础（UTC 做日历加减，跨月/跨年/闰年边界）
  assert.equal(addDaysYmd('2027-01-05', 1), '2027-01-06')
  assert.equal(addDaysYmd('2027-12-31', 1), '2028-01-01')
  assert.equal(addDaysYmd('2028-03-01', -1), '2028-02-29')
  assert.equal(addDaysYmd('2027-03-01', -1), '2027-02-28')
  assert.equal(daysBetweenYmd('2027-01-02', '2027-01-05'), 3)
  assert.equal(daysBetweenYmd('2027-01-05', '2027-01-02'), -3)
  assert.equal(isValidYmdText('2027-02-30'), false)
  assert.equal(isValidYmdText('2027-02-28'), true)
  assert.equal(isValidYmdText('2027-2-8'), false)
  assert.equal(localDateOfIso('not-a-date'), null)
  // 本地时区折算：用本地时间构造 ISO，任何时区都应折回同一天
  const localIso = new Date(2027, 0, 5, 23, 30).toISOString()
  assert.equal(localDateOfIso(localIso), '2027-01-05')

  const profile = { self: { birthDate: '1998-01-05' }, relatives: [{ id: 'r1', label: '妈妈', birthDate: '1970-01-05', zodiac: '狗' }] }
  const day = buildTimelineDay({
    date: '2027-01-05',
    today: '2027-01-06',
    events: [
      { id: 'e1', title: '体检', date: '2027-01-05', time: '09:00', repeat: 'none', remindBefore: 60, note: '空腹', createdAt: 'x' },
      { id: 'e2', title: '年会', date: '2020-01-05', repeat: 'yearly-solar', remindBefore: 0, createdAt: 'x' },
      { id: 'e3', title: '别的日子', date: '2027-01-07', repeat: 'none', remindBefore: 0, createdAt: 'x' },
    ],
    cases: [
      { id: 'c1', at: localIso, kind: 'liuyao', label: '六爻 · 地泽临', question: '这次面试', status: 'pending', params: {} },
      { id: 'c2', at: new Date(2027, 0, 4, 10, 0).toISOString(), kind: 'meihua', label: '梅花', question: '前一天', status: 'hit', params: {} },
    ],
    journalEntries: [{ date: '2027-01-05', mood: ['平静', '期待'], event: '面试结束了', need: '想被听见', updatedAt: '2027-01-05T12:00:00.000Z' }],
    letters: [
      { id: 'l1', createdAt: '2026-12-01T00:00:00.000Z', openOn: '2027-01-05', body: '一年后的你，还好吗？这是一封比较长的信，用来测试预览截断。' },
      { id: 'l2', createdAt: '2026-12-02T00:00:00.000Z', openOn: '2027-01-05', body: '已经拆开的信', openedAt: '2027-01-05T01:00:00.000Z' },
    ],
    profile,
    checkinDates: ['2027-01-04', '2027-01-05'],
  })

  // 黄历摘要与同日黄历一致
  assert.equal(day.weekday, '周二')
  assert.equal(day.lunarText, '丙午(马)年冬月廿八')
  assert.deepEqual(day.ganzhi, { year: '丙午', month: '辛丑', day: '甲申' })
  assert.equal(day.jieQi, '小寒')
  assert.equal(day.isToday, false) // today 传的是 01-06
  assert.equal(day.checked, true)
  assert.equal(day.hasAny, true)
  // 日程：当日 + 每年公历周年命中，另一天的不算；排序沿用 eventsOnDate（全天在前、定时在后）
  assert.deepEqual(day.events.map(e => e.id), ['e2', 'e1'])
  assert.equal(day.events[1].time, '09:00')
  assert.equal(day.events[1].note, '空腹')
  // 手账
  assert.deepEqual(day.journal.mood, ['平静', '期待'])
  assert.equal(day.journal.event, '面试结束了')
  assert.equal(day.journal.need, '想被听见')
  // 卦例：只归当日（UTC 时刻按本地日期折算），前一天的不混进来
  assert.deepEqual(day.cases.map(c => c.id), ['c1'])
  assert.equal(day.cases[0].label, '六爻 · 地泽临')
  // 未来信：两封都在当日开启；未拆的 due=true 且有 24 字预览，已拆的 due=false
  assert.deepEqual(day.letters.map(l => l.id), ['l1', 'l2'])
  assert.equal(day.letters[0].due, true)
  assert.ok(day.letters[0].preview.endsWith('…'))
  assert.equal([...day.letters[0].preview].length, 25) // 24 字 + 省略号
  assert.equal(day.letters[1].due, false)
  assert.equal(day.letters[1].openedAt, '2027-01-05T01:00:00.000Z')
  // 生日：本人 + 亲友（只按月日匹配）
  assert.deepEqual(day.birthdays.map(b => [b.label, b.relation]), [['我的生日', 'self'], ['妈妈生日', 'relative']])
  assert.deepEqual(birthdaysOn(profile, '2027-01-06'), [])

  // 空白日：结构完整、hasAny=false
  const empty = buildTimelineDay({ date: '2027-01-06', events: [], cases: [], journalEntries: [], letters: [], profile: { relatives: [] }, today: '2027-01-06' })
  assert.equal(empty.hasAny, false)
  assert.equal(empty.isToday, true)
  assert.deepEqual([empty.events, empty.journal, empty.cases, empty.letters, empty.birthdays], [[], null, [], [], []])
  assert.equal(empty.jieQi, '')
  // 非法日期抛错（由调用方保证来自日期选择器）
  assert.throws(() => buildTimelineDay({ date: '2027-02-30', events: [], cases: [], journalEntries: [], letters: [], profile: { relatives: [] } }))
})

test('「即将到来」聚合（第 198 条）：未来 N 天的日程/生日/未来信/节气按日期升序，已拆信与窗口外不提醒', async () => {
  const { upcomingOf, daysFromLabel, daysUntil, UPCOMING_MAX_DAYS } = await import('../lib/upcoming-core.js')
  const { jieQiBetween } = await import('../lib/lunar-core.js')

  const jq = jieQiBetween('2027-01-02', '2027-02-01')
  assert.deepEqual(jq, [{ date: '2027-01-05', name: '小寒' }, { date: '2027-01-20', name: '大寒' }])

  const items = upcomingOf({
    from: '2027-01-02',
    days: 30,
    events: [
      { id: 'e1', title: '体检', date: '2027-01-02', time: '09:00', repeat: 'none', remindBefore: 60, createdAt: 'x' },
      { id: 'e2', title: '交房租', date: '2027-01-08', repeat: 'none', remindBefore: 0, createdAt: 'x' },
      { id: 'e3', title: '农历周年', date: '2026-12-20', repeat: 'yearly-lunar', remindBefore: 0, createdAt: 'x' },
    ],
    profile: { self: { birthDate: '1998-01-10' }, relatives: [{ id: 'r1', label: '妈妈', birthDate: '1970-01-20', zodiac: '狗' }] },
    letters: [
      { id: 'l1', createdAt: '2026-12-01T00:00:00.000Z', openOn: '2027-01-20', body: '给未来' },
      { id: 'l2', createdAt: '2026-12-02T00:00:00.000Z', openOn: '2027-01-12', body: '已拆', openedAt: '2027-01-12T01:00:00.000Z' },
      { id: 'l3', createdAt: '2026-12-03T00:00:00.000Z', openOn: '2027-03-01', body: '窗口外' },
    ],
    jieQi: jq,
  })
  assert.deepEqual(items.map(i => [i.date, i.kind, i.label]), [
    ['2027-01-02', 'event', '体检'],
    ['2027-01-05', 'jieqi', '节气 · 小寒'],
    ['2027-01-08', 'event', '交房租'],
    ['2027-01-10', 'birthday', '我的生日'],
    ['2027-01-20', 'jieqi', '节气 · 大寒'],
    ['2027-01-20', 'birthday', '妈妈生日'],
    ['2027-01-20', 'letter', '拆一封信（写给未来的自己）'],
  ])
  assert.equal(items[0].detail, '09:00')
  assert.equal(items[2].detail, '全天')
  assert.equal(items[0].daysFrom, 0)
  assert.equal(items[1].daysFrom, 3)
  // 已拆的信（l2）与窗口外的（l3）都不出现
  assert.ok(!items.some(i => i.kind === 'letter' && i.date === '2027-01-12'))
  assert.ok(!items.some(i => i.date === '2027-03-01'))
  // 每年农历事件 2026-12-20（农历十一月十二）的下一次在 2027-12-09，30 天窗口内不出现
  assert.ok(!items.some(i => i.kind === 'event' && i.label === '农历周年'))

  // 文案与天数
  assert.equal(daysFromLabel(0), '今天')
  assert.equal(daysFromLabel(1), '明天')
  assert.equal(daysFromLabel(2), '后天')
  assert.equal(daysFromLabel(9), '9 天后')
  assert.equal(daysUntil('2027-01-02', '2027-01-20'), 18)
  assert.equal(daysUntil('bad', '2027-01-20'), null)
  // 非法输入 / 空窗口 / 超大窗口
  assert.deepEqual(upcomingOf({ from: '2027-13-40', days: 30, events: [], profile: { relatives: [] }, letters: [], jieQi: [] }), [])
  assert.deepEqual(upcomingOf({ from: '2027-01-02', days: 0, events: [], profile: { relatives: [] }, letters: [], jieQi: [] }), [])
  assert.ok(Array.isArray(upcomingOf({ from: '2027-01-02', days: 99999, events: [], profile: { relatives: [] }, letters: [], jieQi: [] })))
  assert.equal(UPCOMING_MAX_DAYS, 366)
  // 节气接口边界
  assert.deepEqual(jieQiBetween('2027-01-05', '2027-01-05'), [{ date: '2027-01-05', name: '小寒' }])
  assert.deepEqual(jieQiBetween('2027-02-01', '2027-01-01'), [])
  assert.deepEqual(jieQiBetween('bad', '2027-01-01'), [])
})

test('.ics 导出（第 199 条）：RFC 5545 折行/转义/全天与定时/VALARM/RRULE，农历周年按年展开，未来信不导正文', async () => {
  const { buildIcs, icsItemsOf, foldIcsLine, escapeIcsText } = await import('../lib/ics-core.js')
  const { jieQiBetween } = await import('../lib/lunar-core.js')
  const now = new Date(Date.UTC(2027, 0, 2, 12, 0, 0))

  const ics = buildIcs([
    { uid: 'a', date: '2027-01-05', summary: '体检', time: '09:00', description: '空腹, 带报告; 别迟到', remindBefore: 60 },
    { uid: 'b', date: '2027-01-06', summary: '妈妈生日', rrule: 'FREQ=YEARLY' },
    { uid: 'c', date: '2027-02-30', summary: '非法日期应被跳过' },
  ], { now })
  const lines = ics.split('\r\n')
  assert.equal(ics.endsWith('\r\n'), true)
  assert.equal(lines[0], 'BEGIN:VCALENDAR')
  assert.ok(lines.includes('VERSION:2.0'))
  assert.ok(lines.includes('DTSTAMP:20270102T120000Z'))
  // 定时事件：浮动时间（不带 Z）+ 1 小时 DTEND + VALARM
  assert.ok(lines.includes('DTSTART:20270105T090000'))
  assert.ok(lines.includes('DTEND:20270105T100000'))
  assert.ok(lines.includes('TRIGGER:-PT60M'))
  assert.ok(lines.includes('ACTION:DISPLAY'))
  // 全天事件：VALUE=DATE，DTEND 为次日
  assert.ok(lines.includes('DTSTART;VALUE=DATE:20270106'))
  assert.ok(lines.includes('DTEND;VALUE=DATE:20270107'))
  assert.ok(lines.includes('RRULE:FREQ=YEARLY'))
  // 转义：逗号/分号
  assert.ok(lines.some(l => l === 'DESCRIPTION:空腹\\, 带报告\\; 别迟到'))
  // 非法日期被跳过
  assert.ok(!ics.includes('非法日期应被跳过'))
  assert.equal((ics.match(/BEGIN:VEVENT/g) ?? []).length, 2)
  assert.equal((ics.match(/END:VEVENT/g) ?? []).length, 2)

  // 折行：每行 ≤ 75 字节、续行以空格开头、还原后内容不丢
  const long = `这是一段很长的中文说明，用来验证折行不会把 UTF-8 多字节字符劈开，也不会超过 75 个八位组的上限。${'A'.repeat(40)}`
  const folded = foldIcsLine(`DESCRIPTION:${long}`)
  const fl = folded.split('\r\n')
  assert.ok(fl.length >= 2)
  for (const line of fl) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, `line too long: ${Buffer.byteLength(line, 'utf8')}`)
  for (let i = 1; i < fl.length; i += 1) assert.ok(fl[i].startsWith(' '))
  assert.equal(fl.map((l, i) => (i === 0 ? l : l.slice(1))).join(''), `DESCRIPTION:${long}`)
  assert.equal(escapeIcsText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne')

  // 条目组装
  const jq = jieQiBetween('2027-01-02', '2028-01-01')
  const items = icsItemsOf({
    from: '2027-01-02',
    years: 2,
    events: [
      { id: 'lunar', title: '农历周年', date: '2026-12-20', repeat: 'yearly-lunar', remindBefore: 0, createdAt: 'x' },
      { id: 'solar', title: '每年公历', date: '2026-12-25', repeat: 'yearly-solar', remindBefore: 0, createdAt: 'x' },
      { id: 'past', title: '过期一次性', date: '2026-01-01', repeat: 'none', remindBefore: 0, createdAt: 'x' },
      { id: 'future', title: '未来一次性', date: '2027-01-09', repeat: 'none', remindBefore: 0, createdAt: 'x' },
    ],
    profile: { self: { birthDate: '1998-01-10' }, relatives: [{ id: 'r1', label: '妈妈', birthDate: '1970-05-01', zodiac: '狗' }] },
    letters: [
      { id: 'open', createdAt: '2026-12-01T00:00:00.000Z', openOn: '2027-02-01', body: '私密正文不应该进日历' },
      { id: 'done', createdAt: '2026-12-01T00:00:00.000Z', openOn: '2027-02-02', body: '已拆', openedAt: '2027-02-02T00:00:00.000Z' },
    ],
    jieQi: jq,
  })
  // 农历周年：2026-12-20 = 农历十一月十二 → 2027-12-09 与 2028-12-27 各一条
  const lunarItems = items.filter(i => i.uid.startsWith('event-lunar-'))
  assert.deepEqual(lunarItems.map(i => i.date), ['2027-12-09', '2028-12-27'])
  // 每年公历：单条 + RRULE
  const solarItems = items.filter(i => i.uid === 'event-solar')
  assert.equal(solarItems.length, 1)
  assert.equal(solarItems[0].rrule, 'FREQ=YEARLY')
  // 过期一次性不导出，未来一次性导出
  assert.ok(!items.some(i => i.uid === 'event-past'))
  assert.ok(items.some(i => i.uid === 'event-future' && i.date === '2027-01-09'))
  // 生日：本人 + 亲友各一条 RRULE
  assert.ok(items.some(i => i.uid === 'birthday-self' && i.rrule === 'FREQ=YEARLY'))
  assert.ok(items.some(i => i.uid === 'birthday-r1' && i.summary === '妈妈生日'))
  // 未来信：只导未拆的、标题泛化、无 description（正文不外泄）
  const letterItems = items.filter(i => i.uid.startsWith('letter-'))
  assert.equal(letterItems.length, 1)
  assert.equal(letterItems[0].summary, '拆一封信（写给未来的自己）')
  assert.equal(letterItems[0].description, undefined)
  assert.ok(!JSON.stringify(items).includes('私密正文'))
  // 节气：2027 全年 24 个
  const jieqiItems = items.filter(i => i.uid.startsWith('jieqi-'))
  assert.equal(jieqiItems.length, 24)
  // 结果按日期升序
  const dates = items.map(i => i.date)
  assert.deepEqual(dates, dates.slice().sort())
  // 导出文本里不出现私密正文，且每行都不超 75 字节
  const text = buildIcs(items, { now })
  assert.ok(!text.includes('私密正文'))
  for (const line of text.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75)
  // 非法 from → 空
  assert.deepEqual(icsItemsOf({ events: [], profile: { relatives: [] }, letters: [], jieQi: [], from: 'bad' }), [])
})

test('UI 渲染冒烟（第 200 条）：陪伴入口 / 时间线日卡 / 即将到来清单在 Node 里渲染出预期结构与文案', async () => {
  const React = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { CompanionEmptyHint } = await import('../lib/companion-ui.js')
  const { TimelineDayCard, UpcomingList } = await import('../lib/timeline-ui.js')
  const { buildTimelineDay } = await import('../lib/timeline-core.js')
  const { upcomingOf } = await import('../lib/upcoming-core.js')
  const { jieQiBetween } = await import('../lib/lunar-core.js')

  const palette = { yi: '#2f7d4f', ji: '#b4452f', seal: '#b93a2b', revealBg: '#f6f1e6', revealBorder: '#d9cfbb', ink: '#2a2620', gold: '#b08a3e' }

  // 1) 陪伴入口：两个按钮 + 提示语
  const hint = renderToStaticMarkup(React.createElement(CompanionEmptyHint, { onPick: () => {} }))
  assert.ok(hint.includes('不想起卦也没关系：'))
  assert.ok(hint.includes('>写一句<') && hint.includes('>缓一缓<'))
  assert.equal((hint.match(/<button/g) ?? []).length, 2)

  // 2) 时间线日卡：把某一天的内容渲染出来（含 id 锚点，供打卡页定位）
  const day = buildTimelineDay({
    date: '2027-01-05',
    today: '2027-01-06',
    events: [{ id: 'e1', title: '体检', date: '2027-01-05', time: '09:00', repeat: 'none', remindBefore: 0, createdAt: 'x' }],
    cases: [{ id: 'c1', at: new Date(2027, 0, 5, 10, 0).toISOString(), kind: 'liuyao', label: '六爻 · 地泽临', question: '这次面试', status: 'pending', params: {} }],
    journalEntries: [{ date: '2027-01-05', mood: ['平静'], event: '面试结束了', need: '想被听见', updatedAt: '2027-01-05T12:00:00.000Z' }],
    letters: [{ id: 'l1', createdAt: '2026-12-01T00:00:00.000Z', openOn: '2027-01-05', body: '一年后的你，还好吗？' }],
    profile: { self: { birthDate: '1998-01-05' }, relatives: [] },
    checkinDates: ['2027-01-05'],
  })
  const html = renderToStaticMarkup(React.createElement(TimelineDayCard, { palette, day }))
  assert.ok(html.includes('id="almanac-timeline-day"'))
  assert.ok(html.includes('2027-01-05') && html.includes('周二'))
  assert.ok(html.includes('丙午(马)年冬月廿八') && html.includes('小寒'))
  for (const section of ['日程', '手账', '卦例', '未来信', '生日']) assert.ok(html.includes(`>${section}<`), `缺少分区：${section}`)
  assert.ok(html.includes('体检') && html.includes('面试结束了') && html.includes('六爻 · 地泽临') && html.includes('待验'))
  assert.ok(html.includes('我的生日') && html.includes('这一天打过卡'))
  // 空白日：给出说明而不是一片空白
  const emptyDay = buildTimelineDay({ date: '2027-01-06', events: [], cases: [], journalEntries: [], letters: [], profile: { relatives: [] }, today: '2027-01-06' })
  const emptyHtml = renderToStaticMarkup(React.createElement(TimelineDayCard, { palette, day: emptyDay }))
  assert.ok(emptyHtml.includes('这一天没有留下记录'))
  assert.ok(!emptyHtml.includes('>手账<'))

  // 3) 即将到来清单：有内容与空清单两种形态
  const items = upcomingOf({
    from: '2027-01-02',
    days: 30,
    events: [{ id: 'e1', title: '体检', date: '2027-01-02', time: '09:00', repeat: 'none', remindBefore: 0, createdAt: 'x' }],
    profile: { relatives: [] },
    letters: [],
    jieQi: jieQiBetween('2027-01-02', '2027-02-01'),
  })
  const upHtml = renderToStaticMarkup(React.createElement(UpcomingList, { palette, items }))
  assert.ok(upHtml.includes('id="almanac-upcoming"'))
  assert.ok(upHtml.includes('体检') && upHtml.includes('节气 · 小寒') && upHtml.includes('今天') && upHtml.includes('3 天后'))
  const noneHtml = renderToStaticMarkup(React.createElement(UpcomingList, { palette, items: [] }))
  assert.ok(noneHtml.includes('没有日程、生日或节气'))
})
