/**
 * .ics（iCalendar，RFC 5545）生成（0.46.0 P0-2）。
 *
 * 目的：让「农历生日 / 节气 / 择好的吉日 / 未来信开启日」能进用户手机与电脑的系统日历。
 * 刻意做成**纯本地文件导出**（下载一个 .ics，用户自己导入），不发任何网络请求、不做日历订阅地址，
 * 所以「零网络」承诺不变。
 *
 * 实现要点（都按 RFC 5545 的硬要求，不是可选项）：
 * 1. 行尾 CRLF；每行不超过 75 个**八位组**（UTF-8 字节），超长按码点切分并折行（续行以单个空格开头）。
 *    中文一个字 3 字节，按字符数切会在字节数上超标，所以按字节累加。
 * 2. TEXT 类型转义：反斜杠、分号、逗号、换行。
 * 3. 全天事件用 `DTSTART;VALUE=DATE:YYYYMMDD`，DTEND 为次日（RFC 要求 DATE 类型 DTEND 不含当天）。
 * 4. 带时刻的事件用**浮动时间**（不带 Z、不带 TZID）：按导入设备本地时区解释，正好符合「本地日历」的预期。
 * 5. 提醒用 VALARM（TRIGGER 为相对 DTSTART 的负偏移），用户导入后在系统日历里照常响。
 * 6. 公历周年用 `RRULE:FREQ=YEARLY` 一条搞定；**农历周年 RRULE 表达不了**，所以展开成未来 N 年的单次条目。
 */
import { eventOccursOn, type CalendarEvent } from './calendar-core.js'
import type { FutureLetter } from './journal-core.js'
import type { MyProfile } from './my-almanac-core.js'
import { addDaysYmd, isValidYmdText } from './day-math.js'

export interface IcsItem {
  /** 稳定唯一标识（同一事件每次导出不变，便于日历客户端去重/更新） */
  uid: string
  /** YYYY-MM-DD */
  date: string
  /** HH:mm；缺省 = 全天事件 */
  time?: string
  summary: string
  description?: string
  /** 每年重复（公历）用 FREQ=YEARLY；农历周年已展开成多条单次条目，不设此字段 */
  rrule?: 'FREQ=YEARLY'
  /** 提前提醒分钟数（0 = 开始时）；缺省 = 不设 VALARM */
  remindBefore?: number
}

export interface IcsBuildOptions {
  now?: Date
  prodId?: string
  calName?: string
}

/** 单个 UTF-8 码点占几个字节（不依赖 Buffer，浏览器与 Node 都能跑）。 */
function utf8Bytes(char: string): number {
  const cp = char.codePointAt(0) ?? 0
  if (cp < 0x80) return 1
  if (cp < 0x800) return 2
  if (cp < 0x10000) return 3
  return 4
}

/**
 * 按 RFC 5545 折行：每行 ≤ 75 字节（不含 CRLF），续行以一个空格开头（空格计入 75 字节）。
 * 只在码点边界切分，不会把代理对或 UTF-8 多字节字符劈开。
 */
export function foldIcsLine(line: string): string {
  const chunks: string[] = []
  let current = ''
  let bytes = 0
  for (const char of line) {
    const size = utf8Bytes(char)
    if (bytes + size > 75) {
      chunks.push(current)
      current = ' '
      bytes = 1
    }
    current += char
    bytes += size
  }
  chunks.push(current)
  return chunks.join('\r\n')
}

/** TEXT 值转义（RFC 5545 §3.3.11）。 */
export function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function compactDate(ymd: string): string {
  return ymd.replace(/-/g, '')
}

/** 把 HH:mm 转成 HHmmss。 */
function compactTime(time: string): string {
  const [hh, mm] = time.split(':')
  return `${hh}${mm}00`
}

/** 带时刻事件：DTSTART 之后 1 小时作为 DTEND（插件不存时长，用 1 小时占位）。 */
function endTimeStamp(date: string, time: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const end = new Date(Date.UTC(y, m - 1, d, hh, mm) + 60 * 60 * 1000)
  return `${end.getUTCFullYear()}${pad2(end.getUTCMonth() + 1)}${pad2(end.getUTCDate())}T${pad2(end.getUTCHours())}${pad2(end.getUTCMinutes())}00`
}

