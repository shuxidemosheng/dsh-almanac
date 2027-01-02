/**
 * 统一「人的时间线」聚合层（0.46.0 P0-1）。
 *
 * 背景：插件此前把人的数据分散在四个地方——日程（almanac-calendar.json）、
 * 档案（almanac-profile.json）、卦例（almanac-cases.json）、手账与未来信（almanac-journal.json），
 * 打卡历史还只在浏览器 localStorage 里。五份数据互不引用，用户没有任何「某一天我发生了什么」的入口。
 *
 * 本模块是**只读的纯聚合函数**（不碰文件、不碰 DOM、不碰网络）：
 * 输入四份数据 + 打卡日期集合 + 一个日期，输出该日的统一视图。
 * 刻意不新建存储文件、不做数据迁移、不写回任何一份原数据——所以：
 *   1. 不产生数据副本，也就不会出现「两份数据不一致」；
 *   2. 客户端直接用它聚合（日历/卦例/手账/档案的 store 都在渲染进程内存里），不需要新 RPC，
 *      也就不用等宿主重启；
 *   3. 手账内容只经这个纯函数流向界面，**不会**被注册成任何模型工具（隐私纪律不变）。
 *
 * 纪律：空数据日也返回完整结构（`hasAny: false`），由 UI 决定怎么提示，不在 core 里拼文案。
 */
import type { CalendarEvent } from './calendar-core.js'
import { eventsOnDate } from './calendar-core.js'
import type { CaseStatus, DivinationCase } from './case-types.js'
import type { FutureLetter, JournalEntry } from './journal-core.js'
import type { MyProfile } from './my-almanac-core.js'
import { buildAlmanac } from './lunar-core.js'
import { localDateOfIso } from './day-math.js'

/** 某日的日程条目（含重复事件的当日命中）。 */
export interface TimelineEventItem {
  id: string
  title: string
  /** HH:mm；缺省 = 全天 */
  time?: string
  repeat: CalendarEvent['repeat']
  note?: string
}

/** 某日的手账（最多一条，按 date 唯一）。 */
export interface TimelineJournalItem {
  mood: string[]
  event: string
  need?: string
  updatedAt: string
}

/** 某日的卦例（只带摘要，不带盘面）。 */
export interface TimelineCaseItem {
  id: string
  kind: DivinationCase['kind']
  label: string
  question: string
  direction?: string
  status: CaseStatus
  note?: string
  tags?: string[]
}

/** 某日开启的未来信（正文只给截断预览）。 */
export interface TimelineLetterItem {
  id: string
  openOn: string
  /** 已拆时间；未拆为 undefined */
  openedAt?: string
  /** 到日期且未拆 = 该拆了 */
  due: boolean
  /** 正文前 24 字预览（截断补「…」）；正文为空时为空串 */
  preview: string
}

/** 某日的生日提醒（本人或亲友，按公历月日匹配）。 */
export interface TimelineBirthdayItem {
  label: string
  relation: 'self' | 'relative'
}

/** 某一天的统一视图。 */
export interface TimelineDay {
  date: string
  /** 如「周五」 */
  weekday: string
  /** 如「丙午(马)年十月廿一」 */
  lunarText: string
  ganzhi: { year: string; month: string; day: string }
  /** 当日节气名；无则空串 */
  jieQi: string
  /** 传统节日 / 其他节日（黄历同日历） */
  festivals: string[]
  isToday: boolean
  /** 当天是否打过卡（来自 localStorage 打卡历史） */
  checked: boolean
  events: TimelineEventItem[]
  journal: TimelineJournalItem | null
  cases: TimelineCaseItem[]
  letters: TimelineLetterItem[]
  birthdays: TimelineBirthdayItem[]
  /** 是否有任何「属于人」的记录（日程/手账/卦例/信/生日/打卡）；黄历本身不算 */
  hasAny: boolean
}

