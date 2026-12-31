/**
 * 卦例库核心（0.28.0）：纯函数，不碰 localStorage。
 *
 * 口径（借鉴 dsh-metaphysics 的卦例库）：
 * - 只存「输入参数 + 所问/方向 + 应验状态/备注」，**不存盘面**；重排时用同一组参数重算；
 * - 手动「存入卦例库」才记，不自动收；本机最多 480 条，超出淘汰最旧的一条；
 * - 存储层按「外部输入」对待：逐字段校验；核心字段（id/at/kind/label/question/status/params）
 *   或 `tags` 结构（非数组）非法时整条丢弃，不让畸形参数排出不存在的盘；
 *   附加字段宽容：`tags` 数组内的非字符串元素跳过、`boardId` 非字符串或纯空白忽略该字段，
 *   不因附加元数据的小瑕疵丢掉整条卦例；
 * - 应验状态四值：待验 / 应验 / 未应 / 作废；
 * - 标签（2026-12-31）：人工标注，去重、最多 8 个、每个 ≤ 20 字；搜索匹配 卦名/所问/备注/方向/标签，
 *   多选标签按「同时包含」筛（AND）；
 * - 导出 JSONL：每行一条 `{id, at, atISO?, kind, label, question, direction?, status, note?, tags?, boardId?, params}`。
 */
import type { DivinationCase, CaseKind, CaseStatus } from './case-types.js'

export const CASE_STATUSES = ['pending', 'hit', 'miss', 'void'] as const
export const CASE_STATUS_LABELS: Readonly<Record<CaseStatus, string>> = {
  pending: '待验',
  hit: '应验',
  miss: '未应',
  void: '作废',
}
export const CASE_KIND_LABELS: Readonly<Record<CaseKind, string>> = {
  liuyao: '六爻',
  meihua: '梅花',
  xiaoliuren: '小六壬',
  lingqian: '灵签',
  ziwei: '紫微',
}
export const CASES_LIMIT = 480
/** 每条卦例最多标签数（2026-12-31）。 */
export const CASE_TAGS_LIMIT = 8
/** 每个标签最大字数（2026-12-31）。 */
export const CASE_TAG_MAX_LEN = 20

const KIND_SET: ReadonlySet<string> = new Set(Object.keys(CASE_KIND_LABELS))
const STATUS_SET: ReadonlySet<string> = new Set(CASE_STATUSES)

/**
 * 归一化标签（2026-12-31）：接受字符串（逗号 / 顿号 / 分号 / 空白分隔）或字符串数组，
 * 去空白、去重、每项截断到 CASE_TAG_MAX_LEN 字、最多保留 CASE_TAGS_LIMIT 个（保序）。
 */
export function normalizeTags(input: string | readonly string[]): string[] {
  const raw: unknown[] = typeof input === 'string' ? input.split(/[,，、;；\s]+/) : [...input]
  const out: string[] = []
  for (const item of raw) {
    // 容忍外部数据里混入的非字符串元素：跳过该项，不连坐整条卦例
    if (typeof item !== 'string') continue
    const tag = item.trim().slice(0, CASE_TAG_MAX_LEN)
    if (tag !== '' && !out.includes(tag)) out.push(tag)
    if (out.length >= CASE_TAGS_LIMIT) break
  }
  return out
}

