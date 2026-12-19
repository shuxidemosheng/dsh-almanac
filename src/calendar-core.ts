/**
 * 日历事件核心（0.18.0）：类型、校验与"某天是否发生 / 下一次发生"计算。
 *
 * 纯逻辑，不碰 fs / DOM：服务端（calendar-store 持久化 + RPC）与客户端
 * （月历标记、当日日程、提醒轮询）共用这一份实现，保证两边对"哪天有日程"口径一致。
 *
 * 农历周年（yearly-lunar）口径：按农历月/日匹配；闰月默认按本月计（闰六月初一命中六月初一），
 * 0.31.0 起每条农历事件可选 `lunarLeap: 'skip'` 跳过闰月不提醒；公历周年（yearly-solar）按
 * MM-DD 匹配，2 月 29 日只在闰年出现。
 */
import { resolveSolar } from './lunar-core.js'

export type CalendarRepeat = 'none' | 'yearly-solar' | 'yearly-lunar'

/** 农历周年遇到闰月时的规则：same = 按本月计（默认，闰月也提醒）；skip = 跳过闰月不提醒。 */
export type LunarLeapMode = 'same' | 'skip'

export const LUNAR_LEAP_MODES: readonly LunarLeapMode[] = ['same', 'skip']

export const CALENDAR_REPEATS: readonly CalendarRepeat[] = ['none', 'yearly-solar', 'yearly-lunar']

/** 提醒提前量（分钟）的常用档位；存储允许 0..MAX_REMIND_BEFORE 的任意整数。 */
export const REMIND_PRESETS = [0, 10, 60, 1440] as const
export const MAX_REMIND_BEFORE = 10080
export const MAX_EVENTS = 500
export const MAX_TITLE_LENGTH = 80
export const MAX_NOTE_LENGTH = 500

/** 一条日历事件（服务端存储形状）。 */
export interface CalendarEvent {
  id: string
  title: string
  /** 公历基准日期 YYYY-MM-DD；yearly-lunar 时用它换算农历月日 */
  date: string
  /** 可选时刻 HH:mm；缺省 = 全天（提醒按当天 09:00 计） */
  time?: string
  repeat: CalendarRepeat
  /** 农历周年遇闰月：缺省/'same' = 按本月计（闰月也提醒）；'skip' = 闰月跳过不提醒（仅 yearly-lunar 有意义） */
  lunarLeap?: LunarLeapMode
  /** 提前提醒分钟数（0 = 准时） */
  remindBefore: number
  note?: string
  createdAt: string
}

/** 新建事件时客户端/调用方传入的形状（无 id / createdAt）。 */
export interface CalendarEventInput {
  title: string
  date: string
  time?: string
  repeat?: CalendarRepeat
  lunarLeap?: LunarLeapMode
  remindBefore?: number
  note?: string
}

export interface CalendarEventInputNormalized {
  title: string
  date: string
  time?: string
  repeat: CalendarRepeat
  lunarLeap?: LunarLeapMode
  remindBefore: number
  note?: string
}

export type ValidationResult =
  | { ok: true; value: CalendarEventInputNormalized }
  | { ok: false; message: string }

/** 修改已有事件时传入的补丁（0.19.0）：未出现的字段保持原值；time/note 传空串或 null 表示清除。 */
export interface CalendarEventPatch {
  title?: string
  date?: string
  time?: string | null
  repeat?: CalendarRepeat
  /** 传 'same' 或 null 表示改回按本月；传 'skip' 表示闰月跳过 */
  lunarLeap?: LunarLeapMode | null
  remindBefore?: number
  note?: string | null
}

/** 农历月日（闰月折算为同月，month 1-12；isLeap 标记该日是否落在闰月）。 */
export interface LunarMonthDay {
  month: number
  day: number
  monthText: string
  dayText: string
  isLeap: boolean
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** 严格校验 YYYY-MM-DD（Date.UTC 会把 2026-13-40 滚动成合法日期，必须回读比对）。 */
export function isValidYmd(text: string): boolean {
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return false
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text
}

/** 严格校验 HH:mm（00-23:00-59）。 */
export function isValidHm(text: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text)
}

