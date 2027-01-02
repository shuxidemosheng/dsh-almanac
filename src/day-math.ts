/**
 * 日期算术小工具（0.46.0 时间线聚合 / 即将到来 / ics 导出共用）。
 *
 * 为什么单独一个模块：这三处都要「在 YYYY-MM-DD 上加减天数」和「把 ISO 时刻折算成本地日期」，
 * 而 calendar-core 的 ymdPlusDays 是私有的、lunar-core 又不该反向依赖业务模块。
 * 本模块**不依赖任何其他模块**（零 import），所以谁都能引，不会形成循环依赖。
 *
 * 纪律：全部用 UTC 做日期加减（`Date.UTC` 只有日历语义，没有时区/夏令时偏移），
 * 避免某些时区「加一天变成 23/25 小时」导致的日期串错位。
 */

/** 校验 YYYY-MM-DD 形状且是真实存在的公历日（2 月 30 日不算）。 */
export function isValidYmdText(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const [y, m, d] = text.split('-').map(Number)
  if (m < 1 || m > 12 || d < 1 || d > 31) return false
  const probe = new Date(Date.UTC(y, m - 1, d))
  return probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d
}

/** 在 YYYY-MM-DD 上加减整数天，返回新的 YYYY-MM-DD。非法输入原样返回（调用方负责校验）。 */
export function addDaysYmd(ymd: string, delta: number): string {
  if (!isValidYmdText(ymd)) return ymd
  const [y, m, d] = ymd.split('-').map(Number)
  const shifted = new Date(Date.UTC(y, m - 1, d + delta))
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`
}

/** 两个 YYYY-MM-DD 相差的天数（b - a，正数表示 b 在后）。 */
export function daysBetweenYmd(a: string, b: string): number {
  if (!isValidYmdText(a) || !isValidYmdText(b)) return 0
  const toUtc = (ymd: string): number => {
    const [y, m, d] = ymd.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toUtc(b) - toUtc(a)) / 86400000)
}

/**
 * 把 ISO 8601 时刻（如 `2027-01-05T02:30:00.000Z`）折算成**本机时区**的 YYYY-MM-DD。
 * 卦例库的 `at` 存的是 UTC 时刻，用户看的是本地日期，所以要按本地时区折算。
 * 非法/空值返回 null。
 */
export function localDateOfIso(iso: string): string | null {
  if (typeof iso !== 'string' || iso.trim() === '') return null
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return null
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`
}
