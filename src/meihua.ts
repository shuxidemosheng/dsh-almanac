/**
 * 梅花易数·时间起卦（0.6.0）。
 *
 * 起卦法（邵雍《梅花易数》通行本）：
 *   上卦 = (年支数 + 农历月 + 农历日) ÷ 8 取余，余 0 作 8
 *   下卦 = (年支数 + 农历月 + 农历日 + 时辰数) ÷ 8 取余，余 0 作 8
 *   动爻 = 同前四项之和 ÷ 6 取余，余 0 作 6
 * 其中年支、时辰均按子 1 … 亥 12 计，月日为农历（闰月按本月）。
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

/**
 * 时间起卦。
 *
 * @param date 公历日期 YYYY-MM-DD，缺省今天
 * @param hour 小时 0-23，缺省当前
 * @param options 真太阳时/夏令时校正（0.14.0）：给了经度按校正后的时刻起卦（跨日、跨时辰会跟着变）
 */
export function buildMeihua(date?: string, hour?: number, options?: SolarCorrectionOptions): MeihuaResult {
  const { solar, clock } = castSolar(date, hour, options)
  const lunar = solar.getLunar()

  const yearZhi = lunar.getYearZhi() as string
  const yearNum = EARTH_BRANCHES.indexOf(yearZhi as (typeof EARTH_BRANCHES)[number]) + 1
  if (yearNum === 0) throw new Error(`unknown year branch: ${yearZhi}`)

  const lunarMonth = Math.abs(lunar.getMonth() as number)
  const lunarDay = lunar.getDay() as number

  const h = clock.hour
  const hourNum = hourBranchOrdinal(h)

  const upperSum = yearNum + lunarMonth + lunarDay
  const totalSum = upperSum + hourNum
  // 余 0 按 8 取（八卦循环）；动爻余 0 按 6 取（六爻循环）。
  const upperNum = upperSum % 8 === 0 ? 8 : upperSum % 8
  const lowerNum = totalSum % 8 === 0 ? 8 : totalSum % 8
  const movingLine = totalSum % 6 === 0 ? 6 : totalSum % 6

  const upper = trigramByNum(upperNum)
  const lower = trigramByNum(lowerNum)
  const original = makeHexagram(upper, lower)

  // 动爻在下卦（1-3）则下卦为用、上卦为体；动爻在上卦则反之。
  const movingInLower = movingLine <= 3
  const ti = movingInLower ? upper : lower
  const yong = movingInLower ? lower : upper

  return {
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
    note: MEIHUA_NOTE,
  }
}
