/**
 * 日历事件的服务端持久化与 RPC 处理（0.18.0）。
 *
 * 只被服务端入口（index.ts）引入：用 node:fs 读写插件自有 JSON 文件
 * （`$DSH_HOME/almanac-calendar.json`，缺省 `~/.dsh/almanac-calendar.json`），
 * 临时文件 + rename 原子替换。不依赖宿主内部存储包，旧宿主也能用。
 *
 * RPC 通道 `/almanac-calendar`（经 ctx.connection.rpc.handle 注册，由客户端
 * ctx.connection.rpc.call 调用）：endpoint = list | add | remove。
 */
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  MAX_EVENTS,
  normalizeEventInput,
  normalizeStoredEvent,
  type CalendarEvent,
} from './calendar-core.js'

/** RPC 结果形状：与宿主 ConnectionRpcHandlerResult 的结构兼容（ok/value 或 ok/error）。 */
export type CalendarRpcResult =
  | { ok: true; value: unknown }
  | { ok: false; error: { code: string; message: string; details: Record<string, unknown> } }

function fail(code: string, message: string): CalendarRpcResult {
  return { ok: false, error: { code, message, details: {} } }
}

/** 日程文件路径：优先 $DSH_HOME，否则 ~/.dsh。 */
export function calendarFilePath(): string {
  const env = process.env.DSH_HOME
  const home = typeof env === 'string' && env.trim() !== '' ? env.trim() : join(homedir(), '.dsh')
  return join(home, 'almanac-calendar.json')
}

/** 读取事件列表：文件不存在/损坏/字段非法都安全降级为空列表或跳过坏记录，绝不抛错。 */
export function loadCalendarEvents(file: string): CalendarEvent[] {
  let raw: string
  try {
    raw = readFileSync(file, 'utf8')
  } catch {
    return []
  }
  try {
    const parsed = JSON.parse(raw) as unknown
    const list = Array.isArray(parsed)
      ? parsed
      : (typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { events?: unknown }).events)
        ? (parsed as { events: unknown[] }).events
        : [])
    return list.map(normalizeStoredEvent).filter((event): event is CalendarEvent => event !== null)
  } catch {
    return []
  }
}

/** 原子写回（临时文件 + rename）。目录不存在时先创建。 */
function saveCalendarEvents(file: string, events: readonly CalendarEvent[]): void {
  mkdirSync(dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  writeFileSync(tmp, `${JSON.stringify({ version: 1, events }, null, 2)}\n`, 'utf8')
  renameSync(tmp, file)
}

/**
 * 生成 RPC 处理函数。file 参数仅供测试注入临时路径。
 * 宿主 ConnectionRpcHandler 的签名是 (endpoint, payload, signal, peer)，
 * 这里只消费前两个参数，其余忽略。
 */
export function createCalendarRpcHandler(file: string = calendarFilePath()): (
  endpoint: string,
  payload: unknown,
) => Promise<CalendarRpcResult> {
  return async (endpoint: string, payload: unknown): Promise<CalendarRpcResult> => {
    try {
      if (endpoint === 'list') {
        return { ok: true, value: { events: loadCalendarEvents(file) } }
      }
      if (endpoint === 'add') {
        const parsed = normalizeEventInput(payload)
        if (!parsed.ok) return fail('calendar/invalid', parsed.message)
        const events = loadCalendarEvents(file)
        if (events.length >= MAX_EVENTS) return fail('calendar/full', `最多保存 ${MAX_EVENTS} 条日程`)
        const event: CalendarEvent = {
          id: `ev-${randomUUID().slice(0, 8)}`,
          ...parsed.value,
          createdAt: new Date().toISOString(),
        }
        saveCalendarEvents(file, [...events, event])
        return { ok: true, value: { event } }
      }
      if (endpoint === 'remove') {
        const id = typeof payload === 'object' && payload !== null
          ? (payload as { id?: unknown }).id
          : undefined
        if (typeof id !== 'string' || id.trim() === '') return fail('calendar/invalid', '缺少日程 id')
        const events = loadCalendarEvents(file)
        const next = events.filter(event => event.id !== id)
        if (next.length === events.length) return fail('calendar/not-found', '日程不存在')
        saveCalendarEvents(file, next)
        return { ok: true, value: { removed: id } }
      }
      return fail('calendar/unknown-endpoint', `未知操作：${endpoint}`)
    } catch (error) {
      return fail('calendar/internal', error instanceof Error ? error.message : String(error))
    }
  }
}
