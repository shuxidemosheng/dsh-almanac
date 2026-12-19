/**
 * 卦例库核心（0.28.0）：纯函数，不碰 localStorage。
 *
 * 口径（借鉴 dsh-metaphysics 的卦例库）：
 * - 只存「输入参数 + 所问/方向 + 应验状态/备注」，**不存盘面**；重排时用同一组参数重算；
 * - 手动「存入卦例库」才记，不自动收；本机最多 480 条，超出淘汰最旧的一条；
 * - 存储层按「外部输入」对待：逐字段校验，坏条目整条丢弃，不让畸形参数排出不存在的盘；
 * - 应验状态四值：待验 / 应验 / 未应 / 作废；
 * - 导出 JSONL：每行一条 `{id, at, atISO?, kind, label, question, direction?, status, note?, params}`。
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

const KIND_SET: ReadonlySet<string> = new Set(Object.keys(CASE_KIND_LABELS))
const STATUS_SET: ReadonlySet<string> = new Set(CASE_STATUSES)

/** 逐字段校验一条卦例；任何字段不合法整条丢弃（返回 null）。 */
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

export function filterCases(cases: readonly DivinationCase[], status: CaseStatus | 'all'): DivinationCase[] {
  return status === 'all' ? [...cases] : cases.filter(entry => entry.status === status)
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
