/**
 * 观音灵签抽签与每日运势的工具入口。
 *
 * 签文数据来自 data/guanyin-100.json（100 签，构建期从开源仓库
 * yumi966/guanyin-lingqian 提取并繁转简，MIT 许可；原文为民间流传版本，
 * 不同庙宇版本存在差异）。运行时零网络请求。
 *
 * 随机性设计（本文件所有随机性仅服务于占卜娱乐，不承担任何安全/加密职能，
 * 可被预测是有意为之——daily 的确定性种子见 fortune-daily.ts）：
 * - draw（摇签）：默认真随机（每次调用结果都不同）；显式传 seed 可复现。
 * - daily（每日运势）：实现在 fortune-daily.ts（0.4.0 抽出，客户端半共用），
 *   这里只做分派。
 */
import { readFileSync } from 'node:fs'
import type { FortuneResult } from './types.js'
import { DISCLAIMER } from './lunar-core.js'
import { dailyFortune } from './fortune-daily.js'
import { pickSign, type SignRecord } from './fortune-core.js'

let signsCache: SignRecord[] | undefined = undefined

/** 懒加载签文数据（路径相对本编译产物：lib/*.js → ../data/guanyin-100.json）。 */
function loadSigns(): SignRecord[] {
  if (signsCache !== undefined) return signsCache
  const dataUrl = new URL('../data/guanyin-100.json', import.meta.url)
  const raw = readFileSync(dataUrl, 'utf8')
  const signs = JSON.parse(raw) as SignRecord[]
  if (!Array.isArray(signs) || signs.length !== 100) {
    throw new Error('fortune data file is corrupted: expected 100 signs')
  }
  signsCache = signs
  return signs
}

/**
 * 摇签：默认真随机（时间+熵）；显式传 seed 可复现同一支签。
 *
 * 抽签算法本身在 fortune-core.ts（无 Node 依赖），客户端面板复用同一份，
 * 保证面板抽到的签与这里、与 `fortune_draw` 工具完全一致。
 */
function drawLot(question: string | undefined, seedInput: number | undefined): FortuneResult {
  const { sign, seed } = pickSign(loadSigns(), question, seedInput)
  return {
    mode: 'draw',
    sign,
    ...(question !== undefined && question.trim() !== '' ? { question } : {}),
    seed,
    disclaimer: DISCLAIMER,
  }
}

/** fortune_draw 工具入口：按 mode 分派。 */
export function fortuneDraw(
  mode: 'daily' | 'draw',
  options: { date?: string; zodiac?: string; question?: string; seed?: number } = {},
): FortuneResult {
  if (mode === 'daily') {
    // daily 的计算体在 fortune-daily.ts（客户端半共用同一份实现）。
    return dailyFortune(options.date, options.zodiac)
  }
  return drawLot(options.question, options.seed)
}
