/**
 * 卦象基础层（0.6.0）：八卦、六十四卦名、互卦/变卦、五行生克。
 *
 * 六爻与梅花易数共用这一层。约定：爻序从下往上（下标 0 = 初爻，5 = 上爻），
 * 1 = 阳，0 = 阴 —— 与《周易》"自下而上"的记法一致，也与画卦顺序一致。
 */

/** 八卦：先天数为 key，lines 自下而上。 */
export interface Trigram {
  /** 先天数 1-8 */
  num: number
  name: string
  /** 卦象符号 */
  symbol: string
  /** 取象：天泽火雷风水山地 */
  nature: string
  wuXing: string
  /** 三爻，自下而上，1 阳 0 阴 */
  lines: readonly number[]
}

export const TRIGRAMS: readonly Trigram[] = [
  { num: 1, name: '乾', symbol: '☰', nature: '天', wuXing: '金', lines: [1, 1, 1] },
  { num: 2, name: '兑', symbol: '☱', nature: '泽', wuXing: '金', lines: [1, 1, 0] },
  { num: 3, name: '离', symbol: '☲', nature: '火', wuXing: '火', lines: [1, 0, 1] },
  { num: 4, name: '震', symbol: '☳', nature: '雷', wuXing: '木', lines: [1, 0, 0] },
  { num: 5, name: '巽', symbol: '☴', nature: '风', wuXing: '木', lines: [0, 1, 1] },
  { num: 6, name: '坎', symbol: '☵', nature: '水', wuXing: '水', lines: [0, 1, 0] },
  { num: 7, name: '艮', symbol: '☶', nature: '山', wuXing: '土', lines: [0, 0, 1] },
  { num: 8, name: '坤', symbol: '☷', nature: '地', wuXing: '土', lines: [0, 0, 0] },
]

/** 按先天数取八卦（1-8）。 */
export function trigramByNum(num: number): Trigram {
  const found = TRIGRAMS.find(item => item.num === num)
  if (found === undefined) throw new Error(`trigram number must be 1-8, got ${String(num)}`)
  return found
}

/** 按三爻（自下而上）取八卦。 */
export function trigramByLines(lines: readonly number[]): Trigram {
  const found = TRIGRAMS.find(item => item.lines.every((value, index) => value === lines[index]))
  if (found === undefined) throw new Error(`no trigram matches lines ${lines.join('')}`)
  return found
}

/**
 * 六十四卦名表：key = 上卦名 + 下卦名。
 *
 * 采用通行卦名（"乾为天""天泽履"式），不用卦序数字：用户认的是名字，序号只有查表时才需要。
 */
const HEXAGRAM_NAMES: Readonly<Record<string, string>> = {
  乾乾: '乾为天', 乾兑: '天泽履', 乾离: '天火同人', 乾震: '天雷无妄', 乾巽: '天风姤', 乾坎: '天水讼', 乾艮: '天山遁', 乾坤: '天地否',
  兑乾: '泽天夬', 兑兑: '兑为泽', 兑离: '泽火革', 兑震: '泽雷随', 兑巽: '泽风大过', 兑坎: '泽水困', 兑艮: '泽山咸', 兑坤: '泽地萃',
  离乾: '火天大有', 离兑: '火泽睽', 离离: '离为火', 离震: '火雷噬嗑', 离巽: '火风鼎', 离坎: '火水未济', 离艮: '火山旅', 离坤: '火地晋',
  震乾: '雷天大壮', 震兑: '雷泽归妹', 震离: '雷火丰', 震震: '震为雷', 震巽: '雷风恒', 震坎: '雷水解', 震艮: '雷山小过', 震坤: '雷地豫',
  巽乾: '风天小畜', 巽兑: '风泽中孚', 巽离: '风火家人', 巽震: '风雷益', 巽巽: '巽为风', 巽坎: '风水涣', 巽艮: '风山渐', 巽坤: '风地观',
  坎乾: '水天需', 坎兑: '水泽节', 坎离: '水火既济', 坎震: '水雷屯', 坎巽: '水风井', 坎坎: '坎为水', 坎艮: '水山蹇', 坎坤: '水地比',
  艮乾: '山天大畜', 艮兑: '山泽损', 艮离: '山火贲', 艮震: '山雷颐', 艮巽: '山风蛊', 艮坎: '山水蒙', 艮艮: '艮为山', 艮坤: '山地剥',
  坤乾: '地天泰', 坤兑: '地泽临', 坤离: '地火明夷', 坤震: '地雷复', 坤巽: '地风升', 坤坎: '地水师', 坤艮: '地山谦', 坤坤: '坤为地',
}