/** 校验并规范化新建事件的输入；失败返回可读中文原因。 */
export function normalizeEventInput(raw: unknown): ValidationResult {
  if (typeof raw !== 'object' || raw === null) return { ok: false, message: '日程数据格式不正确' }
  const record = raw as Record<string, unknown>
  const title = typeof record.title === 'string' ? record.title.trim() : ''
  if (title === '') return { ok: false, message: '请填写日程标题' }
  if (title.length > MAX_TITLE_LENGTH) return { ok: false, message: `标题最多 ${MAX_TITLE_LENGTH} 个字` }
  const date = typeof record.date === 'string' ? record.date.trim() : ''
  if (!isValidYmd(date)) return { ok: false, message: '日期格式应为 YYYY-MM-DD' }

  let time: string | undefined
  if (record.time !== undefined && record.time !== null && record.time !== '') {
    if (typeof record.time !== 'string' || !isValidHm(record.time.trim())) {
      return { ok: false, message: '时间格式应为 HH:mm（24 小时制）' }
    }
    time = record.time.trim()
  }

  const repeat = record.repeat === undefined ? 'none' : record.repeat
  if (typeof repeat !== 'string' || !CALENDAR_REPEATS.includes(repeat as CalendarRepeat)) {
    return { ok: false, message: '重复方式不支持' }
  }

  // 闰月规则：仅 yearly-lunar 有意义；'same' 与缺省等价（不落盘），只存 'skip'
  let lunarLeap: LunarLeapMode | undefined
  if (repeat === 'yearly-lunar' && record.lunarLeap !== undefined && record.lunarLeap !== null && record.lunarLeap !== '') {
    if (record.lunarLeap !== 'same' && record.lunarLeap !== 'skip') {
      return { ok: false, message: '闰月规则不支持（应为 same 或 skip）' }
    }
    if (record.lunarLeap === 'skip') lunarLeap = 'skip'
  }

  let remindBefore = 0
  if (record.remindBefore !== undefined && record.remindBefore !== null) {
    if (typeof record.remindBefore !== 'number' || !Number.isInteger(record.remindBefore)
      || record.remindBefore < 0 || record.remindBefore > MAX_REMIND_BEFORE) {
      return { ok: false, message: `提前提醒分钟数应为 0-${MAX_REMIND_BEFORE} 的整数` }
    }
    remindBefore = record.remindBefore
  }

  let note: string | undefined
  if (record.note !== undefined && record.note !== null) {
    if (typeof record.note !== 'string') return { ok: false, message: '备注格式不正确' }
    const trimmed = record.note.trim()
    if (trimmed.length > MAX_NOTE_LENGTH) return { ok: false, message: `备注最多 ${MAX_NOTE_LENGTH} 个字` }
    if (trimmed !== '') note = trimmed
  }

  return {
    ok: true,
    value: {
      title,
      date,
      ...(time !== undefined ? { time } : {}),
      repeat: repeat as CalendarRepeat,
      ...(lunarLeap !== undefined ? { lunarLeap } : {}),
      remindBefore,
      ...(note !== undefined ? { note } : {}),
    },
  }
}

/** 把磁盘上的记录规范化成 CalendarEvent；损坏/缺字段的记录返回 null（跳过，不拖垮列表）。 */
export function normalizeStoredEvent(raw: unknown): CalendarEvent | null {
  if (typeof raw !== 'object' || raw === null) return null
  const record = raw as Record<string, unknown>
  if (typeof record.id !== 'string' || record.id.trim() === '') return null
  const parsed = normalizeEventInput(record)
  if (!parsed.ok) return null
  return {
    id: record.id,
    ...parsed.value,
    createdAt: typeof record.createdAt === 'string' && record.createdAt !== '' ? record.createdAt : new Date(0).toISOString(),
  }
}

/**
 * 把补丁合并到已有事件上并校验（0.19.0）。
 * - 补丁里没有出现的字段保持原值
 * - time / note 传 null 或空串表示清除该字段（变成全天 / 无备注）
 * - 至少要出现一个可改字段，否则报错
 */
