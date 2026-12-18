/**
 * 真太阳时与夏令时校正（0.11.0）。
 *
 * 一、为什么需要
 *
 *  1) **经度时差**：中国全境统一用北京时间（东经 120° 的区时），但各地经度不同。
 *     地球 24 小时转 360°，折合每 1° 经度相差 4 分钟。
 *     乌鲁木齐约东经 87.6°，与 120° 相差 32.4° → 约 130 分钟（2 小时 10 分）。
 *     也就是说，乌鲁木齐钟表显示 08:00 时，当地太阳才刚升起不久（相当于北京时间 05:50）。
 *     排八字定"时柱"、紫微定"命宫"，依据的都是当地太阳时，不校正就会整体偏移，
 *     严重时（如 01:00 出生且向西偏 3 小时）连"日柱"都会错到前一天。
 *
 *  2) **夏令时**：中国在 1986–1991 年实行过夏令时，每年 4 月中旬到 9 月中旬，
 *     钟表比标准时快 1 小时。那几年夏季出生的人，若按钟表时间直接排盘，
 *     时柱会错一位——这是无法靠经度校正弥补的系统性偏差。
 *
 * 二、两种口径，不要混用
 *
 *   · **平太阳时** = 标准时 + 经度时差（只修正经度，4 分钟/度）
 *   · **真太阳时** = 平太阳时 + 均时差（地球轨道是椭圆、黄赤交角不为零，
 *     导致每天的真太阳时与平太阳时相差 −14 ~ +16 分钟）
 *
 *  传统命理主流用的是**平太阳时**（排盘软件里的"真太阳时"多数也只做经度校正）。
 *  本模块默认同样只做经度校正，把均时差作为可选开关 `equationOfTime`。
 *  两者差十几分钟，落在时辰边界上（如 12:58 vs 13:05 跨未时）才有影响。
 *
 * 三、边界与不确定处（如实标注）
 *
 *  · 夏令时区间按公开记载整理，**未能核对到国务院原始公告文号**。
 *    若需绝对依据，应查当年《国务院关于实行夏时制的通知》。
 *  · 1986 年以前（民国时期 1940–1949 部分地区）也有夏令时，资料零散，
 *    本模块**不处理**，只覆盖 1986–1991 这六年。
 *  · 均时差用 NOAA 简化公式，误差约 ±30 秒，对时辰判定足够。
 */

/** 中国夏令时区间（钟表时间）。每月按 [起始月, 起始日, 结束月, 结束日]。 */
const CHINA_DST_PERIODS: Readonly<Record<number, readonly [number, number, number, number]>> = {
  1986: [5, 4, 9, 14],
  1987: [4, 12, 9, 13],
  1988: [4, 10, 9, 11],
  1989: [4, 16, 9, 17],
  1990: [4, 15, 9, 16],
  1991: [4, 14, 9, 15],
}

/** 北京时间对应的标准经度。 */
const STANDARD_MERIDIAN = 120

/** 可选校正开关（0.14.0）：经度/夏令时/均时差，起卦与起课共用。 */
export interface SolarCorrectionOptions {
  /** 当地经度：东经为正、西经为负。不给则不校正经度。 */
  longitude?: number
  /** 夏令时：'auto'（默认）按表自动往回拨 1 小时；'off' 不处理（用户已自行换算过）。 */
  dst?: 'auto' | 'off'
  /** 是否叠加均时差（默认 false，与主流排盘口径一致）。 */
  equationOfTime?: boolean
}

/** 校正输入。 */
export interface SolarTimeInput {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  /** 当地经度：东经为正、西经为负。不给则不校正经度。 */
  longitude?: number
  /** 夏令时：'auto' 按表自动往回拨 1 小时；'off' 不处理（用户已自行换算过）。 */
  dst?: 'auto' | 'off'
  /** 是否叠加均时差（默认 false，与主流排盘口径一致）。 */
  equationOfTime?: boolean
}

