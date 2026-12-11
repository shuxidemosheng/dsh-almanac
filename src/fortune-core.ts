/**
 * 灵签纯逻辑（0.8.0）：签文整形与抽签。
 *
 * 与 `fortune.ts` 的分工：
 *   · `fortune.ts` 负责从磁盘读 `data/guanyin-100.json`（Node 环境，用 readFileSync）
 *   · 本文件只处理「给定签库 + 种子 → 抽出一支签」，不碰任何 Node API
 *
 * 拆开的理由：客户端面板（浏览器环境）不能 import `fortune.ts`——
 * 它顶层 `import { readFileSync } from 'node:fs'`，进 bundle 后加载即失败。
 * 把算法抽到无 Node 依赖的本文件后，面板与 `/lingqian` 命令、`fortune_draw` 工具
 * 调用的是同一份抽签逻辑，结果必然一致。
 */
import { hashSeed, mulberry32 } from './fortune-daily.js'
import type { FortuneItem, FortuneSign } from './types.js'

/** 签文原始记录，形状与 data/guanyin-100.json 的元素一致。 */
export interface SignRecord {
  id: number
  title: string
  level: string
  poem: string
  gloss: string
  xiang: string
  items: Record<string, string>
}

/**
 * 签文记录 → 输出形状。
 *
 * 主要做两件事：
 *   1. items 从对象转成有序的键值对数组（保持数据文件里的书写顺序）
 *   2. poem 在数据文件里是「，」连接的整行，按句拆回数组，便于逐句渲染
 */
export function toSignOut(record: SignRecord): FortuneSign {
  const items: FortuneItem[] = Object.entries(record.items ?? {}).map(([key, value]) => ({ key, value }))
  return {
    number: record.id,
    title: record.title,
    level: record.level ?? '',
    poem: (record.poem ?? '').split('，'),
    gloss: record.gloss ?? '',
    xiang: record.xiang ?? '',
    items,
  }
}

/**
 * 抽一支签。
 *
 * 种子规则与工具保持一致：
 *   · 显式传 seed → 用它（同一 seed 永远抽到同一支，便于复现）
 *   · 不传 → `Date.now() ^ hashSeed(question)`，即"真随机 + 问题参与"
 *
 * @param signs 签库（100 条），由调用方提供：服务端从文件读，客户端从打包的 JSON 来
 * @param question 所问之事，可不填
 * @param seedInput 指定种子，可不填
 */
export function pickSign(
  signs: SignRecord[],
  question: string | undefined,
  seedInput: number | undefined,
): { sign: FortuneSign; seed: number } {
  let seed: number
  if (seedInput !== undefined) {
    if (!Number.isInteger(seedInput) || seedInput < 0) {
      throw new Error('seed must be a non-negative integer')
    }
    seed = seedInput
  } else {
    seed = (Date.now() ^ hashSeed(question ?? '')) >>> 0
  }
  if (signs.length === 0) throw new Error('sign library is empty')

  const rand = mulberry32(seed)
  const index = Math.floor(rand() * signs.length)
  const bounded = Math.min(Math.max(index, 0), signs.length - 1)
  return { sign: toSignOut(signs[bounded]), seed }
}
