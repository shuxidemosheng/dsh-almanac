/**
 * 心情手账与「写给未来自己的信」服务端持久化 + RPC（0.43.0 候选）。
 *
 * 文件：`$DSH_HOME/almanac-journal.json`（缺省 `~/.dsh/almanac-journal.json`），与日程、档案、卦例同一目录。
 * 写入纪律：临时文件 `${file}.tmp` + `renameSync` 原子替换；损坏文件读取时安全降级为空，但**不自动删除或覆盖**坏文件，
 * 直到用户发生一次明确的写入操作。
 *
 * **隐私关键纪律**：本文件只通过客户端 RPC 通道 `/almanac-journal` 读写，
 * **绝不注册任何模型工具（ctx.tools.register）**，`index.ts` 的模型工具列表也不 import 本模块的读取函数去暴露手账内容。
 * 因此对话中的模型在默认情况下完全读不到用户的手账与信件；用户主动点「预览并发给模型」并确认后，文本才进入对话。
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  isValidJournalDate, mergeFutureLetters, mergeJournalEntries, sortFutureLetters, sortJournalEntries,
  upsertJournalEntry, validateFutureLetter, validateJournalEntry,
  type FutureLetter, type JournalEntry,
} from './journal-core.js'

export type JournalRpcResult =
  | { ok: true; value: unknown }
  | { ok: false; error: { code: string; message: string; details: Record<string, unknown> } }

export type JournalOpResult<T> =
  | ({ ok: true } & T)
  | { ok: false; code: string; message: string }

export interface JournalData {
  entries: JournalEntry[]
  letters: FutureLetter[]
}

function fail(code: string, message: string): { ok: false; code: string; message: string } {
  return { ok: false, code, message }
}

/** 手账文件路径：优先 $DSH_HOME，否则 ~/.dsh。 */
export function journalFilePath(): string {
  const env = process.env.DSH_HOME
  const home = typeof env === 'string' && env.trim() !== '' ? env.trim() : join(homedir(), '.dsh')
  return join(home, 'almanac-journal.json')
}

/** 读取文件为 JournalData：文件不存在/损坏/结构不符返回空，不抛错。 */
export function loadStoredJournal(file?: string): JournalData {
  const target = file ?? journalFilePath()
  let raw: string
  try {
    raw = readFileSync(target, 'utf8')
  } catch {
    return { entries: [], letters: [] }
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return { entries: [], letters: [] }
    const r = parsed as { entries?: unknown; letters?: unknown }
    const entries: JournalEntry[] = []
    if (Array.isArray(r.entries)) {
      for (const item of r.entries) {
        const e = validateJournalEntry(item)
        if (e !== null) entries.push(e)
      }
    }
    const letters: FutureLetter[] = []
    if (Array.isArray(r.letters)) {
      for (const item of r.letters) {
        const l = validateFutureLetter(item)
        if (l !== null) letters.push(l)
      }
    }
    return { entries: sortJournalEntries(entries), letters: sortFutureLetters(letters) }
  } catch {
    return { entries: [], letters: [] }
  }
}

