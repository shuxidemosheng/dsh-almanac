/**
 * 心情手账（树洞）与「写给未来自己的信」纯函数核心（0.43.0 候选）。
 *
 * 设计原则（与隐私承诺一一对应）：
 * 1. 纯函数、零依赖：不碰 DOM、localStorage、文件或网络，服务端存储、客户端状态与单测共用同一份校验。
 * 2. 每天最多一条手账（以公历日期 `YYYY-MM-DD` 为键），用户改写当天就是覆盖更新；
 *    字段都可留空，但「心情为空 + 正文为空 + 需求未选」视为空条目（不入库，避免残留空壳）。
 * 3. 手账与信件只落盘到本机服务端文件（见 journal-store.ts）与客户端 localStorage 缓存，
 *    **不注册任何模型工具**；模型只有在用户主动点「预览并发给模型」并确认后，才拿到被选中的那几条文本。
 * 4. 鼓励「自我书写与情绪标注」，文案不催促、不惩罚断签、不做心理诊断或疗效承诺。
 */

export const MOOD_OPTIONS = ['平静', '开心', '期待', '疲惫', '焦虑', '委屈', '迷茫', '难过'] as const
export const NEED_OPTIONS = ['被听一听', '休息', '一点办法', '只是写下来'] as const

/** 每天手账正文上限（字符）：够写一段心事，又防止误贴整本书撑爆存储。 */
export const JOURNAL_EVENT_MAX = 600
/** 最多保留的天数记录（约 4 年）。 */
export const JOURNAL_ENTRIES_LIMIT = 1500
/** 未来信正文上限（字符）与最多封数。 */
export const LETTER_BODY_MAX = 4000
export const LETTERS_LIMIT = 200

export interface JournalEntry {
  /** 手账所属日期 YYYY-MM-DD */
  date: string
  /** 心情标签（去重，最多 4 个，每个 ≤ 8 字） */
  mood: string[]
  /** 今天发生的事 / 想说的话（可空） */
  event: string
  /** 此刻最需要什么（可空，来自 NEED_OPTIONS 或短自定义串） */
  need?: string
  /** 最后修改时间 ISO 字符串（多端/离合并时按此取较新者） */
  updatedAt: string
}

export interface FutureLetter {
  id: string
  createdAt: string
  /** 计划拆信日期 YYYY-MM-DD */
  openOn: string
  body: string
  /** 首次拆开时间（未拆为 undefined）；用于防止重复提醒 */
  openedAt?: string
}

/** 严格校验公历日期串 YYYY-MM-DD（拒绝 2026-02-30 等溢出日期）。 */
export function isValidJournalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const probe = new Date(Date.UTC(y, m - 1, d))
  return probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d
}

/** 校验并清洗一条手账；类型不对或清洗后完全为空时返回 null。 */
export function validateJournalEntry(raw: unknown): JournalEntry | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (typeof r.date !== 'string' || !isValidJournalDate(r.date)) return null
  if (r.mood !== undefined && !Array.isArray(r.mood)) return null
  const mood: string[] = []
  for (const item of Array.isArray(r.mood) ? r.mood : []) {
    if (typeof item !== 'string') continue
    const tag = item.trim().slice(0, 8)
    if (tag !== '' && !mood.includes(tag) && mood.length < 4) mood.push(tag)
  }
  if (r.event !== undefined && typeof r.event !== 'string') return null
  const event = (typeof r.event === 'string' ? r.event : '').trim().slice(0, JOURNAL_EVENT_MAX)
  let need: string | undefined
  if (r.need !== undefined) {
    if (typeof r.need !== 'string') return null
    const n = r.need.trim().slice(0, 16)
    if (n !== '') need = n
  }
  if (typeof r.updatedAt !== 'string' || !Number.isFinite(Date.parse(r.updatedAt))) return null
  if (mood.length === 0 && event === '' && need === undefined) return null
  return {
    date: r.date,
    mood,
    event,
    ...(need !== undefined ? { need } : {}),
    updatedAt: new Date(Date.parse(r.updatedAt)).toISOString(),
  }
}

/** 按日期降序排列并截断到 JOURNAL_ENTRIES_LIMIT（最新一天在前）。 */
export function sortJournalEntries(list: readonly JournalEntry[]): JournalEntry[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, JOURNAL_ENTRIES_LIMIT)
}

/** 写入或覆盖某天的手账（若传 null 则删除该天）；返回新列表。 */
export function upsertJournalEntry(
  list: readonly JournalEntry[],
  entry: JournalEntry | null,
  date: string,
): JournalEntry[] {
  const rest = list.filter(item => item.date !== date)
  if (entry !== null) {
    const valid = validateJournalEntry(entry)
    if (valid !== null) rest.push(valid)
  }
  return sortJournalEntries(rest)
}

/**
 * 双向合并手账列表（弹页打开/同步时用）：按 `date` 取并集，
 * 同一天两边都有时保留 `updatedAt` 较新的那份（支持本机离线改完后回来同步不丢字）。
 */
export function mergeJournalEntries(
  remote: readonly JournalEntry[],
  local: readonly JournalEntry[],
): JournalEntry[] {
  const map = new Map<string, JournalEntry>()
  for (const item of [...remote, ...local]) {
    const valid = validateJournalEntry(item)
    if (valid === null) continue
    const prev = map.get(valid.date)
    if (prev === undefined || Date.parse(valid.updatedAt) >= Date.parse(prev.updatedAt)) {
      map.set(valid.date, valid)
    }
  }
  return sortJournalEntries([...map.values()])
}