/** UTC 时刻的 DTSTAMP 形式：YYYYMMDDTHHMMSSZ。 */
function stampOf(date: Date): string {
  return `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
}

/** 把条目渲染成 iCalendar 文本（含 VCALENDAR 外壳）。非法日期的条目会被跳过，不会产出坏文件。 */
export function buildIcs(items: readonly IcsItem[], options: IcsBuildOptions = {}): string {
  const now = options.now ?? new Date()
  const dtstamp = stampOf(now)
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${options.prodId ?? '-//dsh-almanac//Chinese Almanac Calendar//ZH'}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(options.calName ?? '我的黄历 · dsh-almanac')}`,
  ]
  for (const item of items) {
    if (!isValidYmdText(item.date)) continue
    if (item.time !== undefined && !/^\d{2}:\d{2}$/.test(item.time)) continue
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${item.uid}@dsh-almanac`)
    lines.push(`DTSTAMP:${dtstamp}`)
    if (item.time === undefined) {
      lines.push(`DTSTART;VALUE=DATE:${compactDate(item.date)}`)
      lines.push(`DTEND;VALUE=DATE:${compactDate(addDaysYmd(item.date, 1))}`)
    } else {
      lines.push(`DTSTART:${compactDate(item.date)}T${compactTime(item.time)}`)
      lines.push(`DTEND:${endTimeStamp(item.date, item.time)}`)
    }
    lines.push(`SUMMARY:${escapeIcsText(item.summary)}`)
    if (item.description !== undefined && item.description !== '') {
      lines.push(`DESCRIPTION:${escapeIcsText(item.description)}`)
    }
    if (item.rrule !== undefined) lines.push(`RRULE:${item.rrule}`)
    if (item.remindBefore !== undefined && Number.isFinite(item.remindBefore)) {
      const minutes = Math.max(0, Math.round(item.remindBefore))
      lines.push('BEGIN:VALARM')
      lines.push(minutes === 0 ? 'TRIGGER:PT0S' : `TRIGGER:-PT${minutes}M`)
      lines.push('ACTION:DISPLAY')
      lines.push(`DESCRIPTION:${escapeIcsText(item.summary)}`)
      lines.push('END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  // 逐行折行后以 CRLF 连接，末尾补一个 CRLF（RFC 要求内容行以 CRLF 结束）
  return `${lines.map(foldIcsLine).join('\r\n')}\r\n`
}

export interface IcsInput {
  events: readonly CalendarEvent[]
  profile: MyProfile
  letters: readonly FutureLetter[]
  jieQi: readonly { date: string; name: string }[]
  /** 导出起点 YYYY-MM-DD（含）；早于起点的一次性日程不导出 */
  from: string
  /** 农历周年与节气展开的年数，1..5，默认 2 */
  years?: number
  includeJieQi?: boolean
  includeBirthdays?: boolean
  includeLetters?: boolean
}

/**
 * 由本机数据组装 iCalendar 条目：
 * - 日程：一次性 → 单条；每年公历 → 单条 + RRULE；每年农历 → 展开未来 N 年（RRULE 表达不了农历）；
 * - 生日：本人 + 亲友（档案里只存公历生日，按每年公历展开）；
 * - 未来信：只导未拆的信，标题泛化为「拆一封信」，**不带正文**（避免私密文本外泄到日历）；
 * - 节气：按 jieQi 表逐条导出。
 */
export function icsItemsOf(input: IcsInput): IcsItem[] {
  if (!isValidYmdText(input.from)) return []
  const years = Math.max(1, Math.min(5, Math.floor(input.years ?? 2)))
  const to = addDaysYmd(input.from, years * 366)
  const items: IcsItem[] = []

  for (const event of input.events) {
    const base = {
      summary: event.title,
      ...(event.note !== undefined && event.note !== '' ? { description: event.note } : {}),
      ...(event.remindBefore !== undefined ? { remindBefore: event.remindBefore } : {}),
    }
    if (event.repeat === 'none') {
      if (event.date < input.from) continue
      items.push({ uid: `event-${event.id}`, date: event.date, ...(event.time !== undefined ? { time: event.time } : {}), ...base })
      continue
    }
    if (event.repeat === 'yearly-solar') {
      items.push({
        uid: `event-${event.id}`,
        date: event.date,
        ...(event.time !== undefined ? { time: event.time } : {}),
        rrule: 'FREQ=YEARLY',
        ...base,
      })
      continue
    }
    // 每年农历：逐日扫描窗口，命中即产出一条单次事件（农历周年 RRULE 无解，只能展开）
    const start = event.date > input.from ? event.date : input.from
    for (let date = start; date <= to; date = addDaysYmd(date, 1)) {
      if (!eventOccursOn(event, date)) continue
      items.push({ uid: `event-${event.id}-${date}`, date, ...(event.time !== undefined ? { time: event.time } : {}), ...base })
    }
  }

  if (input.includeBirthdays !== false) {
    if (input.profile.self !== undefined && isValidYmdText(input.profile.self.birthDate)) {
      items.push({ uid: 'birthday-self', date: input.profile.self.birthDate, summary: '我的生日', rrule: 'FREQ=YEARLY' })
    }
    for (const relative of input.profile.relatives) {
      if (relative.birthDate === undefined || !isValidYmdText(relative.birthDate)) continue
      items.push({ uid: `birthday-${relative.id}`, date: relative.birthDate, summary: `${relative.label}生日`, rrule: 'FREQ=YEARLY' })
    }
  }

  if (input.includeLetters !== false) {
    for (const letter of input.letters) {
      if (letter.openedAt !== undefined) continue
      if (!isValidYmdText(letter.openOn) || letter.openOn < input.from) continue
      // 只给标题，不给正文：日历文件可能被同步到云端
      items.push({ uid: `letter-${letter.id}`, date: letter.openOn, summary: '拆一封信（写给未来的自己）' })
    }
  }

  if (input.includeJieQi !== false) {
    for (const term of input.jieQi) {
      if (!isValidYmdText(term.date) || term.date < input.from || term.date > to) continue
      items.push({ uid: `jieqi-${term.date}`, date: term.date, summary: `节气 · ${term.name}` })
    }
  }

  items.sort((a, b) => a.date.localeCompare(b.date) || a.summary.localeCompare(b.summary) || a.uid.localeCompare(b.uid))
  return items
}
