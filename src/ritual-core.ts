/**
 * 仪式感内容核心（0.20.0）：节气/节日问候卡、月度小结、年度信、灵签分享文案。
 *
 * 纯函数、不碰 DOM / localStorage / 网络：客户端渲染与单测共用同一份。
 * 所有文案只基于本机打卡历史、黄历事实（节气/节日/民俗）与内置古语池生成，
 * 不做"伪个性化"预言、不杜撰古语出处、不带吉凶断言。
 */
import type { AlmanacDay, FortuneSign } from './types.js'
import { dailyQuote } from './quotes.js'
import { dayOccasionOf } from './lunar-core.js'
import { yearSummary, type YearRun } from './checkin-core.js'
import { journalMoodStats, type JournalEntry } from './journal-core.js'

// —— 节气 / 节日问候卡 ——

export interface GreetingCard {
  /** 卡片类型：节气 / 主节日 / 民俗小记 */
  kind: 'jieqi' | 'festival' | 'folk'
  /** 眉题，如「节气问候 · 冬至」 */
  heading: string
  /** 主标题（节气名 / 节日名） */
  title: string
  /** 问候正文（一两句） */
  body: string
  /** 可直接复制/分享的完整文本 */
  shareText: string
}

/** 二十四节气问候语（自写文案，取季节特征与日常叮嘱，不涉及吉凶）。 */
const JIEQI_GREETINGS: Readonly<Record<string, string>> = {
  立春: '东风解冻，万物起始。新一年的节气从今天开始，愿你也有个轻快的开头。',
  雨水: '天气回暖，降水渐多。乍暖还寒，出门记得带伞。',
  惊蛰: '春雷始鸣，蛰虫初醒。适合把搁置的小事翻出来做一点。',
  春分: '昼夜均分，寒暑相平。愿你今天也张弛有度。',
  清明: '气清景明，慎终追远。出门走走，也别忘了给想念的人留一点时间。',
  谷雨: '雨生百谷，春将收尾。喝杯新茶，把春天收好。',
  立夏: '万物繁茂，夏日开场。愿你胃口好、精神足。',
  小满: '麦粒渐满，未至大满。留一点余地，刚刚好。',
  芒种: '有芒之谷可种，忙而不茫。记得补水，别太赶。',
  夏至: '白昼最长的一天。慢一点，吃碗面，把夏天过开。',
  小暑: '暑气渐盛。少贪凉，多喝水。',
  大暑: '一年里最热的时候。午间少出门，心静自然凉。',
  立秋: '暑气未消，秋意已起。贴秋膘可以，别太急。',
  处暑: '暑气至此而止。早晚渐凉，记得添件薄衣。',
  白露: '露凝而白，秋意渐浓。早出晚归的人，带件外套。',
  秋分: '昼夜再度均分。收一收心神，也收一收晒秋的心情。',
  寒露: '露水更凉，秋深了。添衣、泡脚、吃碗热汤。',
  霜降: '初霜将落，秋天最后一个节气。记得看看落叶。',
  立冬: '冬之始。吃顿热乎的，给自己添点暖意。',
  小雪: '天气渐冷，降水成雪。围炉煮茶，慢慢过冬。',
  大雪: '雪盛时节。宜早睡，宜热汤，宜等一场雪。',
  冬至: '白昼最短，夜最长。北方饺子南方汤圆，记得吃顿热乎的。',
  小寒: '寒意渐深。注意保暖，也别忘活动手脚。',
  大寒: '一年最后一个节气。熬过最冷的时候，春天就不远了。',
}

/** 常见节日问候语（自写文案，取通行习俗，不做吉凶判断）。 */
const FESTIVAL_GREETINGS: Readonly<Record<string, string>> = {
  元旦: '新年第一天。愿你新岁清欢，事事有回响。',
  春节: '新春伊始，万象更新。愿你这一年平安顺遂，心里有光。',
  元宵节: '灯火映月，汤圆甜糯。愿你人月两团圆。',
  清明节: '气清景明，慎终追远。出门踏青，也别忘了给想念的人留一点时间。',
  劳动节: '劳动节快乐。忙了这么久，也该好好歇一歇。',
  端午节: '粽叶飘香，龙舟竞渡。记得吃个粽子，愿夏日安康。',
  七夕节: '星河清浅，佳期如梦。愿你有爱可依，也自在如风。',
  中秋节: '月圆人团圆。愿你身边有人共赏，心里有处安放。',
  国庆节: '山河锦绣，国泰民安。愿你假期从容，出行平安。',
  重阳节: '登高望远，敬老思亲。记得给家里打个电话。',
  腊八节: '腊八粥暖，年味渐起。喝碗热粥，慢慢等过年。',
  除夕: '辞旧迎新，灯火可亲。愿你旧岁无憾，新年可期。',
}

