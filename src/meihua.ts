/**
 * 梅花易数（0.6.0 时间起卦；0.38.0 增报数起卦）。
 *
 * 时间起卦（邵雍《梅花易数》通行本）：
 *   上卦 = (年支数 + 农历月 + 农历日) ÷ 8 取余，余 0 作 8
 *   下卦 = (年支数 + 农历月 + 农历日 + 时辰数) ÷ 8 取余，余 0 作 8
 *   动爻 = 同前四项之和 ÷ 6 取余，余 0 作 6
 * 其中年支、时辰均按子 1 … 亥 12 计，月日为农历（闰月按本月）。
 *
 * 报数起卦（先天数起卦，梅花最常用的"让问卦人随口报两个数"）：
 *   上卦 = 第一数 ÷ 8 取余，余 0 作 8
 *   下卦 = 第二数 ÷ 8 取余，余 0 作 8
 *   动爻 = 两数之和 ÷ 6 取余，余 0 作 6
 * 《梅花易数》"物数占"一路是把时辰数加进去取动爻，后世也有不加的；这里默认不加，
 * `addHour: true` 时把起卦时刻的时辰数加进动爻之和——两种口径都摊开，不替人选。
 *
 * 只输出卦象结构与体用五行关系，不写断语：梅花断卦（体用生克、旺衰、外应）
 * 全凭解卦人取舍，没有唯一答案；把结构摊开、让用户自己看，比编一段"结论"更负责。
 */
import { castSolar } from './lunar-core.js'
import type { SolarCorrectionOptions } from './solar-time.js'
import { EARTH_BRANCHES, hourBranchOrdinal } from './ganzhi-utils.js'
import {
  changedHexagram,
  makeHexagram,
  mutualHexagram,
  toBrief,
  trigramByNum,
  wuXingRelation,
} from './gua.js'
import type { MeihuaResult } from './types.js'

const MEIHUA_NOTE = '梅花易数时间起卦，按通行本"年月日时四项求和"取卦；断卦（体用旺衰、外应）因人而异，本工具只给卦象结构与五行关系，不给吉凶结论。'
const MEIHUA_NUMBER_NOTE = '梅花易数报数起卦（先天数起卦）：两数各除 8 取余定上下卦（余 0 作 8），两数之和除 6 取动爻（余 0 作 6）；断卦因人而异，本工具只给卦象结构与五行关系，不给吉凶结论。'

/** 报数起卦的输入（0.38.0）。 */
export interface MeihuaNumberInput {
  /** 所报第一个数：定上卦 */
  upper: number
  /** 所报第二个数：定下卦 */
  lower: number
  /** 动爻是否加起卦时刻的时辰数（子 1 … 亥 12）——流派之别，默认不加 */
  addHour?: boolean
}

/** 报数上限：再大的数取余结果也一样，设上限只为挡住离谱输入。 */
export const MEIHUA_NUMBER_MAX = 9999

function validateCastNumbers(input: MeihuaNumberInput): void {
  if (!Number.isInteger(input.upper) || !Number.isInteger(input.lower)) {
    throw new Error('报数起卦需要两个整数')
  }
  for (const [label, value] of [['第一数', input.upper], ['第二数', input.lower]] as const) {
    if (value < 1 || value > MEIHUA_NUMBER_MAX) {
      throw new Error(`报数需为 1-${MEIHUA_NUMBER_MAX} 的整数（${label}为 ${String(value)}）`)
    }
  }
  if (input.addHour !== undefined && typeof input.addHour !== 'boolean') {
    throw new Error('addHour 需为布尔值')
  }
}

/** 取余，余 0 按除数取（八卦 8 / 六爻 6 循环）。 */
function cycleRemainder(value: number, cycle: number): number {
  const remainder = value % cycle
  return remainder === 0 ? cycle : remainder
}

/**
 * 起卦：默认时间起卦；给 `cast` 则报数起卦。
 *
 * @param date 公历日期 YYYY-MM-DD，缺省今天
 * @param hour 小时 0-23，缺省当前
 * @param options 真太阳时/夏令时校正（0.14.0）：给了经度按校正后的时刻起卦（跨日、跨时辰会跟着变）
 * @param cast   报数起卦（0.38.0）：给了就按所报两数取卦；date/hour 只作起卦时刻的记录（addHour 时才参与动爻）
 */
export function buildMeihua(
  date?: string,
  hour?: number,
  options?: SolarCorrectionOptions,
  cast?: MeihuaNumberInput,
): MeihuaResult {
  const { solar, clock } = castSolar(date, hour, options)
  const lunar = solar.getLunar()

  const yearZhi = lunar.getYearZhi() as string
  const yearNum = EARTH_BRANCHES.indexOf(yearZhi as (typeof EARTH_BRANCHES)[number]) + 1
  if (yearNum === 0) throw new Error(`unknown year branch: ${yearZhi}`)

  const lunarMonth = Math.abs(lunar.getMonth() as number)
  const lunarDay = lunar.getDay() as number

  const h = clock.hour
  const hourNum = hourBranchOrdinal(h)

  let upperSum = yearNum + lunarMonth + lunarDay
  let totalSum = upperSum + hourNum
  let upperNum = cycleRemainder(upperSum, 8)
  let lowerNum = cycleRemainder(totalSum, 8)
  let movingLine = cycleRemainder(totalSum, 6)
  let hourAdded = 0
  if (cast !== undefined) {
    validateCastNumbers(cast)
    hourAdded = cast.addHour === true ? hourNum : 0
    upperNum = cycleRemainder(cast.upper, 8)
    lowerNum = cycleRemainder(cast.lower, 8)
    movingLine = cycleRemainder(cast.upper + cast.lower + hourAdded, 6)
    upperSum = cast.upper
    totalSum = cast.upper + cast.lower + hourAdded
  }

  const upper = trigramByNum(upperNum)
  const lower = trigramByNum(lowerNum)
  const original = makeHexagram(upper, lower)

  // 动爻在下卦（1-3）则下卦为用、上卦为体；动爻在上卦则反之。
  const movingInLower = movingLine <= 3
  const ti = movingInLower ? upper : lower
  const yong = movingInLower ? lower : upper

  return {
    mode: cast === undefined ? 'time' : 'number',
    solarText: solar.toYmd() as string,
    lunarText: `${lunar.getMonthInChinese() as string}月${lunar.getDayInChinese() as string}`,
    yearBranch: yearZhi,
    lunarMonth,
    lunarDay,
    shiChen: `${EARTH_BRANCHES[hourNum - 1]}时`,
    hour: h,
    numbers: {
      year: yearNum,
      month: lunarMonth,
      day: lunarDay,
      hour: hourNum,
      upperSum,
      totalSum,
    },
    upperNum,
    lowerNum,
    movingLine,
    ...(cast !== undefined ? { castNumbers: { upper: cast.upper, lower: cast.lower, hourAdded } } : {}),
    original: toBrief(original),
    mutual: toBrief(mutualHexagram(original)),
    changed: toBrief(changedHexagram(original, movingLine)),
    ti: ti.name,
    yong: yong.name,
    tiWuXing: ti.wuXing,
    yongWuXing: yong.wuXing,
    /** 体为主体，看用对体的生克 */
    relation: wuXingRelation(ti.wuXing, yong.wuXing),
    ...(clock.adjustment === undefined ? {} : { solarTime: clock.adjustment }),
    note: cast === undefined ? MEIHUA_NOTE : MEIHUA_NUMBER_NOTE,
  }
}