/** 一个完整的卦：上下卦 + 六爻 + 名称。 */
export interface Hexagram {
  /** 上卦（外卦） */
  upper: Trigram
  /** 下卦（内卦） */
  lower: Trigram
  /** 六爻，自下而上（下标 0 = 初爻） */
  lines: number[]
  /** 卦名，如 "天泽履" */
  name: string
  /** 卦象符号，如 "䷉" */
  symbol: string
}

/** 用上下卦构造一个卦（六爻由三爻拼成）。 */
export function makeHexagram(upper: Trigram, lower: Trigram, lines?: number[]): Hexagram {
  const name = HEXAGRAM_NAMES[`${upper.name}${lower.name}`]
  if (name === undefined) throw new Error(`unknown hexagram ${upper.name}${lower.name}`)
  return {
    upper,
    lower,
    lines: lines ?? [...lower.lines, ...upper.lines],
    name,
    symbol: HEXAGRAM_SYMBOLS[`${upper.name}${lower.name}`] ?? '',
  }
}

/**
 * 六十四卦符号（Unicode ䷀-䷿）。
 *
 * 按"上卦、下卦"逐项给出，避免用位运算推导——Unicode 的卦序（马王堆/通行本）与
 * 先天数不同源，推导容易错位。
 */
const HEXAGRAM_SYMBOLS: Readonly<Record<string, string>> = {
  乾乾: '䷀', 乾兑: '䷉', 乾离: '䷌', 乾震: '䷘', 乾巽: '䷫', 乾坎: '䷅', 乾艮: '䷠', 乾坤: '䷋',
  兑乾: '䷪', 兑兑: '䷹', 兑离: '䷰', 兑震: '䷐', 兑巽: '䷛', 兑坎: '䷮', 兑艮: '䷞', 兑坤: '䷬',
  离乾: '䷍', 离兑: '䷥', 离离: '䷝', 离震: '䷔', 离巽: '䷱', 离坎: '䷿', 离艮: '䷷', 离坤: '䷢',
  震乾: '䷡', 震兑: '䷵', 震离: '䷶', 震震: '䷲', 震巽: '䷟', 震坎: '䷧', 震艮: '䷽', 震坤: '䷏',
  巽乾: '䷈', 巽兑: '䷼', 巽离: '䷤', 巽震: '䷩', 巽巽: '䷸', 巽坎: '䷺', 巽艮: '䷴', 巽坤: '䷓',
  坎乾: '䷄', 坎兑: '䷻', 坎离: '䷾', 坎震: '䷂', 坎巽: '䷯', 坎坎: '䷜', 坎艮: '䷦', 坎坤: '䷇',
  艮乾: '䷙', 艮兑: '䷨', 艮离: '䷕', 艮震: '䷚', 艮巽: '䷑', 艮坎: '䷃', 艮艮: '䷳', 艮坤: '䷖',
  坤乾: '䷊', 坤兑: '䷒', 坤离: '䷣', 坤震: '䷗', 坤巽: '䷭', 坤坎: '䷆', 坤艮: '䷎', 坤坤: '䷁',
}

/**
 * 互卦：取本卦的第 2、3、4 爻为下卦，第 3、4、5 爻为上卦。
 * （爻序自下而上，下标 1/2/3 与 2/3/4。）
 */