/** 原子写回整个手账文件（entries + letters 一起写，避免分开写两份文件一半成功一半失败）。 */
export function saveStoredJournal(file: string, data: JournalData): void {
  mkdirSync(dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  const payload = {
    version: 1,
    entries: sortJournalEntries(data.entries),
    letters: sortFutureLetters(data.letters),
  }
  writeFileSync(tmp, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
  renameSync(tmp, file)
}

/** 保存/覆盖某一天的手账；若字段清洗后为空则等价于删除该天记录。 */
export function upsertStoredJournalEntry(raw: unknown, file?: string): JournalOpResult<JournalData> {
  if (typeof raw !== 'object' || raw === null) return fail('journal/invalid', '手账须为对象')
  const date = (raw as Record<string, unknown>).date
  if (typeof date !== 'string' || !isValidJournalDate(date)) {
    return fail('journal/invalid', '手账 date 须为有效 YYYY-MM-DD')
  }
  const target = file ?? journalFilePath()
  const cur = loadStoredJournal(target)
  const next: JournalData = {
    entries: upsertJournalEntry(cur.entries, validateJournalEntry(raw), date),
    letters: cur.letters,
  }
  saveStoredJournal(target, next)
  return { ok: true, ...next }
}

/** 删除某一天的手账记录。 */
export function deleteStoredJournalEntry(dateRaw: unknown, file?: string): JournalOpResult<JournalData> {
  if (typeof dateRaw !== 'string' || !isValidJournalDate(dateRaw)) {
    return fail('journal/invalid', 'date 须为有效 YYYY-MM-DD')
  }
  const target = file ?? journalFilePath()
  const cur = loadStoredJournal(target)
  const next: JournalData = { entries: cur.entries.filter(e => e.date !== dateRaw), letters: cur.letters }
  saveStoredJournal(target, next)
  return { ok: true, ...next }
}

/** 写入一封未来信（按 id 覆盖同 id 记录）。 */
export function saveStoredLetter(raw: unknown, file?: string): JournalOpResult<JournalData> {
  const letter = validateFutureLetter(raw)
  if (letter === null) return fail('journal/invalid-letter', '信件不合法（需 id/createdAt/openOn 与非空 body）')
  const target = file ?? journalFilePath()
  const cur = loadStoredJournal(target)
  const next: JournalData = {
    entries: cur.entries,
    letters: sortFutureLetters([...cur.letters.filter(l => l.id !== letter.id), letter]),
  }
  saveStoredJournal(target, next)
  return { ok: true, ...next }
}

/** 标记某封信已拆开：只在首次拆信时写入 openedAt，重复拆看保留首次拆开时间。 */
export function markStoredLetterOpened(idRaw: unknown, file?: string): JournalOpResult<JournalData> {
  if (typeof idRaw !== 'string' || idRaw.trim() === '') return fail('journal/invalid', '缺少信件 id')
  const target = file ?? journalFilePath()
  const cur = loadStoredJournal(target)
  const nowIso = new Date().toISOString()
  const letters = sortFutureLetters(cur.letters.map(l => (
    l.id === idRaw ? { ...l, openedAt: l.openedAt ?? nowIso } : l
  )))
  if (letters.some(l => l.id === idRaw) && JSON.stringify(letters) !== JSON.stringify(cur.letters)) {
    saveStoredJournal(target, { entries: cur.entries, letters })
  }
  return { ok: true, entries: cur.entries, letters }
}

/** 删除一封未来信。 */
export function deleteStoredLetter(idRaw: unknown, file?: string): JournalOpResult<JournalData> {
  if (typeof idRaw !== 'string' || idRaw.trim() === '') return fail('journal/invalid', '缺少信件 id')
  const target = file ?? journalFilePath()
  const cur = loadStoredJournal(target)
  const next: JournalData = { entries: cur.entries, letters: cur.letters.filter(l => l.id !== idRaw) }
  saveStoredJournal(target, next)
  return { ok: true, ...next }
}

/**
 * 客户端 localStorage 缓存与服务端文件双向合并：
 * - entries 按 date 合并，`updatedAt` 新者胜（离线修改也能同步）；
 * - letters 按 id 合并，保留非空 `openedAt`（已拆状态不丢）。
 */
export function mergeStoredJournal(entriesRaw: unknown, lettersRaw: unknown, file?: string): JournalOpResult<JournalData> {
  const target = file ?? journalFilePath()
  const cur = loadStoredJournal(target)
  const localEntries = Array.isArray(entriesRaw) ? entriesRaw : []
  const localLetters = Array.isArray(lettersRaw) ? lettersRaw : []
  const next: JournalData = {
    entries: mergeJournalEntries(cur.entries, localEntries as JournalEntry[]),
    letters: mergeFutureLetters(cur.letters, localLetters as FutureLetter[]),
  }
  saveStoredJournal(target, next)
  return { ok: true, ...next }
}

function toRpc<T>(result: JournalOpResult<T>): JournalRpcResult {
  if (result.ok) {
    const { ok: _ok, ...value } = result
    return { ok: true, value }
  }
  return { ok: false, error: { code: result.code, message: result.message, details: {} } }
}

/**
 * RPC 处理函数（通道 `/almanac-journal`）。file 参数仅供测试注入临时路径。
 * 只处理本机客户端发起的调用，不挂到任何模型工具上。
 */
export function createJournalRpcHandler(file?: string): (endpoint: string, payload: unknown) => Promise<JournalRpcResult> {
  return async (endpoint: string, payload: unknown): Promise<JournalRpcResult> => {
    try {
      const target = file ?? journalFilePath()
      const record = typeof payload === 'object' && payload !== null ? payload as Record<string, unknown> : {}
      if (endpoint === 'list') return { ok: true, value: loadStoredJournal(target) }
      if (endpoint === 'upsertEntry') return toRpc(upsertStoredJournalEntry(record.entry, target))
      if (endpoint === 'deleteEntry') return toRpc(deleteStoredJournalEntry(record.date, target))
      if (endpoint === 'saveLetter') return toRpc(saveStoredLetter(record.letter, target))
      if (endpoint === 'markLetterOpened') return toRpc(markStoredLetterOpened(record.id, target))
      if (endpoint === 'deleteLetter') return toRpc(deleteStoredLetter(record.id, target))
      if (endpoint === 'merge') return toRpc(mergeStoredJournal(record.entries, record.letters, target))
      return { ok: false, error: { code: 'journal/unknown-endpoint', message: `未知操作：${endpoint}`, details: {} } }
    } catch (error) {
      return {
        ok: false,
        error: { code: 'journal/internal', message: error instanceof Error ? error.message : String(error), details: {} },
      }
    }
  }
}