function shareOf(heading: string, body: string, almanac: AlmanacDay): string {
  return `【${heading}】\n${body}\n（${almanac.date} · 来自 dsh-almanac 黄历）`
}

/**
 * 生成当天的问候卡：优先级 节气 → 主节日 → 民俗节日。
 * 普通日子返回 null（不硬造问候，避免每天都是"仪式感"）。
 */
export function greetingCardOf(almanac: AlmanacDay): GreetingCard | null {
  if (almanac.jieQi !== '') {
    const name = almanac.jieQi
    const body = JIEQI_GREETINGS[name] ?? `今日${name}，顺时而行，愿你安好。`
    return { kind: 'jieqi', heading: `节气问候 · ${name}`, title: name, body, shareText: shareOf(`节气问候 · ${name}`, body, almanac) }
  }
  const mainFestivals = almanac.festivals ?? []
  if (mainFestivals.length > 0) {
    // 优先挑有专属问候语的节日；同一天多个节日按输出顺序取第一个匹配
    const curated = mainFestivals.find(name => FESTIVAL_GREETINGS[name] !== undefined)
    const name = curated ?? mainFestivals[0]!
    const body = FESTIVAL_GREETINGS[name] ?? `今日${name}，愿你今天顺遂舒心。`
    return { kind: 'festival', heading: `节日问候 · ${name}`, title: name, body, shareText: shareOf(`节日问候 · ${name}`, body, almanac) }
  }
  const folk = almanac.folkFestivals ?? []
  if (folk.length > 0) {
    const item = folk[0]!
    const body = `今日${item.name}：${item.custom}。`
    return { kind: 'folk', heading: `民俗小记 · ${item.name}`, title: item.name, body, shareText: shareOf(`民俗小记 · ${item.name}`, body, almanac) }
  }
  const otherFestivals = almanac.otherFestivals ?? []
  if (otherFestivals.length > 0) {
    const curated = otherFestivals.find(name => FESTIVAL_GREETINGS[name] !== undefined)
    const name = curated ?? otherFestivals[0]!
    const body = FESTIVAL_GREETINGS[name] ?? `今日${name}，愿你今天顺遂舒心。`
    return { kind: 'festival', heading: `节日问候 · ${name}`, title: name, body, shareText: shareOf(`节日问候 · ${name}`, body, almanac) }
  }
  return null
}

// —— 月度小结 ——

export interface MonthSummary {
  year: number
  month: number
  /** 本月打卡天数 */
  total: number
  /** 本月总天数（28-31） */
  daysInMonth: number
  /** 打卡率（0-100 整数） */
  rate: number
  /** 本月内最长连续打卡区间 */
  longestRun: YearRun | null
  first: string | null
  last: string | null
  /** 本月全部打卡日期（升序） */
  dates: string[]
  /** 打卡日恰逢节气 */
  jieQi: { date: string; name: string }[]
  /** 打卡日恰逢节日 */
  festivals: { date: string; name: string }[]
  /** 本月最后一天（或最近打卡日）的古语 */
  quote: { text: string; source: string }
}

/**
 * 汇总某年某月（month 1-12）的打卡记录与节令相遇。
 * 只认合法 YYYY-MM-DD 且落在该月的日期；非法/重复项忽略。
 */