export function mutualHexagram(hexagram: Hexagram): Hexagram {
  const lower = trigramByLines([hexagram.lines[1], hexagram.lines[2], hexagram.lines[3]])
  const upper = trigramByLines([hexagram.lines[2], hexagram.lines[3], hexagram.lines[4]])
  return makeHexagram(upper, lower)
}

/**
 * 变卦：把指定动爻（1-6，自下而上）的阴阳取反，其余不动。
 * 动爻不合法时抛错，避免静默返回原卦让调用方误以为"没有变化"。
 */
export function changedHexagram(hexagram: Hexagram, movingLine: number): Hexagram {
  if (!Number.isInteger(movingLine) || movingLine < 1 || movingLine > 6) {
    throw new Error(`movingLine must be 1-6, got ${String(movingLine)}`)
  }
  const lines = [...hexagram.lines]
  lines[movingLine - 1] = lines[movingLine - 1] === 1 ? 0 : 1
  const lower = trigramByLines(lines.slice(0, 3))
  const upper = trigramByLines(lines.slice(3, 6))
  return makeHexagram(upper, lower, lines)
}

/**
 * 按多个动爻生成变卦（六爻用；梅花只有一爻动，走 changedHexagram）。
 * 动爻为空时返回原卦。
 */
export function applyMovingLines(hexagram: Hexagram, movingLines: readonly number[]): Hexagram {
  if (movingLines.length === 0) return hexagram
  const lines = [...hexagram.lines]
  for (const movingLine of movingLines) {
    if (!Number.isInteger(movingLine) || movingLine < 1 || movingLine > 6) {
      throw new Error(`movingLine must be 1-6, got ${String(movingLine)}`)
    }
    lines[movingLine - 1] = lines[movingLine - 1] === 1 ? 0 : 1
  }
  return makeHexagram(trigramByLines(lines.slice(3, 6)), trigramByLines(lines.slice(0, 3)), lines)
}

/** 五行相生：木生火、火生土、土生金、金生水、水生木。 */const SHENG: Readonly<Record<string, string>> = {
  木: '火', 火: '土', 土: '金', 金: '水', 水: '木',
}

/** 五行相克：木克土、土克水、水克火、火克金、金克木。 */
const KE: Readonly<Record<string, string>> = {
  木: '土', 土: '水', 水: '火', 火: '金', 金: '木',
}

/**
 * 两个五行的关系（以 a 为主体）。
 *
 * 返回"a 生 b / a 克 b / b 生 a / b 克 a / 同"——只描述方向，不判断吉凶：
 * 体用生克在梅花里确实有传统断法，但那属于解读，不属于卦象本身。
 */
export function wuXingRelation(a: string, b: string): string {
  if (a === b) return `${a}同${b}`
  if (SHENG[a] === b) return `${a}生${b}`
  if (KE[a] === b) return `${a}克${b}`
  if (SHENG[b] === a) return `${b}生${a}`
  if (KE[b] === a) return `${b}克${a}`
  return `${a}与${b}无生克`
}

/** 转成工具输出用的扁平结构（见 types.HexagramBrief）。 */
export function toBrief(hexagram: Hexagram): import('./types.js').HexagramBrief {
  return {
    name: hexagram.name,
    symbol: hexagram.symbol,
    upper: hexagram.upper.name,
    lower: hexagram.lower.name,
    lines: hexagram.lines.join(''),
  }
}

/**
 * 六爻的阴阳标记，按视觉从上到下（上爻在第 1 行）绘制。
 * movingLines 支持单个或多个动爻（梅花一爻动，六爻可能多爻动）。
 */
export function drawLines(lines: readonly number[], movingLines?: number | readonly number[]): string[] {
  const moving = movingLines === undefined
    ? []
    : Array.isArray(movingLines) ? movingLines : [movingLines as number]
  const rows: string[] = []
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const isMoving = moving.includes(index + 1)
    const bar = lines[index] === 1 ? '▅▅▅▅▅' : '▅▅　▅▅'
    rows.push(`${String(index + 1).padStart(2)} ${bar}${isMoving ? '  ○ 动' : ''}`)
  }
  return rows
}