/** 统计一段时间内的记录天数与高频心情词（用于月度/年度信，只做计数不评价好坏）。 */
export function journalMoodStats(entries: readonly JournalEntry[]): {
  totalDays: number
  writtenDays: number
  topMoods: { mood: string; count: number }[]
} {
  const counts = new Map<string, number>()
  let writtenDays = 0
  for (const entry of entries) {
    if (entry.event !== '') writtenDays += 1
    for (const m of entry.mood) counts.set(m, (counts.get(m) ?? 0) + 1)
  }
  const topMoods = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hans-CN'))
    .slice(0, 3)
    .map(([mood, count]) => ({ mood, count }))
  return { totalDays: entries.length, writtenDays, topMoods }
}

/** 陪伴式手账回应规则（用户主动预览并确认发送的手账片段末尾附上）。 */
export const JOURNAL_SHARE_RULES = [
  '以上是我自己挑选并确认发给你的手账片段（你看不到我没选的内容）。请用「陪伴倾听」的方式回应：',
  '1. 先用两三句自然的话告诉我你读懂了我正在经历什么、感受是什么（不评判、不急着讲道理、不劝我“想开点”）。',
  '2. 按我写的「最需要」来调整回应方式：如果我写「被听一听」或「只是写下来」，以认真倾听和回应感受为主，少给建议；如果我写「一点办法」，再给我 1–2 个具体、够小、今天或明天能试的办法；如果我写「休息」，提醒我允许自己先歇一歇。',
  '3. 不要给我算命、看风水或推荐化解物品；不要分析我的八字命盘来断定我的情绪根源；不用心理学名词给我贴病名标签。',
  '4. 如果我写的内容里有伤害自己的念头或极度绝望，请温柔但明确地把当下的安全放在最前面，建议我马上联系身边可信任的人或当地专业援助/紧急服务，并愿意先陪我聊眼前这一刻。',
].join('\n')

/**
 * 把用户选中的若干条手账整理成「发给模型」的预览文本（按日期升序，先旧后新像读一段日记）。
 * 调用方必须在界面先展示这段文本全文、由用户点确认后再调用 askModel / 复制——纯函数本身不触发任何发送。
 */
export function journalSharePrompt(entries: readonly JournalEntry[]): string {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  const lines: string[] = ['最近这些日子，我想把心里的几页手账说给你听：', '']
  for (const entry of sorted) {
    const bits: string[] = [`【${entry.date}】`]
    if (entry.mood.length > 0) bits.push(`心情：${entry.mood.join('、')}`)
    if (entry.event !== '') bits.push(`发生的事/想说的话：${entry.event}`)
    if (entry.need !== undefined) bits.push(`此刻最需要：${entry.need}`)
    lines.push(bits.join('；'))
  }
  lines.push('')
  lines.push(JOURNAL_SHARE_RULES)
  return lines.join('\n')
}

// —— 写给未来自己的信（时间胶囊） ——

/** 校验一封未来信；body 非空才允许存在。 */
export function validateFutureLetter(raw: unknown): FutureLetter | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || r.id.trim() === '' || r.id.length > 48) return null
  if (typeof r.createdAt !== 'string' || !Number.isFinite(Date.parse(r.createdAt))) return null
  if (typeof r.openOn !== 'string' || !isValidJournalDate(r.openOn)) return null
  if (typeof r.body !== 'string') return null
  const body = r.body.trim().slice(0, LETTER_BODY_MAX)
  if (body === '') return null
  let openedAt: string | undefined
  if (r.openedAt !== undefined) {
    if (typeof r.openedAt !== 'string' || !Number.isFinite(Date.parse(r.openedAt))) return null
    openedAt = new Date(Date.parse(r.openedAt)).toISOString()
  }
  return {
    id: r.id.trim(),
    createdAt: new Date(Date.parse(r.createdAt)).toISOString(),
    openOn: r.openOn,
    body,
    ...(openedAt !== undefined ? { openedAt } : {}),
  }
}

/** 按开启日期升序（先到期在前）排序并截断到 LETTERS_LIMIT。 */
export function sortFutureLetters(list: readonly FutureLetter[]): FutureLetter[] {
  return [...list]
    .sort((a, b) => a.openOn.localeCompare(b.openOn) || a.createdAt.localeCompare(b.createdAt))
    .slice(0, LETTERS_LIMIT)
}

/** 合并两组未来信：按 id 并集；同 id 若任一方有 openedAt 则保留非空 openedAt（避免已拆信离线同步后重复提醒）。 */
export function mergeFutureLetters(remote: readonly FutureLetter[], local: readonly FutureLetter[]): FutureLetter[] {
  const map = new Map<string, FutureLetter>()
  for (const item of [...remote, ...local]) {
    const valid = validateFutureLetter(item)
    if (valid === null) continue
    const prev = map.get(valid.id)
    if (prev === undefined) map.set(valid.id, valid)
    else map.set(valid.id, { ...valid, ...(valid.openedAt !== undefined || prev.openedAt !== undefined ? { openedAt: valid.openedAt ?? prev.openedAt } : {}) })
  }
  return sortFutureLetters([...map.values()])
}

/** 取出所有「已到开启日且尚未拆过」的信。 */
export function dueUnopenedLetters(list: readonly FutureLetter[], todayYmd: string): FutureLetter[] {
  if (!isValidJournalDate(todayYmd)) return []
  return sortFutureLetters(list.filter(item => item.openedAt === undefined && item.openOn <= todayYmd))
}

/** 距开启日还剩几天（负数表示已过期 N 天，0 表示今天开启）。 */
export function daysUntilLetterOpen(openOn: string, todayYmd: string): number {
  const toMs = (s: string): number => {
    const [y, m, d] = s.split('-').map(Number) as [number, number, number]
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toMs(openOn) - toMs(todayYmd)) / 86_400_000)
}