/** 校正结果：已换算到标准时（含日期可能前移/后移）。 */
export interface SolarTimeResult {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  /** 总校正分钟数，负数为往回拨 */
  deltaMinutes: number
  /** 是否触发了夏令时回拨 */
  dstApplied: boolean
  /** 经度校正分钟数 */
  longitudeMinutes: number
  /** 均时差分钟数（未启用为 0） */
  equationMinutes: number
  /** 给用户看的说明（逐条中文） */
  notes: string[]
}

/** 判断某日期是否落在夏令时区间内（只看月日，不看具体时刻，边界的 1 小时误差可接受）。 */
function isInDst(year: number, month: number, day: number): boolean {
  const period = CHINA_DST_PERIODS[year]
  if (period === undefined) return false
  const [startMonth, startDay, endMonth, endDay] = period
  const stamp = month * 100 + day
  return stamp >= startMonth * 100 + startDay && stamp <= endMonth * 100 + endDay
}

/**
 * 均时差（equation of time），单位：分钟。
 *
 * 用 NOAA 的简化公式：
 *   B = 2π(N − 81) / 364
 *   EoT = 9.87·sin(2B) − 7.53·cos(B) − 1.5·sin(B)
 * N 为年积日（1 月 1 日 = 1）。结果为正表示真太阳时快于平太阳时。
 */
function equationOfTimeMinutes(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1)
  const current = Date.UTC(year, month - 1, day)
  const dayOfYear = Math.round((current - start) / 86_400_000) + 1
  const b = (2 * Math.PI * (dayOfYear - 81)) / 364
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
}

/**
 * 把「钟表时间」换算成「排盘用的标准时刻」。
 *
 * 处理顺序有讲究，不能颠倒：
 *   1. 先还原夏令时（那 1 小时是钟表人为拨快的，与地理位置无关）
 *   2. 再按经度修正（这才是地理位置带来的偏差）
 *   3. 最后叠加均时差（若启用）
 *
 * 如果顺序反了，夏令时那 1 小时会被经度校正"搅"进去，结果偏离。
 *
 * 跨日是正常现象：乌鲁木齐 00:30 出生，向西偏 2 小时有奇，回拨后落到前一天 22:30，
 * 日期要跟着退一天——所以这里用毫秒时间戳做加减，再拆回年月日时分。
 */
export function adjustToStandardTime(input: SolarTimeInput): SolarTimeResult {
  const notes: string[] = []
  let deltaMinutes = 0
  let dstApplied = false
  let longitudeMinutes = 0
  let equationMinutes = 0

  // ① 夏令时回拨：当年实行夏令时且日期在区间内，钟表时间减 60 分钟
  if ((input.dst ?? 'auto') === 'auto' && isInDst(input.year, input.month, input.day)) {
    dstApplied = true
    deltaMinutes -= 60
    notes.push(`${input.year} 年 ${input.month} 月 ${input.day} 日处于夏令时期间，钟表时间已回拨 60 分钟`)
  }

  // ② 经度时差：每偏离标准经线 1° 相差 4 分钟，东经为正
  if (input.longitude !== undefined) {
    if (!Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180) {
      throw new Error(`longitude must be between -180 and 180, got ${String(input.longitude)}`)
    }
    longitudeMinutes = (input.longitude - STANDARD_MERIDIAN) * 4
    deltaMinutes += longitudeMinutes
    const rounded = Math.round(longitudeMinutes)
    if (rounded !== 0) {
      const direction = rounded < 0 ? '偏西' : '偏东'
      notes.push(`东经 ${input.longitude}°，相对北京时${direction} ${Math.abs(rounded)} 分钟`)
    }
  }

  // ③ 均时差（可选）
  if (input.equationOfTime === true) {
    equationMinutes = equationOfTimeMinutes(input.year, input.month, input.day)
    deltaMinutes += equationMinutes
    notes.push(`均时差 ${equationMinutes >= 0 ? '+' : ''}${equationMinutes.toFixed(1)} 分钟`)
  }

  // 毫秒级加减，避免手工进位漏掉跨月、跨年
  const base = Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute)
  const shifted = new Date(base + deltaMinutes * 60_000)

  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    deltaMinutes,
    dstApplied,
    longitudeMinutes,
    equationMinutes,
    notes,
  }
}
