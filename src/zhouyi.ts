/**
 * 《周易》卦辞 / 爻辞查询（0.29.0）。
 *
 * 数据来自 `data/zhouyi-64.json`（维基文库公版《周易》简体转写，2026-12-19 取）。
 * 口径：
 * - 六爻：静卦只录本卦卦辞；有动爻取对应动爻爻辞；六爻皆变且为乾/坤时补用九/用六；
 * - 梅花：取本卦卦辞 + 动爻爻辞；
 * - 经文只作阅读参考，不代替解读，不下吉凶结论。
 */
import zhouyiData from '../data/zhouyi-64.json' with { type: 'json' }

export interface ZhouyiLine {
  label: string
  text: string
}

export interface ZhouyiEntry {
  judgment: string
  lines: ZhouyiLine[]
  extra?: ZhouyiLine
}

interface ZhouyiFile {
  source: string
  hexagrams: Record<string, ZhouyiEntry>
}

const DATA = zhouyiData as unknown as ZhouyiFile

export function zhouyiSource(): string {
  return DATA.source
}

/**
 * 通行卦名（如 "雷火丰" / "乾为天"）→ 经文短卦名（"丰" / "乾"）。
 * 纯卦为 "X为Y" 取 X；其余去前缀两字（上卦+下卦的自然象）。
 */
export function shortHexagramName(fullName: string): string {
  const idx = fullName.indexOf('为')
  return idx > 0 ? fullName.slice(0, idx) : fullName.slice(2)
}

export function zhouyiEntry(hexagramName: string): { name: string; entry: ZhouyiEntry } | null {
  const short = shortHexagramName(hexagramName)
  const entry = DATA.hexagrams[short]
  return entry === undefined ? null : { name: short, entry }
}

export interface ZhouyiReading {
  /** 短卦名，如 丰 */
  name: string
  judgment: string
  /** 动爻爻辞（按所给爻位自下而上取；六爻皆变且乾坤时为空，改给 yong） */
  moving: ZhouyiLine[]
  /** 用九 / 用六（仅乾坤六爻皆变） */
  yong?: ZhouyiLine
  /** 是否六爻皆变 */
  allMoving: boolean
  /** 底本出处说明 */
  source: string
}

/**
 * 按卦名与动爻位取经文。
 * @param hexagramName 通行卦名（如 "雷火丰"）
 * @param movingLines 动爻位（1–6，自下而上；空数组 = 静卦）
 */
export function zhouyiReading(hexagramName: string, movingLines: readonly number[] = []): ZhouyiReading | null {
  const found = zhouyiEntry(hexagramName)
  if (found === null) return null
  const { name, entry } = found
  const valid = [...new Set(movingLines.filter(n => Number.isInteger(n) && n >= 1 && n <= 6))].sort((a, b) => a - b)
  const allMoving = valid.length === 6
  const yong = allMoving && entry.extra !== undefined ? entry.extra : undefined
  const moving = yong !== undefined
    ? []
    : valid.map(position => entry.lines[position - 1]).filter((line): line is ZhouyiLine => line !== undefined)
  return {
    name,
    judgment: entry.judgment,
    moving,
    ...(yong !== undefined ? { yong } : {}),
    allMoving,
    source: DATA.source,
  }
}

/** 纯文本摘要（供模型提问 / 复制用）：卦辞 + 动爻爻辞或静卦说明。 */
export function zhouyiReadingText(hexagramName: string, movingLines: readonly number[] = []): string {
  const reading = zhouyiReading(hexagramName, movingLines)
  if (reading === null) return ''
  const parts = [`${reading.name}卦卦辞：${reading.judgment}`]
  if (reading.yong !== undefined) {
    parts.push(`六爻皆变，${reading.yong.label}：${reading.yong.text}`)
  } else if (reading.moving.length === 0) {
    parts.push('六爻皆静，依传统只录卦辞。')
  } else {
    for (const line of reading.moving) parts.push(`${line.label}：${line.text}`)
  }
  return parts.join('\n')
}
