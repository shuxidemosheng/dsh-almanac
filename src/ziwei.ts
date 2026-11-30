/**
 * 紫微斗数排盘（0.6.0）。
 *
 * 实现范围（刻意收窄，理由见下）：
 *   定命宫/身宫、五行局、十二宫、十四主星、四化，
 *   以及左辅右弼、文昌文曲、天魁天钺、禄存、擎羊、陀罗。
 *
 * **未实现**：火星铃星与地空地劫（各家起法差异大，容易排错却无从核对）、
 * 星曜庙旺利陷、大限流年、格局判断。这些不是"来不及"，是"没有可靠底本就不给"——
 * 一个看起来完整但错了几颗星的盘，比一个明确标注缺项的盘更糟。
 *
 * 排盘规则采用通行本（安命宫"寅起正月顺数、子时逆数"；紫微定位用"局数除日取商余、
 * 余偶顺行余奇逆行"的公式法，已与水二局/木三局的传统表逐项核对一致）。
 */
import type { ZiweiChart, ZiweiPalace, ZiweiStar } from './types.js'

/** 十二宫名（从命宫起，逆时针排）。 */
const PALACES = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母'] as const

/** 十二地支（下标 0 = 子）。 */
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

/** 十天干。 */
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const

/** 纳音五行 → 五行局（局数）。 */
const JU_BY_ELEMENT: Readonly<Record<string, number>> = {
  水: 2, 木: 3, 金: 4, 土: 5, 火: 6,
}

/** 局数 → 局名。 */
const JU_NAMES: Readonly<Record<number, string>> = {
  2: '水二局', 3: '木三局', 4: '金四局', 5: '土五局', 6: '火六局',
}

/** 五虎遁：年干 → 寅宫天干。 */
const YIN_STEM_BY_YEAR: Readonly<Record<string, string>> = {
  甲: '丙', 己: '丙',
  乙: '戊', 庚: '戊',
  丙: '庚', 辛: '庚',
  丁: '壬', 壬: '壬',
  戊: '甲', 癸: '甲',
}

/** 天魁、天钺（按年干）。 */
const KUI_YUE: Readonly<Record<string, readonly [string, string]>> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  辛: ['午', '寅'],
  壬: ['卯', '巳'], 癸: ['卯', '巳'],
}

/** 禄存（按年干）。 */
const LU_CUN: Readonly<Record<string, string>> = {
  甲: '寅', 乙: '卯', 丙: '巳', 戊: '巳',
  丁: '午', 己: '午', 庚: '申', 辛: '酉',
  壬: '亥', 癸: '子',
}

/** 四化（按年干）：[化禄, 化权, 化科, 化忌]。 */
const SI_HUA: Readonly<Record<string, readonly [string, string, string, string]>> = {
  甲: ['廉贞', '破军', '武曲', '太阳'],
  乙: ['天机', '天梁', '紫微', '太阴'],
  丙: ['天同', '天机', '文昌', '廉贞'],
  丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '右弼', '天机'],
  己: ['武曲', '贪狼', '天梁', '文曲'],
  庚: ['太阳', '武曲', '太阴', '天同'],
  辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '左辅', '武曲'],
  癸: ['破军', '巨门', '太阴', '贪狼'],
}

/** 紫微星系（相对紫微的位移，负为逆）。 */
const ZIWEI_SERIES: readonly (readonly [string, number])[] = [
  ['天机', -1], ['太阳', -3], ['武曲', -4], ['天同', -5], ['廉贞', -8],
]

/** 天府星系（相对天府的位移，正为顺）。 */
const TIANFU_SERIES: readonly (readonly [string, number])[] = [
  ['太阴', 1], ['贪狼', 2], ['巨门', 3], ['天相', 4], ['天梁', 5], ['七杀', 6], ['破军', 10],
]

/** 环回十二宫。 */
function ring(index: number): number {
  return ((index % 12) + 12) % 12
}

