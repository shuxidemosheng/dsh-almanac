/**
 * 观音灵签抽签与每日运势。
 *
 * 签文数据来自 data/guanyin-100.json（100 签，构建期从开源仓库
 * yumi966/guanyin-lingqian 提取并繁转简，MIT 许可；原文为民间流传版本，
 * 不同庙宇版本存在差异）。运行时零网络请求。
 *
 * 随机性设计（本文件所有随机性仅服务于占卜娱乐，不承担任何安全/加密职能，
 * 可被预测是有意为之——见 daily 的确定性种子）：
 * - draw（摇签）：默认真随机（每次调用结果都不同）；显式传 seed 可复现。
 * - daily（每日运势）：种子 = hash(日期 + 生肖)，同一天同一生肖恒定——
 *   "今日运势"就该一天一变、稳定一整天。分数不是纯随机，主要权重来自
 *   当日黄历（黄道/黑道、建除十二神、冲煞），随机抖动只做微调。
 */
import { readFileSync } from 'node:fs'
import type { DailyBasis, FortuneItem, FortuneResult, FortuneSign } from './types.js'
import { DISCLAIMER, buildAlmanac, zodiacLabel } from './lunar-core.js'

interface SignRecord {
  id: number
  title: string
  level: string
  poem: string
  gloss: string
  xiang: string
  items: Record<string, string>
}

let signsCache: SignRecord[] | undefined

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

/** FNV-1a 32 位字符串散列——把 (日期|生肖|问题) 压成种子。 */
function hashSeed(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  // 无符号化，避免 JS 位运算的负数干扰。
  return hash >>> 0
}

/** mulberry32：小型确定性 PRNG，同一种子产生完全一致的序列。 */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 把签文记录转成输出形状（items 对象 → 键值对数组）。 */
function toSignOut(record: SignRecord): FortuneSign {
  const items: FortuneItem[] = Object.entries(record.items ?? {}).map(([key, value]) => ({ key, value }))
  return {
    number: record.id,
    title: record.title,
    level: record.level ?? '',
    // 数据文件里 poem 是 "，" 连接的整行，输出按句拆回数组便于渲染。
    poem: (record.poem ?? '').split('，'),
    gloss: record.gloss ?? '',
    xiang: record.xiang ?? '',
    items,
  }
}

/** 建除十二神的吉凶倾向（传统歌诀：成开皆可用，破闭不相当……）。 */
const ZHIXING_LUCK: Readonly<Record<string, number>> = {
  除: 1, 危: 1, 定: 1, 执: 1,
  成: 1, 开: 1,
  建: 0, 满: 0, 平: 0, 收: 0,
  破: -1, 闭: -1,
}

/** 每日运势档位（score 1-5）。 */
const RATINGS = ['', '低调行事', '谨慎为上', '平稳', '顺遂', '大吉'] as const

/**
 * 每日运势：黄历因子为主、确定性抖动为辅。
 * - 黄道 +2 / 黑道 0；天神吉 +1
 * - 建除：除危定执成开 +1，建满平收 0，破闭 -1
 * - 生肖被当日冲煞冲到 → 直接压到 2 分（冲煞日不宜大事）
 * - 种子抖动 ±0.5 后取整，同日同生肖恒定。
 */
function dailyFortune(date: string | undefined, zodiac: string | undefined, seedInput: number | undefined): FortuneResult {
  const almanac = buildAlmanac(date)
  const dateStr = almanac.date
  // daily 模式忽略外部 seed：确定性来自 (日期, 生肖) 本身，保证"同日同势"。
  const seed = hashSeed(`${dateStr}|${zodiac ?? '-'}`)
  const rand = mulberry32(seed)

  let score = 3
  if (almanac.tianShenType === '黄道') score += 2
  if (almanac.tianShenLuck === '吉') score += 1
  score += ZHIXING_LUCK[almanac.zhiXing] ?? 0
  // 生肖被冲：当日该生肖大事勿用。
  const clashed = zodiac !== undefined && almanac.chongSha.zodiac === zodiac
  if (clashed) score = 2
  score += Math.round(rand() * 2 - 1) * 0.5
  score = Math.min(5, Math.max(1, Math.round(score)))

  const advice: string[] = []
  if (clashed) {
    advice.push(`今日冲${almanac.chongSha.zodiac}（煞${almanac.chongSha.sha}），属${zodiac}者大事勿用，重要安排尽量避开。`)
  } else if (zodiac !== undefined) {
    advice.push(`今日冲${almanac.chongSha.zodiac}，与属${zodiac}者无冲。`)
  }
  if (almanac.yi.length > 0 && almanac.yi[0] !== '无') {
    advice.push(`今日宜：${almanac.yi.slice(0, 5).join('、')}。`)
  }
  if (almanac.ji.length > 0 && almanac.ji[0] !== '无') {
    advice.push(`今日忌：${almanac.ji.slice(0, 5).join('、')}。`)
  }

  const basis: DailyBasis = {
    tianShen: almanac.tianShen,
    tianShenType: almanac.tianShenType,
    zhiXing: almanac.zhiXing,
    chongZodiac: almanac.chongSha.zodiac,
    sha: almanac.chongSha.sha,
  }
  const summary = clashed
    ? `今日${almanac.tianShenType}（${almanac.tianShen}），冲${almanac.chongSha.zodiac}煞${almanac.chongSha.sha}——属${zodiacLabel(zodiac ?? '')}正撞冲煞，宜守不宜攻。`
    : `今日${almanac.tianShenType}（${almanac.tianShen}）值${almanac.zhiXing}日，综合冲煞与建除，${zodiac !== undefined ? `属${zodiacLabel(zodiac)}者` : '整体'}运势${RATINGS[score]}。`

  return {
    mode: 'daily',
    date: dateStr,
    ...(zodiac !== undefined ? { zodiac } : {}),
    score,
    stars: '★'.repeat(score) + '☆'.repeat(5 - score),
    rating: RATINGS[score],
    summary,
    advice,
    basis,
    seed,
    disclaimer: DISCLAIMER,
  }
}

/** 摇签：默认真随机（时间+熵）；显式传 seed 可复现同一支签。 */
function drawLot(question: string | undefined, seedInput: number | undefined): FortuneResult {
  let seed: number
  if (seedInput !== undefined) {
    if (!Number.isInteger(seedInput) || seedInput < 0) {
      throw new Error('seed must be a non-negative integer')
    }
    seed = seedInput
  } else {
    seed = (Date.now() ^ hashSeed(question ?? '')) >>> 0
  }
  const rand = mulberry32(seed)
  const signs = loadSigns()
  const index = Math.floor(rand() * signs.length)
  const sign = toSignOut(signs[index])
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
    return dailyFortune(options.date, options.zodiac, options.seed)
  }
  return drawLot(options.question, options.seed)
}