export function monthSummary(history: readonly string[], year: number, month: number): MonthSummary {
  const mm = String(month).padStart(2, '0')
  const prefix = `${String(year).padStart(4, '0')}-${mm}-`
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const dates = [...new Set(
    history.filter(day => day.startsWith(prefix) && /^\d{4}-\d{2}-\d{2}$/.test(day)),
  )].sort()
  let longestRun: YearRun | null = null
  let runStart = ''
  let runDays = 0
  let prevTime = 0
  const jieQi: { date: string; name: string }[] = []
  const festivals: { date: string; name: string }[] = []
  for (const day of dates) {
    const time = Date.parse(`${day}T00:00:00Z`)
    if (runDays > 0 && time - prevTime === 86400000) runDays += 1
    else { runStart = day; runDays = 1 }
    prevTime = time
    if (longestRun === null || runDays > longestRun.days) longestRun = { start: runStart, end: day, days: runDays }
    const occasion = dayOccasionOf(day)
    if (occasion.jieQi !== '') jieQi.push({ date: day, name: occasion.jieQi })
    if (occasion.festivals.length > 0) festivals.push({ date: day, name: occasion.festivals.join('、') })
  }
  const lastDay = `${String(year).padStart(4, '0')}-${mm}-${String(daysInMonth).padStart(2, '0')}`
  return {
    year,
    month,
    total: dates.length,
    daysInMonth,
    rate: Math.round((dates.length / daysInMonth) * 100),
    longestRun,
    first: dates[0] ?? null,
    last: dates[dates.length - 1] ?? null,
    dates,
    jieQi,
    festivals,
    quote: dailyQuote(dates[dates.length - 1] ?? lastDay),
  }
}

/** 把月度小结拼成可复制的分享文本。 */
export function monthSummaryText(summary: MonthSummary): string {
  const lines: string[] = [`${summary.year} 年 ${summary.month} 月 · 月度小结`]
  if (summary.total === 0) {
    lines.push(`这个月还没有打卡记录（共 ${summary.daysInMonth} 天），下个月随时可以开始。`)
  } else {
    const md = (date: string): string => date.slice(5).replace('-', '/')
    lines.push(`本月打卡 ${summary.total} 天 / ${summary.daysInMonth} 天（${summary.rate}%）。`)
    if (summary.longestRun !== null && summary.longestRun.days > 1) {
      lines.push(`最长连续 ${summary.longestRun.days} 天（${md(summary.longestRun.start)}–${md(summary.longestRun.end)}）。`)
    }
    if (summary.jieQi.length > 0) {
      lines.push(`与节气相遇：${summary.jieQi.map(item => `${item.name} ${md(item.date)}`).join('、')}。`)
    }
    if (summary.festivals.length > 0) {
      lines.push(`与节日相遇：${summary.festivals.map(item => `${item.name} ${md(item.date)}`).join('、')}。`)
    }
    lines.push(summary.total >= 20
      ? '这个月几乎天天都翻开了黄历，节奏很稳。'
      : summary.total >= 10
        ? '这个月你常来看看，挺好。'
        : `这个月你留下了 ${summary.total} 个日子，都算数。`)
  }
  lines.push(`「${summary.quote.text}」—— ${summary.quote.source}`)
  lines.push('—— 来自 dsh-almanac 黄历 · 记录在本机')
  return lines.join('\n')
}

// —— 年度信 ——

export interface YearLetter {
  year: number
  salutation: string
  paragraphs: string[]
  quote: { text: string; source: string }
  /** 可复制的整封信 */
  text: string
}

/**
 * 生成年度信：只基于本机打卡历史、节令相遇与当年最后一天的古语，确定性生成。
 * 没打卡也有一封短信，不责怪、不硬凑数据。
 */