export function applyEventPatch(existing: CalendarEvent, patch: unknown): ValidationResult {
  if (typeof patch !== 'object' || patch === null || Array.isArray(patch)) {
    return { ok: false, message: '修改内容格式不正确' }
  }
  const record = patch as Record<string, unknown>
  const keys = ['title', 'date', 'time', 'repeat', 'lunarLeap', 'remindBefore', 'note'] as const
  if (!keys.some(key => record[key] !== undefined)) {
    return { ok: false, message: '没有需要修改的字段（可改 title/date/time/repeat/lunarLeap/remindBefore/note）' }
  }
  const merged: Record<string, unknown> = {
    title: record.title !== undefined ? record.title : existing.title,
    date: record.date !== undefined ? record.date : existing.date,
    repeat: record.repeat !== undefined ? record.repeat : existing.repeat,
    remindBefore: record.remindBefore !== undefined ? record.remindBefore : existing.remindBefore,
  }
  if (record.lunarLeap !== undefined) {
    // 传 'same' / null / '' 都表示改回按本月（normalizeEventInput 会忽略并清除）
    if (record.lunarLeap !== null && record.lunarLeap !== '') merged.lunarLeap = record.lunarLeap
  } else if (existing.lunarLeap !== undefined) {
    merged.lunarLeap = existing.lunarLeap
  }
  if (record.time !== undefined) {
    if (record.time !== null && record.time !== '') merged.time = record.time
  } else if (existing.time !== undefined) {
    merged.time = existing.time
  }
  if (record.note !== undefined) {
    if (record.note !== null && record.note !== '') merged.note = record.note
  } else if (existing.note !== undefined) {
    merged.note = existing.note
  }
  return normalizeEventInput(merged)
}

/** 重复方式的中文短标签。 */
export function repeatLabel(repeat: CalendarRepeat): string {
  return repeat === 'yearly-solar' ? '每年公历' : repeat === 'yearly-lunar' ? '每年农历' : '不重复'
}

/** 闰月规则中文短标签。 */
export function lunarLeapLabel(mode: LunarLeapMode | undefined): string {
  return mode === 'skip' ? '闰月跳过' : '闰月按本月'
}

/** 一条事件的中文摘要（工具消息与 render 共用）。 */
export function describeCalendarEvent(event: CalendarEvent): string {
  const when = event.time !== undefined ? `${event.date} ${event.time}` : `${event.date} 全天`
  const parts = [when, event.title]
  if (event.repeat !== 'none') {
    let repeatText = repeatLabel(event.repeat)
    if (event.repeat === 'yearly-lunar') {
      const md = lunarMonthDayOf(event.date)
      repeatText += `（农历${md.monthText}月${md.dayText}${event.lunarLeap === 'skip' ? '，闰月跳过' : ''}）`
    }
    parts.push(repeatText)
  }
  parts.push(event.remindBefore > 0 ? `提前 ${event.remindBefore} 分钟提醒` : '准时提醒')
  if (event.note !== undefined) parts.push(`备注：${event.note}`)
  return parts.join(' · ')
}

// 农历月日缓存：提醒轮询（每 30s）会对未来 400 天逐日换算，缓存后只算一次；
// 超过 1200 条（约 3 年）整体清空，避免常驻内存无限增长。
const lunarCache = new Map<string, LunarMonthDay>()

/** 公历日期 → 农历月日（闰月折算为同月；isLeap 标记闰月）。 */
export function lunarMonthDayOf(date: string): LunarMonthDay {
  const cached = lunarCache.get(date)
  if (cached !== undefined) return cached
  const solar = resolveSolar(date, 'date')
  const lunar = solar.getLunar()
  const rawMonth = Number(lunar.getMonth())
  const value: LunarMonthDay = {
    month: Math.abs(rawMonth),
    day: Number(lunar.getDay()),
    monthText: String(lunar.getMonthInChinese()),
    dayText: String(lunar.getDayInChinese()),
    isLeap: rawMonth < 0,
  }
  if (lunarCache.size >= 1200) lunarCache.clear()
  lunarCache.set(date, value)
  return value
}

