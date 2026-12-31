/**
 * 月视图数据（0.5.0）：把一个月摊成 7 列 × 6 行的网格。
 *
 * 为什么不复用 buildAlmanac：那个函数为一天要算 13 时辰 + 星宿 + 各种神煞，
 * 一个屏 42 格就是 42 次完整排盘，纯属浪费。这里只取月历需要的三样东西——
 * 农历日、节气、法定节假日——直接调 lunar-javascript 的轻量方法。
 *
 * 纯函数、无 DOM、无网络，单测可直接打。
 */
import lunarPkg from 'lunar-javascript'
import { holidayOf } from './festival-data.js'
import type { HolidayInfo } from './types.js'

const { Solar } = lunarPkg as { Solar: any }

/** 一格。 */
export interface MonthCell {
  /** YYYY-MM-DD */
  date: string
  /** 公历日 1-31 */
  day: number
  /** 格内小字：节气名 > 农历月（初一）> 农历日（如"廿一"） */
  lunarLabel: string
  /** lunarLabel 是否是节气（UI 用不同颜色强调） */
  isJieQi: boolean
  /** 是否属于当前月（false = 上下月补白，弱化显示） */
  inMonth: boolean
  /** 是否今天 */
  isToday: boolean
  /** 是否周六/周日（普通周末，不等于法定假日） */
  isWeekend: boolean
  /** 法定节假日/调休（无则不挂） */
  holiday?: HolidayInfo
}

/** 一个月的网格。 */
export interface MonthGrid {
  year: number
  /** 1-12 */
  month: number
  /** 42 格，周日开头 */
  cells: MonthCell[]
}

/** 常量：一天毫秒数。 */
const DAY_MS = 86_400_000

/** 数字补零。 */
function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** 由 UTC 时间戳得到 YYYY-MM-DD。 */
function ymdOfUtc(ms: number): string {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`
}

/**
 * 生成某月的 6×7 网格（周日开头）。
 *
 * @param year 公历年
 * @param month 公历月 1-12
 * @param today 今天 YYYY-MM-DD（用于高亮；由调用方按本机时区给）
 */
export function buildMonthGrid(year: number, month: number, today: string): MonthGrid {
  // 当月 1 日：用 UTC 构造，避免本机时区把日期挪前/挪后一天。
  const firstMs = Date.UTC(year, month - 1, 1)
  const firstWeekday = new Date(firstMs).getUTCDay() // 0 = 周日
  const gridStartMs = firstMs - firstWeekday * DAY_MS

  const cells: MonthCell[] = []
  for (let i = 0; i < 42; i += 1) {
    const ms = gridStartMs + i * DAY_MS
    const probe = new Date(ms)
    const date = ymdOfUtc(ms)
    const dayNum = probe.getUTCDate()
    const cellMonth = probe.getUTCMonth() + 1
    const weekday = probe.getUTCDay()

    // 农历/节气：lunar-javascript 的 Solar → Lunar 是纯计算，单次开销很小。
    let lunarLabel = ''
    let isJieQi = false
    try {
      const lunar = Solar.fromYmd(probe.getUTCFullYear(), cellMonth, dayNum).getLunar()
      const jieQi = lunar.getJieQi() as string
      if (jieQi !== '' && jieQi !== null && jieQi !== undefined) {
        // 节气优先：一格只能放两个字，节气比农历日更有信息量。
        lunarLabel = jieQi
        isJieQi = true
      } else if (lunar.getDay() === 1) {
        // 农历初一显示月份（"七月"），否则月首会只显示"初一"，看不出是哪个月。
        lunarLabel = `${lunar.getMonthInChinese()}月`
      } else {
        lunarLabel = lunar.getDayInChinese()
      }
    } catch {
      // 极端情况下（日期越界）留空，不让整张月历崩掉。
      lunarLabel = ''
    }

    const holiday = holidayOf(date)
    const cell: MonthCell = {
      date,
      day: dayNum,
      lunarLabel,
      isJieQi,
      inMonth: cellMonth === month && probe.getUTCFullYear() === year,
      isToday: date === today,
      isWeekend: weekday === 0 || weekday === 6,
    }
    if (holiday !== undefined) cell.holiday = holiday
    cells.push(cell)
  }

  return { year, month, cells }
}

/** 上一个月 / 下一个月（跨年归一）。 */
export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  // 用 UTC 的月份运算，避免 12 月 +1 落到 13 月这类手动分支。
  const d = new Date(Date.UTC(year, month - 1 + delta, 1))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 }
}

/**
 * 把 YYYY-MM-DD 解析成 { year, month }（日期选择器打开时定位到当前值所在月）。
 * 非法格式或不存在的日期（如 2026-02-30）返回 null，由调用方回退到「今天」。
 */
export function monthOfYmd(ymd: string): { year: number; month: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim())
  if (match === null) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  // 用 UTC 构造回读，校验该日真实存在（排除 2 月 30 日这类溢出日期）
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null
  return { year, month }
}