/** 逐字段校验一条卦例；核心字段或 tags 结构非法时整条丢弃（返回 null），附加字段（tags 元素 / boardId）宽容处理。 */
export function validateCase(raw: unknown): DivinationCase | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || r.id.trim() === '') return null
  if (typeof r.at !== 'string' || Number.isNaN(Date.parse(r.at))) return null
  if (typeof r.kind !== 'string' || !KIND_SET.has(r.kind)) return null
  if (typeof r.label !== 'string') return null
  if (typeof r.question !== 'string') return null
  if (typeof r.status !== 'string' || !STATUS_SET.has(r.status)) return null
  if (r.direction !== undefined && typeof r.direction !== 'string') return null
  if (r.note !== undefined && typeof r.note !== 'string') return null
  if (r.tags !== undefined && !Array.isArray(r.tags)) return null
  if (r.params === null || typeof r.params !== 'object' || Array.isArray(r.params)) return null
  const params: Record<string, string> = {}
  for (const [key, value] of Object.entries(r.params as Record<string, unknown>)) {
    if (typeof value !== 'string') return null
    params[key] = value
  }
  const out: DivinationCase = {
    id: r.id,
    at: r.at,
    kind: r.kind as CaseKind,
    label: r.label,
    question: r.question,
    status: r.status as CaseStatus,
    params,
  }
  if (typeof r.direction === 'string' && r.direction !== '') out.direction = r.direction
  if (typeof r.note === 'string' && r.note !== '') out.note = r.note
  if (r.tags !== undefined) {
    const tags = normalizeTags(r.tags as string[])
    if (tags.length > 0) out.tags = tags
  }
  if (typeof r.boardId === 'string' && r.boardId.trim() !== '') out.boardId = r.boardId.trim()
  return out
}

/** 从 localStorage 原始字符串解析卦例列表；坏条目整条丢弃，非法 JSON 视为空。 */
export function parseCases(raw: string | null): DivinationCase[] {
  if (raw === null || raw.trim() === '') return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const out: DivinationCase[] = []
    for (const item of parsed) {
      const entry = validateCase(item)
      if (entry !== null) out.push(entry)
    }
    return out.slice(0, CASES_LIMIT)
  } catch {
    return []
  }
}

export function serializeCases(cases: readonly DivinationCase[]): string {
  return JSON.stringify(cases.slice(0, CASES_LIMIT))
}

/** 导出 JSONL：每行一条完整卦例（末尾带换行）；空列表返回空串。 */
export function casesToJsonl(cases: readonly DivinationCase[]): string {
  if (cases.length === 0) return ''
  return cases.map(entry => JSON.stringify(entry)).join('\n') + '\n'
}

/**
 * 卦例筛选（2026-12-31 扩展）：按应验状态 + 关键词 + 标签。
 * - `query`：大小写不敏感，匹配 label / question / note / direction / tags；
 * - `tags`：多选时要求「同时包含」全部所选标签（AND）；
 * - 旧调用 `filterCases(cases, status)` 行为不变。
 */
export function filterCases(
  cases: readonly DivinationCase[],
  status: CaseStatus | 'all',
  options?: { query?: string; tags?: readonly string[] },
): DivinationCase[] {
  const query = (options?.query ?? '').trim().toLowerCase()
  const tags = options?.tags ?? []
  return cases.filter(entry => {
    if (status !== 'all' && entry.status !== status) return false
    if (tags.length > 0) {
      const own = entry.tags ?? []
      if (!tags.every(tag => own.includes(tag))) return false
    }
    if (query !== '') {
      const haystack = [entry.label, entry.question, entry.note ?? '', entry.direction ?? '', ...(entry.tags ?? [])]
        .join('\n')
        .toLowerCase()
      if (!haystack.includes(query)) return false
    }
    return true
  })
}

/** 改标签（2026-12-31）：先 normalizeTags；归一化后为空则删除 tags 字段。 */
export function setCaseTags(cases: readonly DivinationCase[], id: string, tags: string | readonly string[]): DivinationCase[] {
  const normalized = normalizeTags(tags)
  return cases.map(entry => {
    if (entry.id !== id) return entry
    const next: DivinationCase = { ...entry }
    if (normalized.length === 0) delete next.tags
    else next.tags = normalized
    return next
  })
}

