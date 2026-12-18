/**
 * 每日运势的纯计算（0.4.0 从 fortune.ts 抽出）。
 *
 * 不依赖签文 JSON、node:fs——宿主半（fortune.ts）与客户端半（client.tsx 的
 * 打卡面）共用这一份实现，保证"工具输出"与"卡片打卡"永远同一套分数。
 *
 * 随机性设计（仅服务于占卜娱乐，可被预测是有意为之——见确定性种子）：
 * 种子 = FNV-1a(日期 + 生肖)，同一天同一生肖恒定；分数主要权重来自当日黄历
 * （黄道/黑道、建除十二神、冲煞），随机抖动只做微调。
 */
import type { DailyBasis, DailyFortuneResult } from './types.js'
import { DISCLAIMER, buildAlmanac, zodiacLabel } from './lunar-core.js'
import { dailyQuote } from './quotes.js'

/** FNV-1a 32 位字符串散列——把 (日期|生肖|问题) 压成种子。 */
export function hashSeed(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  // 无符号化，避免 JS 位运算的负数干扰。
  return hash >>> 0
}

/** mulberry32：小型确定性 PRNG，同一种子产生完全一致的序列。 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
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
export function dailyFortune(date: string | undefined, zodiac: string | undefined): DailyFortuneResult {
  const almanac = buildAlmanac(date)
  const dateStr = almanac.date
  // 确定性来自 (日期, 生肖) 本身，保证"同日同势"，外部 seed 一律忽略。
  const seed = hashSeed(`${dateStr}|${zodiac ?? '-'}`)
  const rand = mulberry32(seed)

  let score = 3
  if (almanac.tianShenType === '黄道') score += 2
  if (almanac.tianShenLuck === '吉') score += 1
  score += ZHIXING_LUCK[almanac.zhiXing] ?? 0
  // 生肖被冲：当日该生肖大事勿用。
  const clashed = zodiac !== undefined && almanac.chongSha.zodiac === zodiac
  if (clashed) score = 2
  // 娱乐性抖动，非安全随机：结果可预测是本功能的确定性要求（同日同生肖恒定），
  // 不要改用 crypto/secrets 随机——那会破坏"同日同势"。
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
    // 0.15.0：与打卡面同一句古语，供对话里引用原文与出处（不杜撰）。
    quote: dailyQuote(dateStr),
    disclaimer: DISCLAIMER,
  }
}
