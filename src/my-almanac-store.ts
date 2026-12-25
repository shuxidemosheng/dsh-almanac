/**
 * 「我的黄历」服务端持久化与 RPC（0.32.0）。
 *
 * 为什么存服务端文件而不是浏览器 localStorage：
 * - 卡片浮窗（通过宿主通用 RPC 调用）与对话里的模型工具（`my_almanac`）
 *   共用同一份本机档案；若只存 localStorage，模型工具读不到。
 * - 文件位于 `$DSH_HOME/almanac-profile.json`（缺省 `~/.dsh/almanac-profile.json`），
 *   与日程文件同级，纯本地读写，不联网。
 *
 * 写入格式：`{ version: 1, self?: ..., relatives: [...] }`；读取容错：损坏/缺失返回空档案。
 */
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { normalizeProfile, type MyProfile } from './my-almanac-core.js'

export type ProfileRpcResult =
  | { ok: true; value: unknown }
  | { ok: false; error: { code: string; message: string; details: Record<string, unknown> } }

export type ProfileOpResult =
  | { ok: true; profile: MyProfile }
  | { ok: false; code: string; message: string }

/** 档案文件路径：优先 $DSH_HOME，否则 ~/.dsh。每次调用现读环境变量（测试可改 env）。 */
export function profileFilePath(): string {
  const env = process.env.DSH_HOME
  const home = typeof env === 'string' && env.trim() !== '' ? env.trim() : join(homedir(), '.dsh')
  return join(home, 'almanac-profile.json')
}

/** 空档案常量函数（每次新建，避免调用方改动共享引用）。 */
export function emptyProfile(): MyProfile {
  return { relatives: [] }
}

/** 读取档案：文件不存在/JSON 损坏/结构非法时返回空档案（不抛错）；坏条目由 normalizeProfile 拦截。 */
export function loadProfile(file?: string): MyProfile {
  const target = file ?? profileFilePath()
  let text: string
  try {
    text = readFileSync(target, 'utf8')
  } catch {
    return emptyProfile()
  }
  try {
    const parsed = JSON.parse(text) as unknown
    const normalized = normalizeProfile(parsed, () => randomUUID().slice(0, 8))
    return normalized.ok ? normalized.value : emptyProfile()
  } catch {
    return emptyProfile()
  }
}

/** 原子写回档案（先写 .tmp 再 rename，避免中途断电/强杀留下半截 JSON）。 */
export function saveProfile(profile: MyProfile, file?: string): void {
  const target = file ?? profileFilePath()
  mkdirSync(dirname(target), { recursive: true })
  const tmp = `${target}.tmp`
  writeFileSync(tmp, `${JSON.stringify({ version: 1, ...profile }, null, 2)}\n`, 'utf8')
  renameSync(tmp, target)
}

/** 校验并保存档案输入（供 RPC 与 my_almanac 工具复用）。 */
export function updateProfile(input: unknown, file?: string): ProfileOpResult {
  const parsed = normalizeProfile(input, () => randomUUID().slice(0, 8))
  if (!parsed.ok) return { ok: false, code: 'profile/invalid', message: parsed.message }
  try {
    saveProfile(parsed.value, file)
  } catch (error) {
    return { ok: false, code: 'profile/io', message: `保存档案失败：${error instanceof Error ? error.message : String(error)}` }
  }
  return { ok: true, profile: parsed.value }
}

/**
 * 生成 RPC 处理函数（通道 `/almanac-profile`）。
 * 端点：
 * - `get`：返回 `{ profile }`
 * - `save`：payload 为完整档案 `{ self?, relatives }`（整体替换，先读后合并的责任在调用方）
 */
export function createProfileRpcHandler(file?: string): (endpoint: string, payload: unknown) => Promise<ProfileRpcResult> {
  return async (endpoint: string, payload: unknown): Promise<ProfileRpcResult> => {
    if (endpoint === 'get') {
      return { ok: true, value: { profile: loadProfile(file) } }
    }
    if (endpoint === 'save') {
      const result = updateProfile(payload, file)
      if (result.ok) return { ok: true, value: { profile: result.profile } }
      return { ok: false, error: { code: result.code, message: result.message, details: {} } }
    }
    return { ok: false, error: { code: 'profile/unknown-endpoint', message: `未知端点：${endpoint}`, details: {} } }
  }
}
