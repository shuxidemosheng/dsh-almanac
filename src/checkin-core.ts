/**
 * 打卡核心逻辑（0.4.0）：纯函数、不碰 DOM/localStorage——宿主与客户端都可复用，
 * 单测直接打这里。
 *
 * 状态语义：
 * - lastCheckIn：最后一次打卡的日期（YYYY-MM-DD）
 * - streak / bestStreak：最后一次打卡时的连续天数 / 历史最长连续
 * - zodiac：用户生肖（可选，用于运势冲煞联动；记在本机）
 *
 * 展示口径：effectiveStreak——最后打卡日是"今天或昨天"时 streak 算连续中，
 * 否则连续已断（显示 0，bestStreak 仍保留）。
 */

export interface CheckInState {
  /** 最后一次打卡日期（YYYY-MM-DD），null = 从未打卡 */
  lastCheckIn: string | null
  /** 最后一次打卡时的连续天数 */
  streak: number
  /** 历史最长连续 */
  bestStreak: number
  /** 用户生肖（可选） */
  zodiac?: string
  /**
   * 打卡日期历史（0.15.0）：升序 YYYY-MM-DD、去重，只保留最近 MAX_CHECKIN_HISTORY 条。
   * 旧版存档没有该字段，loadCheckIn 会用 lastCheckIn 回填一条。
   */
  history: string[]
}

/** 历史最多保留的天数（约一年，足够月历回看与月度小结）。 */
export const MAX_CHECKIN_HISTORY = 400

/** 空状态。 */
export const CHECKIN_DEFAULT: CheckInState = { lastCheckIn: null, streak: 0, bestStreak: 0, history: [] }

/**
 * 规范化打卡历史：只收合法 YYYY-MM-DD，去重升序，截到最近 MAX_CHECKIN_HISTORY 条。
 * 若最后打卡日不在列表里（旧存档回填 / 数据被手改），补进去——它一定是打过卡的。
 */
function normalizeHistory(raw: unknown, lastCheckIn: string | null): string[] {
  const set = new Set<string>()
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item !== 'string') continue
      try {
        parseYmd(item)
        set.add(item)
      } catch { /* 非法日期直接丢弃 */ }
    }
  }
  if (lastCheckIn !== null) {
    try {
      parseYmd(lastCheckIn)
      set.add(lastCheckIn)
    } catch { /* lastCheckIn 非法时不入历史 */ }
  }
  return [...set].sort().slice(-MAX_CHECKIN_HISTORY)
}

/**
 * 从 localStorage 原文安全恢复状态：null/损坏 JSON/字段类型不对都回退默认，
 * 绝不抛错（打卡是娱乐功能，坏数据不能拖垮卡片）。
 */
export function loadCheckIn(raw: string | null): CheckInState {
  if (raw === null) return { ...CHECKIN_DEFAULT, history: [] }
  try {
    const parsed = JSON.parse(raw) as Partial<CheckInState>
    const lastCheckIn = typeof parsed.lastCheckIn === 'string' && parsed.lastCheckIn !== '' ? parsed.lastCheckIn : null
    return {
      lastCheckIn,
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) && parsed.streak >= 0
        ? Math.floor(parsed.streak)
        : 0,
      bestStreak: typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak) && parsed.bestStreak >= 0
        ? Math.floor(parsed.bestStreak)
        : 0,
      ...(typeof parsed.zodiac === 'string' && parsed.zodiac !== '' ? { zodiac: parsed.zodiac } : {}),
      history: normalizeHistory(parsed.history, lastCheckIn),
    }
  } catch {
    return { ...CHECKIN_DEFAULT, history: [] }
  }
}

/** 把 YYYY-MM-DD 解析成 UTC 日期对象（打卡日期只做日历运算，不含时区语义）。 */
function parseYmd(text: string): Date {
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) throw new Error('invalid date "' + text + '", expected YYYY-MM-DD')
  const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  // Date.UTC 会把 2026-13-40 这类越界值滚动成合法日期，必须回读比对才算真正校验。
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== text) {
    throw new Error('invalid date "' + text + '"')
  }
  return d
}