/** 由年月日偏移 n 天得到 YYYY-MM-DD（UTC 计算，避开时区/夏令时）。 */
function ymdPlusDays(year: number, month: number, day: number, delta: number): string {
  const d = new Date(Date.UTC(year, month - 1, day + delta))
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`
}

/** 把 Date 的本地日期转成 YYYY-MM-DD。 */
export function ymdOfLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** 该事件在指定公历日期是否发生。 */
export function eventOccursOn(event: CalendarEvent, date: string): boolean {
  if (event.repeat === 'none') return event.date === date
  // 重复事件只从基准日期当天起算，不会倒推到基准日之前。
  if (date < event.date) return false
  if (event.repeat === 'yearly-solar') return date.slice(5) === event.date.slice(5)
  const base = lunarMonthDayOf(event.date)
  const target = lunarMonthDayOf(date)
  if (base.month !== target.month || base.day !== target.day) return false
  // 0.31.0：农历事件可选跳过闰月（闰月当月不提醒/不计发生）
  if (event.lunarLeap === 'skip' && target.isLeap) return false
  return true
}

/**
 * 日程列表筛选（0.31.0）：关键词匹配标题/备注（忽略大小写与首尾空白），
 * 日期筛选按「该日是否发生」（含公历/农历周年与闰月跳过规则）；空/非法日期不参与日期过滤。
 */
export function matchesCalendarFilter(event: CalendarEvent, filter: { keyword?: string; date?: string }): boolean {
  const keyword = (filter.keyword ?? '').trim().toLowerCase()
  if (keyword !== '') {
    const haystack = `${event.title}\n${event.note ?? ''}`.toLowerCase()
    if (!haystack.includes(keyword)) return false
  }
  const date = (filter.date ?? '').trim()
  if (date !== '' && isValidYmd(date) && !eventOccursOn(event, date)) return false
  return true
}

/** 某天发生的事件（全天在前，其余按时间升序）。 */
export function eventsOnDate(events: readonly CalendarEvent[], date: string): CalendarEvent[] {
  return events
    .filter(event => eventOccursOn(event, date))
    .slice()
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title))
}

/** 某天某事件的发生时刻（本地时间）；全天事件按当天 09:00 计。 */
export function occurrenceDateTime(event: CalendarEvent, date: string): Date {
  const parts = date.split('-')
  const year = Number(parts[0])
  const month = Number(parts[1])
  const day = Number(parts[2])
  const time = event.time ?? '09:00'
  const hm = time.split(':')
  return new Date(year, month - 1, day, Number(hm[0]), Number(hm[1]), 0, 0)
}

/**
 * 事件在 now 之后（含 now）的下一次发生时刻；找不到返回 null。
 * - none：一次性事件，已过则 null
 * - yearly-solar：从今年起往后找 3 年（覆盖 2 月 29 日）
 * - yearly-lunar：从今天起逐日向后找最多 400 天，按农历月日匹配
 * 提醒判定时调用方传入 now - grace，可覆盖刚过去几分钟内的事件。
 */
export function nextOccurrence(event: CalendarEvent, now: Date): Date | null {
  const nowMs = now.getTime()
  if (event.repeat === 'none') {
    const occurrence = occurrenceDateTime(event, event.date)
    return occurrence.getTime() >= nowMs ? occurrence : null
  }
  if (event.repeat === 'yearly-solar') {
    const monthDay = event.date.slice(5)
    for (let offset = 0; offset <= 3; offset++) {
      const year = now.getFullYear() + offset
      const candidate = `${year}-${monthDay}`
      if (!isValidYmd(candidate)) continue // 2 月 29 日：平年跳过
      if (candidate < event.date) continue
      const occurrence = occurrenceDateTime(event, candidate)
      if (occurrence.getTime() >= nowMs) return occurrence
    }
    return null
  }
  // yearly-lunar：逐日搜索（最多 400 天，足够跨过一个农历年）
  const base = lunarMonthDayOf(event.date)
  const today = ymdOfLocalDate(now)
  const todayParts = today.split('-')
  for (let offset = 0; offset <= 400; offset++) {
    const date = ymdPlusDays(Number(todayParts[0]), Number(todayParts[1]), Number(todayParts[2]), offset)
    if (date < event.date) continue
    const md = lunarMonthDayOf(date)
    if (md.month !== base.month || md.day !== base.day) continue
    if (event.lunarLeap === 'skip' && md.isLeap) continue
    const occurrence = occurrenceDateTime(event, date)
    if (occurrence.getTime() >= nowMs) return occurrence
  }
  return null
}