/** 全部标签（2026-12-31）：去重，按出现次数降序、同次数按字典序。 */
export function allTags(cases: readonly DivinationCase[]): string[] {
  const counts = new Map<string, number>()
  for (const entry of cases) {
    for (const tag of entry.tags ?? []) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hans-CN'))
    .map(([tag]) => tag)
}

/** 进阶筛选条件（服务端模型工具 divination_cases 与统计共用；字段缺省表示不限）。 */
export interface CaseQueryFilter {
  status?: CaseStatus | 'all'
  kind?: CaseKind
  /** 询问方向精确匹配（如 "事业"）；空串忽略 */
  direction?: string
  query?: string
  tags?: readonly string[]
  /** 起卦日期下界 YYYY-MM-DD（含当日），按 entry.at 的公历日期前缀比较 */
  since?: string
  /** 起卦日期上界 YYYY-MM-DD（含当日） */
  until?: string
}

/** 多维过滤：在 filterCases（status/query/tags）基础上叠加卦类、方向与日期区间。 */
export function filterCasesDetailed(cases: readonly DivinationCase[], filter: CaseQueryFilter = {}): DivinationCase[] {
  const base = filterCases(cases, filter.status ?? 'all', { ...(filter.query === undefined ? {} : { query: filter.query }), ...(filter.tags === undefined ? {} : { tags: filter.tags }) })
  const direction = filter.direction?.trim() ?? ''
  return base.filter(entry => {
    if (filter.kind !== undefined && entry.kind !== filter.kind) return false
    if (direction !== '' && entry.direction !== direction) return false
    const day = entry.at.slice(0, 10)
    if (filter.since !== undefined && filter.since !== '' && day < filter.since) return false
    if (filter.until !== undefined && filter.until !== '' && day > filter.until) return false
    return true
  })
}

/**
 * 对「已过滤出的同一批卦例」做分布统计（口径固定：byStatus 与 byKind 都基于传入的这同一批条目，
 * 不再二次换过滤条件，避免模型把不同分母混在一起算「应验率」）。
 */
export function caseStatsOf(matched: readonly DivinationCase[]): {
  total: number
  byStatus: Record<CaseStatus, number>
  byKind: Record<CaseKind, number>
  byDirection: { name: string; count: number }[]
  topTags: { name: string; count: number }[]
} {
  const byStatus: Record<CaseStatus, number> = { pending: 0, hit: 0, miss: 0, void: 0 }
  const byKind: Record<CaseKind, number> = { liuyao: 0, meihua: 0, xiaoliuren: 0, ziwei: 0, lingqian: 0 }
  const dirCounts = new Map<string, number>()
  const tagCounts = new Map<string, number>()
  for (const entry of matched) {
    byStatus[entry.status] += 1
    byKind[entry.kind] += 1
    const dir = entry.direction !== undefined && entry.direction.trim() !== '' ? entry.direction : '未填写'
    dirCounts.set(dir, (dirCounts.get(dir) ?? 0) + 1)
    for (const tag of entry.tags ?? []) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
  }
  const toTop = (map: Map<string, number>): { name: string; count: number }[] =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hans-CN'))
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }))
  return { total: matched.length, byStatus, byKind, byDirection: toTop(dirCounts), topTags: toTop(tagCounts) }
}

/** 新增（或按 id 覆盖）一条，放最前，超出上限淘汰最旧。 */
export function addCase(cases: readonly DivinationCase[], entry: DivinationCase, limit: number = CASES_LIMIT): DivinationCase[] {
  return [entry, ...cases.filter(item => item.id !== entry.id)].slice(0, limit)
}

export function setCaseStatus(cases: readonly DivinationCase[], id: string, status: CaseStatus): DivinationCase[] {
  return cases.map(entry => entry.id === id ? { ...entry, status } : entry)
}

/** 改备注：空白备注等价于清空（不写空 note 字段）。 */
export function setCaseNote(cases: readonly DivinationCase[], id: string, note: string): DivinationCase[] {
  return cases.map(entry => {
    if (entry.id !== id) return entry
    const next: DivinationCase = { ...entry }
    if (note.trim() === '') delete next.note
    else next.note = note
    return next
  })
}

export function removeCase(cases: readonly DivinationCase[], id: string): DivinationCase[] {
  return cases.filter(entry => entry.id !== id)
}

/** 生成短 id：时间戳 base36 + 3 位随机 base36（不用于安全用途，只需本机唯一）。 */
export function makeCaseId(now: number = Date.now(), rand: number = Math.random()): string {
  return `c${now.toString(36)}${Math.floor(rand * 36 * 36 * 36).toString(36).padStart(3, '0')}`
}

export type { DivinationCase, CaseKind, CaseStatus }