/** YYYY-MM-DD 的前一天。 */
export function yesterdayOf(today: string): string {
  const d = parseYmd(today)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/**
 * 打卡一天：同日重复打卡幂等（返回同一引用）；昨天打过则 streak+1，
 * 否则从 1 重新开始；bestStreak 取历史最大。history 追加当天并保留最近 400 条。
 */
export function applyCheckIn(state: CheckInState, today: string): CheckInState {
  if (state.lastCheckIn === today) return state
  // 旧状态可能没有 history：用 lastCheckIn 作为历史起点，避免丢上一次打卡记录。
  const base = state.history ?? (state.lastCheckIn !== null ? [state.lastCheckIn] : [])
  const consecutive = state.lastCheckIn !== null && state.lastCheckIn === yesterdayOf(today)
  const streak = consecutive ? state.streak + 1 : 1
  return {
    lastCheckIn: today,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    ...(state.zodiac !== undefined ? { zodiac: state.zodiac } : {}),
    history: normalizeHistory([...base, today], today),
  }
}

/** 某年某月（month 1-12）的打卡天数。 */
export function checkInsInMonth(history: readonly string[], year: number, month: number): number {
  const prefix = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-`
  let count = 0
  for (const day of history) {
    if (day.startsWith(prefix)) count++
  }
  return count
}

/** 累计打卡天数（历史条数；兼容无 history 的旧状态）。 */
export function totalCheckIns(state: CheckInState): number {
  if (Array.isArray(state.history)) return state.history.length
  return state.lastCheckIn !== null ? 1 : 0
}

// —— 年度回顾（0.16.0）：纯统计，不依赖 DOM / 历法库 ——

/** 一段连续打卡区间。 */
export interface YearRun {
  start: string
  end: string
  days: number
}

/** 年度回顾统计（只基于本机 history；更早未保留的日期无法统计）。 */
export interface YearSummary {
  year: number
  total: number
  /** 12 个月各自的打卡天数（下标 0 = 1 月） */
  months: number[]
  /** 该年最长连续打卡区间；没有记录时为 null */
  longestRun: YearRun | null
  /** 该年最早 / 最近一次打卡（YYYY-MM-DD） */
  first: string | null
  last: string | null
  /** 该年全部打卡日期（升序），供上层做节气/节日相遇统计 */
  dates: string[]
}

/**
 * 汇总某一年的打卡记录：总天数、12 个月分布、最长连续区间、最早/最近日期。
 * 只认 YYYY-MM-DD 且落在该年的日期；非法/重复项忽略。
 */
export function yearSummary(history: readonly string[], year: number): YearSummary {
  const prefix = `${String(year).padStart(4, '0')}-`
  const dates = [...new Set(
    history.filter(day => day.startsWith(prefix) && /^\d{4}-\d{2}-\d{2}$/.test(day)),
  )].sort()
  const months = new Array<number>(12).fill(0)
  let longestRun: YearRun | null = null
  let runStart = ''
  let runDays = 0
  let prevTime = 0
  for (const day of dates) {
    const monthIndex = Number(day.slice(5, 7)) - 1
    if (monthIndex >= 0 && monthIndex < 12) months[monthIndex] += 1
    const time = Date.parse(`${day}T00:00:00Z`)
    if (runDays > 0 && time - prevTime === 86400000) {
      runDays += 1
    } else {
      runStart = day
      runDays = 1
    }
    prevTime = time
    if (longestRun === null || runDays > longestRun.days) {
      longestRun = { start: runStart, end: day, days: runDays }
    }
  }
  return {
    year,
    total: dates.length,
    months,
    longestRun,
    first: dates[0] ?? null,
    last: dates[dates.length - 1] ?? null,
    dates,
  }
}

/**
 * 展示口径的"当前连续"：最后打卡日是今天或昨天 → streak（昨天打过说明连续还在，
 * 今天打卡会 +1）；再往前 → 已断签，返回 0。bestStreak 由调用方单独展示。
 */
export function effectiveStreak(state: CheckInState, today: string): number {
  if (state.lastCheckIn === null) return 0
  if (state.lastCheckIn === today || state.lastCheckIn === yesterdayOf(today)) return state.streak
  return 0
}

// —— 连续打卡里程碑彩蛋（0.4.0） ——

export interface CheckInMilestone {
  /** 里程碑天数 */
  days: number
  /** 彩蛋标题，如 "七日不辍" */
  label: string
  /** 彩蛋引文（真实公版古语，不杜撰） */
  quote: string
  /** 引文出处 */
  source: string
}

/** 真实公版引文表：7/30/100 天各一条；key 为天数。 */
const MILESTONES: Readonly<Record<number, CheckInMilestone>> = {
  7: { days: 7, label: '七日不辍', quote: '锲而不舍，金石可镂', source: '荀子·劝学' },
  30: { days: 30, label: '卅日不辍', quote: '三十而立', source: '论语·为政' },
  100: { days: 100, label: '百日不辍', quote: '百尺竿头，更进一步', source: '景德传灯录' },
}

/** 连续打卡到达里程碑时的彩蛋；非里程碑天数返回 undefined。 */
export function milestoneFor(streak: number): CheckInMilestone | undefined {
  return MILESTONES[streak]
}