/**
 * 紫微星所在宫位。
 *
 * 公式：商 = ⌈日/局数⌉，余 = 商×局数 − 日；
 * 余为偶则自寅宫顺行（商+余）位，余为奇则逆行（商−余）位。
 * 已与水二局（1丑 2寅 3寅 4卯 5卯 6辰…）、木三局（1辰 2丑 3寅 4巳…）传统表核对一致。
 */
function ziweiIndex(ju: number, day: number): number {
  const quotient = Math.ceil(day / ju)
  const remainder = quotient * ju - day
  const offset = remainder % 2 === 0 ? quotient + remainder : quotient - remainder
  // 以寅宫为第 1 位起算
  return ring(2 + offset - 1)
}

/** 六十甲子纳音五行：每两个干支共用一组，共 30 组。 */
const NAYIN_GROUPS = [
  '金', '火', '木', '土', '金', '火', '水', '土', '金', '木',
  '水', '土', '火', '木', '水', '金', '火', '木', '土', '金',
  '火', '水', '土', '金', '木', '水', '土', '火', '木', '水',
] as const

/** 干支在六十甲子中的序号（0-59）。 */
function ganZhiIndex(ganZhi: string): number {
  const stem = STEMS.indexOf(ganZhi.slice(0, 1) as (typeof STEMS)[number])
  const branch = BRANCHES.indexOf(ganZhi.slice(1, 2) as (typeof BRANCHES)[number])
  for (let index = 0; index < 60; index += 1) {
    if (index % 10 === stem && index % 12 === branch) return index
  }
  throw new Error(`invalid GanZhi: ${ganZhi}`)
}

/** 由干支取纳音五行。 */
function elementOfGanZhi(ganZhi: string): string {
  const group = Math.floor(ganZhiIndex(ganZhi) / 2)
  return NAYIN_GROUPS[group]
}

/** 命宫纳音五行 → 局数。 */
function juOfGanZhi(ganZhi: string): number {
  const ju = JU_BY_ELEMENT[elementOfGanZhi(ganZhi)]
  if (ju === undefined) throw new Error(`unknown NaYin element for ${ganZhi}`)
  return ju
}

/** 排盘输入：由调用方（lunar-core）从农历与干支算好后传入，本模块不碰历法。 */
export interface ZiweiInput {
  /** 年干支，如 "戊寅" */
  yearGanZhi: string
  /** 农历月 1-12（闰月已取绝对值） */
  lunarMonth: number
  /** 农历日 1-30 */
  lunarDay: number
  /** 时辰序号 1-12（子=1） */
  hourOrdinal: number
}

/**
 * 排盘。
 *
 * 宫位顺序：从命宫起，按 PALACES 顺序逆行排布十二宫。
 */
