/**
 * 「即将到来」聚合（0.46.0 P0-2）。
 *
 * 输入：日程事件 + 我的档案（本人/亲友生日）+ 未来信 + 节气表，输出未来 N 天内按日期升序的待办式清单。
 * 纯函数（不读文件、不碰 DOM、不联网），由客户端在日程页顶部渲染，也直接可单测。
 *
 * 与 timeline-core 的分工：timeline-core 回答「某一天发生了什么」（回看），
 * 本模块回答「接下来要发生什么」（前瞻）。两者共用 day-math 与 birthdaysOn，避免各算各的。
 */
import { eventsOnDate, type CalendarEvent } from './calendar-core.js'
import type { FutureLetter } from './journal-core.js'
import type { MyProfile } from './my-almanac-core.js'
import { addDaysYmd, daysBetweenYmd, isValidYmdText } from './day-math.js'
import { birthdaysOn } from './timeline-core.js'

export type UpcomingKind = 'jieqi' | 'birthday' | 'letter' | 'event'

export interface UpcomingItem {
  /** YYYY-MM-DD */
  date: string
  /** 距 from 的天数（0 = 当天） */
  daysFrom: number
  kind: UpcomingKind
  label: string
  /** 补充说明（日程的「09:00 / 全天」、生日关系、信的开启说明等） */
  detail?: string
}

export interface UpcomingInput {
  /** 窗口起点 YYYY-MM-DD（含） */
  from: string
  /** 窗口天数（含 from 当天），1..366 */
  days: number
  events: readonly CalendarEvent[]
  profile: MyProfile
  letters: readonly FutureLetter[]
  /** 由 lunar-core 的 jieQiBetween 预先算好的节气表（避免本模块再依赖 lunar-javascript） */
  jieQi: readonly { date: string; name: string }[]
}

export const UPCOMING_MAX_DAYS = 366
/** 单次返回的条目上限：超过就说明窗口太长，截断由调用方决定怎么提示。 */
export const UPCOMING_MAX_ITEMS = 60

/** 同日内的展示次序：节气 → 生日 → 未来信 → 日程（日程再按时刻）。 */
const KIND_RANK: Record<UpcomingKind, number> = { jieqi: 0, birthday: 1, letter: 2, event: 3 }

/**
 * 未来 N 天的待办式清单。
 * 非法 from 或 days < 1 返回空数组；结果按「日期 → 类型 → 标签」稳定排序，最多 UPCOMING_MAX_ITEMS 条。
 */
export function upcomingOf(input: UpcomingInput): UpcomingItem[] {
  if (!isValidYmdText(input.from)) return []
  const days = Math.max(0, Math.min(UPCOMING_MAX_DAYS, Math.floor(input.days)))
  if (days < 1) return []
  const out: UpcomingItem[] = []
  const letterDates = new Set(input.letters.filter(l => l.openedAt === undefined).map(l => l.openOn))
  const jieQiByDate = new Map<string, string>()
  for (const term of input.jieQi) {
    if (jieQiByDate.has(term.date)) jieQiByDate.set(term.date, `${jieQiByDate.get(term.date)}、${term.name}`)
    else jieQiByDate.set(term.date, term.name)
  }
  for (let offset = 0; offset < days; offset += 1) {
    const date = addDaysYmd(input.from, offset)
    const term = jieQiByDate.get(date)
    if (term !== undefined) {
      out.push({ date, daysFrom: offset, kind: 'jieqi', label: `节气 · ${term}` })
    }
    for (const birthday of birthdaysOn(input.profile, date)) {
      out.push({ date, daysFrom: offset, kind: 'birthday', label: birthday.label })
    }
    if (letterDates.has(date)) {
      out.push({ date, daysFrom: offset, kind: 'letter', label: '拆一封信（写给未来的自己）' })
    }
    for (const event of eventsOnDate(input.events, date)) {
      out.push({
        date,
        daysFrom: offset,
        kind: 'event',
        label: event.title,
        detail: event.time === undefined ? '全天' : event.time,
      })
    }
  }
  out.sort((a, b) => (
    a.date.localeCompare(b.date)
    || KIND_RANK[a.kind] - KIND_RANK[b.kind]
    || (a.detail ?? '').localeCompare(b.detail ?? '')
    || a.label.localeCompare(b.label)
  ))
  return out.slice(0, UPCOMING_MAX_ITEMS)
}

/** 条目距今天数的中文说法（UI 与测试共用，避免各写一套）。 */
export function daysFromLabel(daysFrom: number): string {
  if (daysFrom <= 0) return '今天'
  if (daysFrom === 1) return '明天'
  if (daysFrom === 2) return '后天'
  return `${daysFrom} 天后`
}

/** 距离某日期还有几天（负数=已过）。非法输入返回 null。 */
export function daysUntil(from: string, target: string): number | null {
  if (!isValidYmdText(from) || !isValidYmdText(target)) return null
  return daysBetweenYmd(from, target)
}