export function yearLetter(history: readonly string[], year: number, journalEntries?: readonly JournalEntry[]): YearLetter {
  const summary = yearSummary(history, year)
  const quote = dailyQuote(`${year}-12-31`)
  const salutation = `${year} 年的你：`
  const paragraphs: string[] = []
  if (summary.total === 0) {
    paragraphs.push('这一年，你还没有在黄历里留下打卡。')
    paragraphs.push('没关系，日子不是靠打卡才算数。')
    paragraphs.push('新的一年，如果偶尔想起，随时可以回来翻一页。')
  } else {
    const md = (date: string): string => date.slice(5).replace('-', '/')
    paragraphs.push(`${year} 年，你在黄历里留下了 ${summary.total} 天的足迹。`)
    if (summary.longestRun !== null && summary.longestRun.days > 1) {
      paragraphs.push(`最长的一次，你连续 ${summary.longestRun.days} 天翻开它（${md(summary.longestRun.start)}–${md(summary.longestRun.end)}）。`)
    }
    // 来得最多的月份（并列取最早）
    let topMonth = 0
    let topCount = 0
    summary.months.forEach((count, index) => {
      if (count > topCount) { topCount = count; topMonth = index + 1 }
    })
    if (topCount > 0) paragraphs.push(`你来得最多的是 ${topMonth} 月，一共 ${topCount} 天。`)
    const jieQi: string[] = []
    const festivals: string[] = []
    for (const date of summary.dates) {
      const occasion = dayOccasionOf(date)
      if (occasion.jieQi !== '') jieQi.push(occasion.jieQi)
      if (occasion.festivals.length > 0) festivals.push(occasion.festivals.join('、'))
    }
    if (jieQi.length > 0) {
      paragraphs.push(`你在 ${[...new Set(jieQi)].join('、')} 这些节气里也来打过卡——日子和节令，就这样对上了。`)
    }
    if (festivals.length > 0) {
      paragraphs.push(`还赶上了 ${[...new Set(festivals)].join('、')}。`)
    }
    paragraphs.push(`第一次是 ${summary.first}，最近一次是 ${summary.last}。`)
    paragraphs.push('愿你在新的一年里，仍有余暇抬头看看天时，也记得照顾自己。')
  }
  // 手账摘录（0.43.0 候选）：不传 journalEntries（或当年无手账）时不追加任何段落，输出与旧版逐字一致。
  const yJournal = (journalEntries ?? [])
    .filter(entry => typeof entry.date === 'string' && entry.date.startsWith(`${String(year).padStart(4, '0')}-`))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
  if (yJournal.length > 0) {
    const stats = journalMoodStats(yJournal)
    const moodText = stats.topMoods.length > 0
      ? `出现得最多的心情是${stats.topMoods.map(t => `「${t.mood}」${t.count} 次`).join('、')}。` // 每种心情都只是被记下，不评好坏
      : ''
    paragraphs.push(`除了打卡，这一年你还有 ${stats.totalDays} 天在手账里写下了自己的心情或想说的话。${moodText}它们没有对错，都是那一年真实的你。`)
    // 摘三处代表（最早的一篇、中间的一篇、最近的一篇，去重），原文短摘不改写，让用户看见自己怎么走过来
    const written = yJournal.filter(entry => entry.event !== '')
    const picks: JournalEntry[] = []
    for (const candidate of [written[0], written[Math.floor(written.length / 2)], written[written.length - 1]]) {
      if (candidate !== undefined && !picks.some(p => p.date === candidate.date)) picks.push(candidate)
    }
    if (picks.length > 0) {
      const snippets = picks.map(entry => {
        const body = entry.event.length > 36 ? `${entry.event.slice(0, 36)}…` : entry.event
        return `${entry.date.slice(5).replace('-', '月')}日写过「${body}」`
      })
      paragraphs.push(`有些句子也许你还记得：${snippets.join('；')}。当时觉得难挨的时刻，你一天一天走过来了。`)
    }
  }

  const text = [
    salutation,
    ...paragraphs,
    `「${quote.text}」—— ${quote.source}`,
    '—— 来自 dsh-almanac 黄历 · 记录在本机',
  ].join('\n')
  return { year, salutation, paragraphs, quote, text }
}

// —— 每日一签分享文案 ——

/**
 * 观音灵签分享文案（0.20.0）：签号/等级/签题/签诗/象辞/浅释/所问 + 娱乐免责声明。
 * 不改写签文、不补断语；分项断语太长不放进分享文本。
 */
export function lingqianShareText(sign: FortuneSign, question?: string): string {
  const lines: string[] = []
  lines.push(`【观音灵签 · 第 ${sign.number} 签】${sign.level !== '' ? ` ${sign.level}` : ''}`)
  lines.push(`签题：${sign.title}`)
  lines.push('签诗：')
  for (const line of sign.poem) lines.push(`　${line}`)
  if (sign.xiang !== '') lines.push(`象曰：${sign.xiang}`)
  if (sign.gloss !== '') lines.push(`浅释：${sign.gloss}`)
  if (typeof question === 'string' && question.trim() !== '') lines.push(`所问：${question.trim()}`)
  lines.push('—— 抽自 dsh-almanac 黄历 · 灵签仅供娱乐，不构成决策依据')
  return lines.join('\n')
}
