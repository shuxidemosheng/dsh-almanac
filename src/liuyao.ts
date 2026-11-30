/**
 * 六爻·摇卦（0.6.0）：三枚铜钱掷六次，自初爻至上爻。
 *
 * 数值约定（通行记法）：9 老阳（三背）、8 少阴（二背一字）、7 少阳（一背二字）、6 老阴（三字）。
 * 老阳老阴为动爻，动则变。
 *
 * **范围说明（重要）**：这里只做"起卦"——摇出本卦、标出动爻、给出变卦。
 * 不装纳甲、不排六亲、不配六神世应。原因是那套表（八宫归属、每卦每爻干支、六亲六神）
 * 数据量大且错一处无从核对，用户拿到的会是一个"看起来专业但错了也不知道"的盘，
 * 比不给更糟。要看六亲世应，建议对照专业排盘软件；本工具的定位是"把卦象本身算准"。
 */
import { applyMovingLines, makeHexagram, toBrief, trigramByLines } from './gua.js'
import type { LiuyaoLine, LiuyaoResult } from './types.js'

/** 数值 → 传统名称。 */
const LINE_NAMES: Readonly<Record<number, string>> = {
  9: '老阳（三背）',
  8: '少阴（二背一字）',
  7: '少阳（一背二字）',
  6: '老阴（三字）',
}

const LIUYAO_NOTE = '六爻只完成起卦（本卦/动爻/变卦），未装纳甲六亲与六神世应；若为程序摇卦，代表性与亲手摇卦不同，仅供娱乐与卦象推演练习。'

/**
 * 掷一爻：三枚铜钱，背面数决定老/少。
 * 三背 = 9（老阳），二背 = 8（少阴），一背 = 7（少阳），零背 = 6（老阴）。
 */
function tossLine(): number {
  let backs = 0
  for (let coin = 0; coin < 3; coin += 1) {
    if (Math.random() < 0.5) backs += 1
  }
  if (backs === 3) return 9
  if (backs === 2) return 8
  if (backs === 1) return 7
  return 6
}

/**
 * 起卦。
 *
 * @param values 六爻数值（6-9），自初爻至上爻；省略则由程序摇卦
 */
export function buildLiuyao(values?: readonly number[]): LiuyaoResult {
  const random = values === undefined
  const raw: number[] = random ? Array.from({ length: 6 }, () => tossLine()) : [...values]

  if (raw.length !== 6) {
    throw new Error(`liuyao needs exactly 6 line values, got ${raw.length}`)
  }
  for (const value of raw) {
    if (![6, 7, 8, 9].includes(value)) {
      throw new Error(`each line value must be 6/7/8/9, got ${String(value)}`)
    }
  }

  const lines: LiuyaoLine[] = raw.map((value, index) => ({
    position: index + 1,
    value,
    yinYang: value === 7 || value === 9 ? '阳' : '阴',
    moving: value === 6 || value === 9,
    description: LINE_NAMES[value],
  }))

  // 本卦：老阳(9)/少阳(7) 为阳，老阴(6)/少阴(8) 为阴。
  const yinYangLines = raw.map(value => (value === 7 || value === 9 ? 1 : 0))
  const original = makeHexagram(
    trigramByLines(yinYangLines.slice(3, 6)),
    trigramByLines(yinYangLines.slice(0, 3)),
    yinYangLines,
  )

  const movingLines = lines.filter(line => line.moving).map(line => line.position)

  return {
    lines,
    original: toBrief(original),
    ...(movingLines.length > 0 ? { changed: toBrief(applyMovingLines(original, movingLines)) } : {}),
    movingLines,
    random,
    note: LIUYAO_NOTE,
  }
}
