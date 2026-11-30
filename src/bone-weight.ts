/**
 * 称骨算命（袁天罡称骨）：把出生年的干支、农历月、农历日、时辰各折成"钱"，
 * 四项相加得骨重。
 *
 * 只做"称骨"这一步，不内置骨重对应的歌诀，原因写在输出里：
 * 称骨歌各抄本用字差异明显（同一骨重能有三种措辞），凭记忆录入等于伪造权威文本；
 * 而"年×月×日×时各几钱"是查表相加，用户拿任何一本历书都能逐项核对。
 * 等拿到可靠底本再补歌诀，不着急。
 *
 * 重量表按通行本录入，个别历书对少数条目有一钱出入（如戊子、己卯），
 * 计算时原样呈现分项，便于用户发现自己那本书的差异。
 */
import { hourBranchOrdinal } from './ganzhi-utils.js'
import type { BoneWeightResult } from './types.js'

/** 年重量（单位：钱）：按六十甲子。 */
const YEAR_WEIGHTS: Readonly<Record<string, number>> = {
    甲子: 12, 乙丑: 9, 丙寅: 6, 丁卯: 7, 戊辰: 12, 己巳: 5, 庚午: 9, 辛未: 8, 壬申: 7, 癸酉: 8,
    甲戌: 15, 乙亥: 9, 丙子: 16, 丁丑: 8, 戊寅: 8, 己卯: 19, 庚辰: 12, 辛巳: 6, 壬午: 8, 癸未: 7,
    甲申: 5, 乙酉: 15, 丙戌: 6, 丁亥: 16, 戊子: 15, 己丑: 7, 庚寅: 9, 辛卯: 12, 壬辰: 10, 癸巳: 7,
    甲午: 15, 乙未: 6, 丙申: 5, 丁酉: 14, 戊戌: 14, 己亥: 9, 庚子: 7, 辛丑: 7, 壬寅: 9, 癸卯: 12,
    甲辰: 8, 乙巳: 7, 丙午: 13, 丁未: 5, 戊申: 14, 己酉: 5, 庚戌: 9, 辛亥: 17, 壬子: 5, 癸丑: 7,
    甲寅: 12, 乙卯: 8, 丙辰: 8, 丁巳: 6, 戊午: 19, 己未: 6, 庚申: 8, 辛酉: 16, 壬戌: 10, 癸亥: 6,
}

/** 月重量（下标 1-12，正月 = 1）。 */
const MONTH_WEIGHTS: readonly number[] = [0, 6, 7, 18, 9, 5, 16, 9, 15, 18, 8, 9, 5]

/** 日重量（下标 1-30，初一 = 1）。 */
const DAY_WEIGHTS: readonly number[] = [
  0,
  5, 10, 8, 15, 16, 15, 8, 16, 8, 16,
  9, 17, 8, 17, 10, 8, 9, 18, 5, 15,
  10, 9, 8, 9, 15, 18, 7, 8, 16, 6,
]

/** 时重量（下标 0-11，子 = 0）。 */
const HOUR_WEIGHTS: readonly number[] = [16, 6, 7, 10, 9, 16, 10, 8, 8, 9, 6, 6]

/** 时辰地支表（仅用于展示）。 */
const HOUR_BRANCH_LABELS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

/** 钱数转 "X两Y钱"。 */
function qianToText(qian: number): string {
  const liang = Math.floor(qian / 10)
  const rest = qian % 10
  if (liang === 0) return `${rest}钱`
  if (rest === 0) return `${liang}两`
  return `${liang}两${rest}钱`
}

const BONE_NOTE = '称骨按通行本重量表逐项相加；骨重对应的歌诀因各抄本用字差异较大，本工具不内置，请对照你所信版本查对。'

/**
 * 计算骨重。
 *
 * @param yearGanZhi 出生年干支（如 "癸亥"），来自八字年柱
 * @param lunarMonth 农历月 1-12（闰月调用方应传绝对值）
 * @param lunarDay   农历日 1-30
 * @param hour       出生小时 0-23；缺省按 12 点（午时）计，与八字时柱占位口径一致
 */
export function buildBoneWeight(
  yearGanZhi: string,
  lunarMonth: number,
  lunarDay: number,
  hour: number | undefined,
): BoneWeightResult {
  const yearQian = YEAR_WEIGHTS[yearGanZhi]
  if (yearQian === undefined) {
    throw new Error(`unknown year GanZhi for bone weight: ${yearGanZhi}`)
  }
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new Error(`lunarMonth must be 1-12, got ${String(lunarMonth)}`)
  }
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > 30) {
    throw new Error(`lunarDay must be 1-30, got ${String(lunarDay)}`)
  }

  const h = hour ?? 12
  const hourIndex = hourBranchOrdinal(h) - 1
  const monthQian = MONTH_WEIGHTS[lunarMonth]
  const dayQian = DAY_WEIGHTS[lunarDay]
  const hourQian = HOUR_WEIGHTS[hourIndex]

  const items = [
    { label: '年', key: yearGanZhi, qian: yearQian, text: qianToText(yearQian) },
    { label: '月', key: `${lunarMonth}月`, qian: monthQian, text: qianToText(monthQian) },
    { label: '日', key: `${lunarDay}日`, qian: dayQian, text: qianToText(dayQian) },
    { label: '时', key: `${HOUR_BRANCH_LABELS[hourIndex]}时`, qian: hourQian, text: qianToText(hourQian) },
  ]
  const totalQian = items.reduce((sum, item) => sum + item.qian, 0)

  return {
    items,
    totalQian,
    totalText: qianToText(totalQian),
    note: BONE_NOTE,
  }
}
