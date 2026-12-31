/**
 * 卦例库的服务端持久化与 RPC 处理（0.42.0）。
 *
 * 背景：0.28.0 起卦例只存在客户端 `localStorage['dsh-almanac-cases-v1']`，服务端的模型工具
 * 跑在宿主 Node 进程里读不到浏览器 localStorage，形成「数据孤岛」。
 * 这里把卦例（仍只存输入参数与备注/标签/应验状态，**只存用户手动点存的条目**）额外落盘到
 * 插件自有的 `$DSH_HOME/almanac-cases.json`（缺省 `~/.dsh/almanac-cases.json`），
 * 与日程（calendar-store）和档案（my-almanac-store）同一套模式：临时文件 + rename 原子替换。
 *
 * 两套消费方共用同一组函数：
 * - RPC 通道 `/almanac-cases`（客户端卦例库弹层）：list / upsert / patch / remove / merge（首次迁移合并）
 * - 只读模型工具 divination_cases（index.ts）：只调 `listStoredCases` 读取，不修改文件
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  CASES_LIMIT, CASE_STATUSES, addCase, removeCase, setCaseNote, setCaseStatus, setCaseTags, validateCase,
  type DivinationCase, type CaseStatus,
} from './case-core.js'

/** RPC 结果形状：与宿主 ConnectionRpcHandlerResult 结构兼容（ok/value 或 ok/error）。 */
export type CaseRpcResult =
  | { ok: true; value: unknown }
  | { ok: false; error: { code: string; message: string; details: Record<string, unknown> } }

export type CaseOpResult<T> =
  | ({ ok: true } & T)
  | { ok: false; code: string; message: string }

function fail(code: string, message: string): { ok: false; code: string; message: string } {
  return { ok: false, code, message }
}

/** 卦例文件路径：优先 $DSH_HOME，否则 ~/.dsh。每次调用读取环境变量（测试可注入 file 或改环境变量）。 */
export function casesFilePath(): string {
  const env = process.env.DSH_HOME
  const home = typeof env === 'string' && env.trim() !== '' ? env.trim() : join(homedir(), '.dsh')
  return join(home, 'almanac-cases.json')
}

/** 按时间倒序排序（最新在前）并截断到 CASES_LIMIT。 */
function sortAndLimit(cases: readonly DivinationCase[]): DivinationCase[] {
  return [...cases]
    .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
    .slice(0, CASES_LIMIT)
}

/**
 * 读取服务端卦例列表：文件不存在/损坏/条目非法时安全降级为空数组或跳过坏条目，不抛错。
 * 注意：损坏文件本身不会被自动删除或覆盖，直到发生一次用户写入操作。
 */
export function loadStoredCases(file: string): DivinationCase[] {
  let raw: string
  try {
    raw = readFileSync(file, 'utf8')
  } catch {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    const list = Array.isArray(parsed)
      ? parsed
      : (typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { cases?: unknown }).cases)
        ? (parsed as { cases: unknown[] }).cases
        : [])
    const valid: DivinationCase[] = []
    for (const item of list) {
      const entry = validateCase(item)
      if (entry !== null) valid.push(entry)
    }
    return sortAndLimit(valid)
  } catch {
    return []
  }
}

/** 列出全部卦例（缺省读 $DSH_HOME/almanac-cases.json）。 */
export function listStoredCases(file?: string): DivinationCase[] {
  return loadStoredCases(file ?? casesFilePath())
}

