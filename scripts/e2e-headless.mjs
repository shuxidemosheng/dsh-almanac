#!/usr/bin/env node
/**
 * 真实 dsh 运行时 e2e 驱动（almanac 版）。
 *
 * 结构照抄 dsh-skill-doctor/scripts/e2e-headless.mjs 的成熟模式：
 *   1. 生成临时 patch：官方 deepseek-account 通道（用本机已登录账号，不依赖本地网关）；
 *   2. spawn Electron node 模式，headless profile + --json 逐行读事件；
 *   3. 断言四个场景确实调用了对应工具、结果内容正确；
 *   4. 证据（事件流、stderr、patch）落到 scripts/e2e/out/<runId>/。
 *
 * 用法：node scripts/e2e-headless.mjs [--case today,pick,bazi,fortune,daily] [--timeout 240]
 * 退出码：0 全过 / 1 有失败 / 2 前置缺失。
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

const DSH_EXE = process.env.DSH_EXE ?? 'D:/DeepSeek Harness/DeepSeek Harness.exe'
const DSH_CLI_JS = process.env.DSH_CLI_JS
  ?? 'D:/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js'

const OPTIONS = {
  ids: [],
  timeoutMs: Number(process.env.E2E_TIMEOUT ?? 240) * 1000,
  profile: 'headless',
  accountModel: process.env.E2E_ACCOUNT_MODEL ?? 'deepseek-flash',
  outDir: join(import.meta.dirname, 'e2e', 'out'),
}

// —— 用例定义：task → 期望的 tool 名与结果关键字 ——

const CASES = [
  {
    id: 'today',
    task: '帮我看看今天黄历上宜什么、忌什么，用 almanac_today 工具查一下再回答。',
    tool: 'almanac_today',
    resultMustContain: ['宜', '忌'],
  },
  {
    id: 'pick',
    task: '我想 2026-12-01 到 2026-12-31 之间搬家，用择日工具帮我看看哪些日子合适。',
    tool: 'almanac_pick_day',
    resultMustContain: ['移徙'],
  },
  {
    id: 'bazi',
    task: '排个八字：公历 1998年8月23日 14点30分，男。用排盘工具算，别自己心算。',
    tool: 'bazi_chart',
    resultMustContain: ['戊寅'],
  },
  {
    id: 'fortune',
    task: '给我抽一支观音灵签，问事业。用 fortune_draw。',
    tool: 'fortune_draw',
    resultMustContain: ['签'],
  },
  {
    id: 'daily',
    // 宽松用例：模型可能走 fortune_draw 也可能先查黄历，只要求最终有回答。
    task: '属马的今天运势怎么样？',
    tool: null,
    resultMustContain: [],
  },
]

function parseArgs(argv) {
  const options = { ...OPTIONS }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const next = () => argv[++i]
    if (arg === '--case') options.ids.push(...String(next() ?? '').split(',').filter(Boolean))
    else if (arg === '--timeout') options.timeoutMs = Number(next() ?? 240) * 1000
    else if (arg === '--profile') options.profile = String(next())
    else if (arg === '--account-model') options.accountModel = String(next())
    else throw new Error(`unknown option: ${arg}`)
  }
  return options
}

/** 极简 YAML 序列化（标量统一加引号，Windows 反斜杠必须转义）。 */
function toYaml(value, indent = 0) {
  const pad = ' '.repeat(indent)
  const scalar = item => `"${String(item).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
        // 首行内联到 "- " 后，续行缩进 +2 对齐到首行内容之下。
        const parts = toYaml(item, indent + 2).split('\n')
        return [`${pad}- ${String(parts[0]).trimStart()}`, ...parts.slice(1)].join('\n')
      }
      return `${pad}- ${toYaml(item, 0).trimStart()}`
    }).join('\n')
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).map(([key, item]) => {
      if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
        return `${pad}${key}:\n${toYaml(item, indent + 2)}`
      }
      return `${pad}${key}: ${scalar(item)}`
    }).join('\n')
  }
  return `${pad}${scalar(value)}`
}

/** 官方账户通道：重新打开 credentials/authorization/deepseek-account 并路由默认模型。 */
function buildPatch(accountModel) {
  const entries = [
    { id: 'credentials', name: '@deepseek-ai/dsh-credentials-local', disabled: false },
    { id: 'authorization', name: '@deepseek-ai/dsh-authorization', disabled: false },
    { id: 'deepseek-account', name: '@deepseek-ai/dsh-deepseek-account-platform', disabled: false },
    { id: 'agent-default-model', name: '@deepseek-ai/dsh-agent-default-model', config: { provider: 'deepseek-account', model: accountModel } },
  ]
  // 逐条包一层 [entry] 再渲染：保证每条都是独立的 "- " 列表项。
  return entries.map(entry => toYaml([entry]).trimEnd()).join('\n') + '\n'
}

/** 账户通道探针：本机必须存在 deepseek 账号授权。 */
function hasAccountGrant() {
  const file = join(homedir(), '.dsh', '.credentials.yaml')
  if (!existsSync(file)) return false
  try {
    return readFileSync(file, 'utf8').includes('deepseek-account-platform/')
  } catch {
    return false
  }
}

/** 跑一次 headless；返回事件流、stderr、退出码。 */
function runHeadless({ patchPath, task, timeoutMs }) {
  return new Promise((resolve) => {
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
    const child = spawn(DSH_EXE, [
      '--expose-internals', DSH_CLI_JS,
      // --patch 是启动器 flag，必须排在第一个 app flag（--json）之前。
      '--profile', OPTIONS.profile,
      '--patch', patchPath,
      '--json',
      '-',
    ], { env, cwd: import.meta.dirname, windowsHide: true })

    const events = []
    const rawLines = []
    let stderr = ''
    let buffer = ''
    let timedOut = false
    const started = Date.now()

    const timer = setTimeout(() => {
      timedOut = true
      // taskkill /T 才能带走 Electron 派生的子进程。
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true })
    }, timeoutMs)

    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk) => {
      buffer += chunk
      let index = buffer.indexOf('\n')
      while (index >= 0) {
        const line = buffer.slice(0, index).replace(/\r$/, '')
        buffer = buffer.slice(index + 1)
        if (line.trim().length > 0) {
          rawLines.push(line)
          try {
            events.push({ at: Date.now(), event: JSON.parse(line) })
          } catch {
            events.push({ at: Date.now(), raw: line })
          }
        }
        index = buffer.indexOf('\n')
      }
    })
    child.stderr.setEncoding('utf8')
    child.stderr.on('data', (chunk) => { stderr += chunk })
    child.on('error', (error) => {
      clearTimeout(timer)
      resolve({ exitCode: -1, events, rawLines, stderr: `${stderr}\n${error.message}`, timedOut })
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({ exitCode: code ?? -1, events, rawLines, stderr, timedOut })
    })

    child.stdin.end(task, 'utf8')
  })
}

function pick(object, keys) {
  for (const key of keys) {
    if (object?.[key] !== undefined) return object[key]
  }
  return undefined
}

function summarizeEvents(events) {
  const calls = []
  const results = []
  let finalText = ''
  for (const item of events) {
    if (item.event === undefined) continue
    const type = pick(item.event, ['type', 'kind', 'event'])
    if (type === 'tool_call') {
      calls.push({
        tool: pick(item.event, ['tool', 'name', 'toolName']),
        input: pick(item.event, ['input', 'arguments', 'args']),
      })
    } else if (type === 'tool_result') {
      results.push(pick(item.event, ['result', 'content', 'output']))
    } else if (type === 'final') {
      const text = pick(item.event, ['text', 'message', 'content'])
      if (typeof text === 'string') finalText = text
    }
  }
  return { calls, results, finalText }
}

/** 把工具结果统一成可读文本（数组/对象都转 JSON 字符串）。 */
function resultTextOf(result) {
  if (result === undefined) return ''
  if (typeof result === 'string') return result
  if (Array.isArray(result)) return result.map(item => (typeof item === 'string' ? item : JSON.stringify(item))).join('\n')
  const text = pick(result, ['text', 'content', 'output'])
  return typeof text === 'string' ? text : JSON.stringify(result)
}

// —— 主流程 ——

const options = parseArgs(process.argv.slice(2))

if (!hasAccountGrant()) {
  console.error('[e2e] 前置缺失：本机没有 deepseek 账号授权（~/.dsh/.credentials.yaml 无 deepseek-account-platform/）')
  console.error('[e2e] 请先在桌面端登录 DeepSeek 账号，或用 E2E_PROVIDER=gateway 的自建网关通道。')
  process.exit(2)
}

const cases = options.ids.length > 0 ? CASES.filter(c => options.ids.includes(c.id)) : CASES
if (cases.length === 0) {
  console.error(`[e2e] 未知用例：${options.ids.join(',')}（可用：${CASES.map(c => c.id).join(',')}）`)
  process.exit(2)
}

const patch = buildPatch(options.accountModel)
const runId = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const evidenceDir = join(options.outDir, runId)
await mkdir(evidenceDir, { recursive: true })
const patchPath = join(evidenceDir, 'patch.yml')
await writeFile(patchPath, patch, 'utf8')

let failed = 0
for (const item of cases) {
  process.stdout.write(`[e2e] ${item.id}: ${item.task.slice(0, 40)}... `)
  const run = await runHeadless({ patchPath, task: item.task, timeoutMs: options.timeoutMs })
  const summary = summarizeEvents(run.events)
  const executionText = summary.results.map(resultTextOf).join('\n')
  const failures = []

  if (run.timedOut) failures.push(`超时（>${Math.round(options.timeoutMs / 1000)}s）`)
  else if (run.exitCode !== 0) failures.push(`退出码 ${run.exitCode}`)
  if (item.tool !== null && !summary.calls.some(call => call.tool === item.tool)) {
    failures.push(`未调用 ${item.tool}（实际调用：${summary.calls.map(c => c.tool ?? '?').join(', ') || '无'}）`)
  }
  for (const needle of item.resultMustContain) {
    if (!executionText.includes(needle) && !summary.finalText.includes(needle)) {
      failures.push(`结果里没有 "${needle}"`)
    }
  }
  if (summary.finalText.length === 0 && failures.length === 0) failures.push('模型没有任何 final 输出')

  await writeFile(join(evidenceDir, `${item.id}.events.json`), JSON.stringify(run.events, null, 2), 'utf8')
  await writeFile(join(evidenceDir, `${item.id}.stderr.txt`), run.stderr, 'utf8')

  if (failures.length > 0) {
    failed++
    console.log(`FAIL — ${failures.join('; ')}`)
  } else {
    const tools = summary.calls.map(c => c.tool ?? '?').join(', ') || '无工具'
    console.log(`OK — tools: ${tools}`)
  }
}

await writeFile(join(evidenceDir, 'summary.json'), JSON.stringify({ runId, failed, total: cases.length }, null, 2), 'utf8')
console.log(`[e2e] 证据目录：${evidenceDir}`)
process.exit(failed === 0 ? 0 : 1)