export interface TimelineDayInput {
  /** 目标日期 YYYY-MM-DD（非法日期会抛错，由调用方保证来自日期选择器） */
  date: string
  events: readonly CalendarEvent[]
  cases: readonly DivinationCase[]
  journalEntries: readonly JournalEntry[]
  letters: readonly FutureLetter[]
  profile: MyProfile
  /** 打卡日期集合（localStorage 里 history 数组） */
  checkinDates?: readonly string[]
  /** 今日 YYYY-MM-DD，用于 isToday 与「该拆信了」判定；缺省按 date 自身算 */
  today?: string
}

/** 正文截断预览（按码点切，避免把代理对劈开）。 */
function previewOf(body: string, max = 24): string {
  const chars = [...body.trim()]
  if (chars.length === 0) return ''
  return chars.length <= max ? chars.join('') : `${chars.slice(0, max).join('')}…`
}

/** 公历月日（MM-DD）是否命中某人的生日。 */
function isBirthdayOn(birthDate: string | undefined, date: string): boolean {
  if (birthDate === undefined || birthDate.length < 10) return false
  return birthDate.slice(5, 10) === date.slice(5, 10)
}

/**
 * 某一天过生日的人：本人 + 亲友（按公历月日匹配，与档案里只存公历生日一致）。
 * 空档案 / 没有填生日的亲友返回空数组。
 */
export function birthdaysOn(profile: MyProfile, date: string): TimelineBirthdayItem[] {
  const out: TimelineBirthdayItem[] = []
  if (profile.self !== undefined && isBirthdayOn(profile.self.birthDate, date)) {
    out.push({ label: '我的生日', relation: 'self' })
  }
  for (const relative of profile.relatives) {
    if (isBirthdayOn(relative.birthDate, date)) {
      out.push({ label: `${relative.label}生日`, relation: 'relative' })
    }
  }
  return out
}

/** 某一天的统一视图（纯函数，不读文件、不写任何东西）。 */
export function buildTimelineDay(input: TimelineDayInput): TimelineDay {
  const { date } = input
  const today = input.today ?? date
  const almanac = buildAlmanac(date)

  const events: TimelineEventItem[] = eventsOnDate(input.events, date).map(event => ({
    id: event.id,
    title: event.title,
    ...(event.time !== undefined ? { time: event.time } : {}),
    repeat: event.repeat,
    ...(event.note !== undefined ? { note: event.note } : {}),
  }))

  const entry = input.journalEntries.find(item => item.date === date)
  const journal: TimelineJournalItem | null = entry === undefined
    ? null
    : {
      mood: [...entry.mood],
      event: entry.event,
      ...(entry.need !== undefined ? { need: entry.need } : {}),
      updatedAt: entry.updatedAt,
    }

  // 卦例按创建时刻折算成本地日期后归日；同一天内按时刻升序
  const cases: TimelineCaseItem[] = input.cases
    .filter(item => localDateOfIso(item.at) === date)
    .slice()
    .sort((a, b) => a.at.localeCompare(b.at))
    .map(item => ({
      id: item.id,
      kind: item.kind,
      label: item.label,
      question: item.question,
      ...(item.direction !== undefined ? { direction: item.direction } : {}),
      status: item.status,
      ...(item.note !== undefined ? { note: item.note } : {}),
      ...(item.tags !== undefined ? { tags: [...item.tags] } : {}),
    }))

  const letters: TimelineLetterItem[] = input.letters
    .filter(letter => letter.openOn === date)
    .slice()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map(letter => ({
      id: letter.id,
      openOn: letter.openOn,
      ...(letter.openedAt !== undefined ? { openedAt: letter.openedAt } : {}),
      due: letter.openedAt === undefined && date <= today,
      preview: previewOf(letter.body),
    }))

  const birthdays = birthdaysOn(input.profile, date)
  const checked = (input.checkinDates ?? []).includes(date)

  return {
    date,
    weekday: almanac.weekday,
    lunarText: almanac.lunarText,
    ganzhi: { ...almanac.ganzhi },
    jieQi: almanac.jieQi,
    festivals: [...almanac.festivals, ...almanac.otherFestivals],
    isToday: date === today,
    checked,
    events,
    journal,
    cases,
    letters,
    birthdays,
    hasAny: checked || events.length > 0 || journal !== null || cases.length > 0 || letters.length > 0 || birthdays.length > 0,
  }
}