/** 原子写回（临时文件 + rename）；目录不存在先创建。 */
export function saveStoredCases(file: string, cases: readonly DivinationCase[]): void {
  mkdirSync(dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  writeFileSync(tmp, `${JSON.stringify({ version: 1, cases: sortAndLimit(cases) }, null, 2)}\n`, 'utf8')
  renameSync(tmp, file)
}

/** 新增或按 id 覆盖一条卦例（用户手动「存入卦例库」时调用）。 */
export function upsertStoredCase(entry: unknown, file?: string): CaseOpResult<{ cases: DivinationCase[] }> {
  const parsed = validateCase(entry)
  if (parsed === null) return fail('case/invalid', '卦例字段不合法（需 id/at/kind/label/question/status/params）')
  const target = file ?? casesFilePath()
  const next = addCase(listStoredCases(target), parsed, CASES_LIMIT)
  saveStoredCases(target, next)
  return { ok: true, cases: sortAndLimit(next) }
}

/** 按 id 局部更新应验状态 / 备注 / 标签。 */
export function patchStoredCase(id: unknown, patch: unknown, file?: string): CaseOpResult<{ cases: DivinationCase[] }> {
  if (typeof id !== 'string' || id.trim() === '') return fail('case/invalid', '缺少卦例 id')
  const target = file ?? casesFilePath()
  const existing = listStoredCases(target)
  if (!existing.some(entry => entry.id === id)) return fail('case/not-found', '卦例不存在')
  let next = existing
  const p = typeof patch === 'object' && patch !== null ? patch as Record<string, unknown> : {}
  if (p.status !== undefined) {
    if (typeof p.status !== 'string' || !(CASE_STATUSES as readonly string[]).includes(p.status)) {
      return fail('case/invalid', `status 须为 ${CASE_STATUSES.join('/')}`)
    }
    next = setCaseStatus(next, id, p.status as CaseStatus)
  }
  if (p.note !== undefined) {
    if (typeof p.note !== 'string') return fail('case/invalid', 'note 须为字符串')
    next = setCaseNote(next, id, p.note)
  }
  if (p.tags !== undefined) {
    if (typeof p.tags !== 'string' && !Array.isArray(p.tags)) return fail('case/invalid', 'tags 须为字符串或字符串数组')
    next = setCaseTags(next, id, p.tags as string | string[])
  }
  saveStoredCases(target, next)
  return { ok: true, cases: sortAndLimit(next) }
}

/** 按 id 删除一条卦例；不存在返回 not-found。 */
export function removeStoredCase(id: unknown, file?: string): CaseOpResult<{ cases: DivinationCase[] }> {
  if (typeof id !== 'string' || id.trim() === '') return fail('case/invalid', '缺少卦例 id')
  const target = file ?? casesFilePath()
  const existing = listStoredCases(target)
  if (!existing.some(entry => entry.id === id)) return fail('case/not-found', '卦例不存在')
  const next = removeCase(existing, id)
  saveStoredCases(target, next)
  return { ok: true, cases: next }
}

/**
 * 合并导入（客户端首次同步把 localStorage 历史卦例搬入服务端文件时调用）。
 * 规则：按 id 去重——服务端已有的同 id 条目**保留服务端版本**（不覆盖服务端较新的备注/状态修改），
 * 服务端没有的 id 才补入；过滤非法条目，按时间倒序、最多 480 条。重复调用幂等。
 */
export function mergeStoredCases(incoming: unknown, file?: string): CaseOpResult<{ cases: DivinationCase[]; added: number }> {
  if (!Array.isArray(incoming)) return fail('case/invalid', 'merge 的 cases 须为数组')
  const target = file ?? casesFilePath()
  const existing = listStoredCases(target)
  const existingIds = new Set(existing.map(entry => entry.id))
  const additions: DivinationCase[] = []
  const seenNew = new Set<string>()
  for (const raw of incoming) {
    const entry = validateCase(raw)
    if (entry === null || existingIds.has(entry.id) || seenNew.has(entry.id)) continue
    seenNew.add(entry.id)
    additions.push(entry)
  }
  const next = sortAndLimit([...existing, ...additions])
  if (additions.length > 0) saveStoredCases(target, next)
  return { ok: true, cases: next, added: additions.length }
}

function toRpc<T>(result: CaseOpResult<T>): CaseRpcResult {
  if (result.ok) {
    const { ok: _ok, ...value } = result
    return { ok: true, value }
  }
  return { ok: false, error: { code: result.code, message: result.message, details: {} } }
}

/**
 * 生成 RPC 处理函数（通道 `/almanac-cases`）。file 参数仅供测试注入临时路径。
 * 宿主 ConnectionRpcHandler 签名是 (endpoint, payload, signal, peer)，这里只消费前两个。
 */
export function createCaseRpcHandler(file?: string): (
  endpoint: string,
  payload: unknown,
) => Promise<CaseRpcResult> {
  return async (endpoint: string, payload: unknown): Promise<CaseRpcResult> => {
    try {
      const target = file ?? casesFilePath()
      const record = typeof payload === 'object' && payload !== null ? payload as Record<string, unknown> : {}
      if (endpoint === 'list') {
        return { ok: true, value: { cases: listStoredCases(target) } }
      }
      if (endpoint === 'upsert') {
        return toRpc(upsertStoredCase(record.entry, target))
      }
      if (endpoint === 'patch') {
        return toRpc(patchStoredCase(record.id, record, target))
      }
      if (endpoint === 'remove') {
        return toRpc(removeStoredCase(record.id, target))
      }
      if (endpoint === 'merge') {
        return toRpc(mergeStoredCases(record.cases, target))
      }
      return { ok: false, error: { code: 'case/unknown-endpoint', message: `未知操作：${endpoint}`, details: {} } }
    } catch (error) {
      return {
        ok: false,
        error: { code: 'case/internal', message: error instanceof Error ? error.message : String(error), details: {} },
      }
    }
  }
}