export function buildZiwei(input: ZiweiInput): ZiweiChart {
  const { lunarMonth, lunarDay, hourOrdinal } = input
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new Error(`lunarMonth must be 1-12, got ${String(lunarMonth)}`)
  }
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > 30) {
    throw new Error(`lunarDay must be 1-30, got ${String(lunarDay)}`)
  }
  if (!Number.isInteger(hourOrdinal) || hourOrdinal < 1 || hourOrdinal > 12) {
    throw new Error(`hourOrdinal must be 1-12, got ${String(hourOrdinal)}`)
  }

  // 命宫：寅宫起正月顺数到生月，再自该宫起子时逆数到生时。
  const monthIndex = ring(2 + lunarMonth - 1)
  const mingIndex = ring(monthIndex - (hourOrdinal - 1))
  // 身宫：同一月位起子时顺数。
  const shenIndex = ring(monthIndex + (hourOrdinal - 1))

  // 命宫天干：五虎遁定寅宫天干，再按距寅的位数顺推。
  const yearStem = input.yearGanZhi.slice(0, 1)
  const yinStem = YIN_STEM_BY_YEAR[yearStem]
  if (yinStem === undefined) throw new Error(`unknown year stem: ${yearStem}`)
  const yinStemIndex = STEMS.indexOf(yinStem as (typeof STEMS)[number])
  const mingStem = STEMS[(yinStemIndex + ring(mingIndex - 2)) % 10]
  const mingGanZhi = `${mingStem}${BRANCHES[mingIndex]}`

  const ju = juOfGanZhi(mingGanZhi)
  const ziwei = ziweiIndex(ju, lunarDay)
  const tianfu = ring(4 - ziwei)

  // 星曜先按宫位收拢，最后一次性铺到十二宫。
  const starMap = new Map<number, ZiweiStar[]>()
  const put = (index: number, name: string, type: string): void => {
    const list = starMap.get(index) ?? []
    list.push({ name, type })
    starMap.set(index, list)
  }

  put(ziwei, '紫微', '主星')
  for (const [name, delta] of ZIWEI_SERIES) put(ring(ziwei + delta), name, '主星')
  put(tianfu, '天府', '主星')
  for (const [name, delta] of TIANFU_SERIES) put(ring(tianfu + delta), name, '主星')

  // 六吉：左辅右弼按月，文昌文曲按生时，天魁天钺按年干。
  put(ring(4 + lunarMonth - 1), '左辅', '吉星')
  put(ring(10 - (lunarMonth - 1)), '右弼', '吉星')
  put(ring(10 - (hourOrdinal - 1)), '文昌', '吉星')
  put(ring(4 + hourOrdinal - 1), '文曲', '吉星')
  const kuiYue = KUI_YUE[yearStem]
  if (kuiYue !== undefined) {
    put(BRANCHES.indexOf(kuiYue[0] as (typeof BRANCHES)[number]), '天魁', '吉星')
    put(BRANCHES.indexOf(kuiYue[1] as (typeof BRANCHES)[number]), '天钺', '吉星')
  }

  // 禄存与羊陀：擎羊在禄前一位，陀罗在禄后一位。
  const luBranch = LU_CUN[yearStem]
  if (luBranch !== undefined) {
    const lu = BRANCHES.indexOf(luBranch as (typeof BRANCHES)[number])
    put(lu, '禄存', '吉星')
    put(ring(lu + 1), '擎羊', '煞星')
    put(ring(lu - 1), '陀罗', '煞星')
  }

  // 四化：按年干落在对应星上（只对已排出的星标注）。
  const siHua = SI_HUA[yearStem]
  if (siHua !== undefined) {
    const labels = ['禄', '权', '科', '忌']
    for (let i = 0; i < 4; i += 1) {
      const target = siHua[i]
      for (const list of starMap.values()) {
        const star = list.find(item => item.name === target)
        if (star !== undefined) star.hua = labels[i]
      }
    }
  }

  // 铺十二宫：从命宫起逆排。
  const palaces: ZiweiPalace[] = PALACES.map((name, offset) => {
    const index = ring(mingIndex - offset)
    const stars = starMap.get(index) ?? []
    // 主星在前、吉煞在后，便于阅读
    const ordered = [...stars].sort((a, b) => {
      const rank = (star: ZiweiStar): number => (star.type === '主星' ? 0 : star.type === '吉星' ? 1 : 2)
      return rank(a) - rank(b)
    })
    return {
      name,
      branch: BRANCHES[index],
      ganZhi: `${STEMS[(yinStemIndex + ring(index - 2)) % 10]}${BRANCHES[index]}`,
      stars: ordered,
    }
  })

  const notes: string[] = [
    '排盘只含十四主星、四化、左辅右弼、文昌文曲、天魁天钺、禄存、擎羊、陀罗。',
    '火星铃星、地空地劫、星曜庙旺利陷、大限流年、格局均未实现——这些起法版本差异大，未核对过的不排。',
  ]

  return {
    wuXingJu: JU_NAMES[ju],
    ju,
    mingGong: BRANCHES[mingIndex],
    shenGong: BRANCHES[shenIndex],
    mingGanZhi,
    palaces,
    notes,
    disclaimer: '紫微斗数为传统术数，排盘按通行本推算；同一生辰在不同流派下星曜可能有出入，结果仅供娱乐参考，不构成任何决策依据。',
  }
}
