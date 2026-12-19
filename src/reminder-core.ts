/**
 * 日程提醒纯逻辑（0.30.0）：服务端后台调度与客户端兜底共用，不依赖 DOM / Node API。
 *
 * 口径：
 * - 提醒时刻 = 发生时刻 - remindBefore 分钟；全天事件按当天 09:00 计（见 calendar-core）；
 * - 宽限 10 分钟内算准点，超过宽限标「补提醒」；回看最多 24 小时（应用关过/挂起后补一次）；
 * - 去重键：`eventId|YYYY-MM-DD|time`（同一事件同一次发生只提醒一次）；
 * - 逐次推进游标（最多 10 次）覆盖长时间挂起后的最近一次发生（跨天/每日/每年）。
 */
import { nextOccurrence, ymdOfLocalDate, type CalendarEvent } from './calendar-core.js'

export const REMINDER_GRACE_MS = 10 * 60 * 1000
export const REMINDER_LOOKBACK_MS = 24 * 60 * 60 * 1000
export const REMINDER_KEEP_KEYS = 200

export interface ReminderFire {
  /** 去重键：eventId|ymd|time */
  key: string
  eventId: string
  title: string
  /** 发生时刻（提醒时刻 = occurrence - remindBefore） */
  occurrence: Date
  remindAt: number
  /** 是否超过宽限窗才弹出（补提醒） */
  late: boolean
  /** 展示文案，如「补提醒 · 2026-12-20 09:00 · 体检（提前 1 小时提醒）」 */
  text: string
}

/** 提前提醒分钟数 → 文案（准时 / 提前 N 分钟 / N 小时 / N 天）。 */
export function formatRemindBefore(minutes: number): string {
  if (minutes <= 0) return '准时'
  if (minutes % 1440 === 0) return `提前 ${minutes / 1440} 天`
  if (minutes % 60 === 0) return `提前 ${minutes / 60} 小时`
  return `提前 ${minutes} 分钟`
}

/** 找 [since, now] 内最晚一次"提醒时刻已到"的发生（逐次推进游标，避免漏掉最近一次）。 */
export function latestDueOccurrence(event: CalendarEvent, since: Date, now: Date): Date | null {
  const nowMs = now.getTime()
  const remindBeforeMs = event.remindBefore * 60_000
  const occurrenceLimit = nowMs + remindBeforeMs
  let cursor = since
  let due: Date | null = null
  for (let i = 0; i < 10; i++) {
    const occurrence = nextOccurrence(event, cursor)
    if (occurrence === null || occurrence.getTime() > occurrenceLimit) break
    const remindAt = occurrence.getTime() - remindBeforeMs
    if (remindAt <= nowMs && remindAt >= since.getTime() - 1000) due = occurrence
    cursor = new Date(occurrence.getTime() + 1000)
  }
  return due
}

/** 计算本轮检查的起点：最近 10 分钟宽限 ∪ 上次检查以来；最多回看 24 小时。 */
export function computeSinceMs(nowMs: number, lastCheckMs: number | null): number {
  let sinceMs = nowMs - REMINDER_GRACE_MS
  if (lastCheckMs !== null && Number.isFinite(lastCheckMs)) sinceMs = Math.min(sinceMs, lastCheckMs)
  return Math.max(sinceMs, nowMs - REMINDER_LOOKBACK_MS)
}

/** 本轮到点且尚未提醒过的发生列表，同时返回更新后的 notified 表。 */
export function collectDueReminders(
  events: readonly CalendarEvent[],
  options: { sinceMs: number; nowMs: number; notified: Readonly<Record<string, boolean>> },
): { fires: ReminderFire[]; notified: Record<string, boolean> } {
  const since = new Date(options.sinceMs)
  const now = new Date(options.nowMs)
  const notified: Record<string, boolean> = { ...options.notified }
  const fires: ReminderFire[] = []
  for (const event of events) {
    const occurrence = latestDueOccurrence(event, since, now)
    if (occurrence === null) continue
    const remindAt = occurrence.getTime() - event.remindBefore * 60_000
    const key = `${event.id}|${ymdOfLocalDate(occurrence)}|${event.time ?? 'allday'}`
    if (notified[key] === true) continue
    notified[key] = true
    const late = options.nowMs - remindAt > REMINDER_GRACE_MS
    const when = event.time ?? '全天'
    fires.push({
      key,
      eventId: event.id,
      title: event.title,
      occurrence,
      remindAt,
      late,
      text: `${late ? '补提醒 · ' : ''}${ymdOfLocalDate(occurrence)} ${when} · ${event.title}`
        + `${event.remindBefore > 0 ? `（${formatRemindBefore(event.remindBefore)}提醒）` : ''}`,
    })
  }
  return { fires, notified }
}

/** 只保留最近 keep 条去重键（对象属性顺序即插入顺序；超过时丢弃最旧）。 */
export function trimNotified(notified: Readonly<Record<string, boolean>>, keep: number = REMINDER_KEEP_KEYS): Record<string, boolean> {
  const keys = Object.keys(notified)
  if (keys.length <= keep) return { ...notified }
  const trimmed: Record<string, boolean> = {}
  for (const key of keys.slice(keys.length - keep)) trimmed[key] = true
  return trimmed
}
