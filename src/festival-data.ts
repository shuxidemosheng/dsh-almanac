/**
 * 中国法定节假日与调休（0.5.0）。
 *
 * 为什么单独一个模块：节假日不是历法，是**行政公告**。国务院办公厅每年 11 月前后
 * 发布次年安排（国办发明电），日期与调休每年都变，不能靠算法推导，只能内嵌快照。
 *
 * 数据口径：
 * - announced：抄自国务院办公厅通知原文（见每条 entry 的 source 注释）；
 * - estimated：公告尚未发布的年份，按"公历日期固定"的三个节日给出**粗估**，
 *   只用于浮窗提示，UI 必须标注"预计"，不得当作放假依据；
 * - 春节/清明/端午/中秋的日期依赖农历或节气，未公布时**不猜**（宁可没有，不给错的）。
 *
 * 零网络：全部数据在构建期内嵌，运行时纯查表。
 *
 * 维护：每年国务院公告发布后，往 ANNOUNCED 里加一条新年份即可；旧的保留不删，
 * 这样查历史日期仍然准确。
 */

import type { HolidayInfo } from './types.js'

/** 一段连续放假区间 + 该节日的调休上班日。 */
interface HolidayRange {
  /** 节日名，如 "春节" */
  label: string
  /** 放假首日 YYYY-MM-DD（含） */
  start: string
  /** 放假末日 YYYY-MM-DD（含） */
  end: string
  /** 调休上班日（周末补班），归到本节日名下 */
  workdays: string[]
}

/** 某一年的完整安排。 */
interface HolidayYear {
  ranges: HolidayRange[]
}

/**
 * 已公布年份的官方安排。
 *
 * 2026 年来源：国务院办公厅《关于 2026 年部分节假日安排的通知》
 * （国办发明电〔2025〕7 号，2025-11-04），
 * https://www.gov.cn/gongbao/2025/issue_12406/202511/content_7048922.html
 *
 * 2027 年来源：国务院办公厅《关于 2027 年部分节假日安排的通知》
 * （国办发明电〔2026〕10 号，2026-11-05），
 * https://www.gov.cn/gongbao/2026/issue_13106/202611/content_7086651.html
 * 注意 2027 年端午、中秋各只放 1 天且无调休，与往年凑 3 天的做法不同，
 * 这里照抄公告原文，不按往年规律补写。
 */
const ANNOUNCED: Readonly<Record<number, HolidayYear>> = {
  2026: {
    ranges: [
      // 元旦：1/1（周四）–1/3（周六），1/4（周日）上班
      { label: '元旦', start: '2026-01-01', end: '2026-01-03', workdays: ['2026-01-04'] },
      // 春节：2/15（周日）–2/23（周一），2/14、2/28 两个周六上班
      { label: '春节', start: '2026-02-15', end: '2026-02-23', workdays: ['2026-02-14', '2026-02-28'] },
      // 清明：4/4（周六）–4/6（周一），无调休
      { label: '清明节', start: '2026-04-04', end: '2026-04-06', workdays: [] },
      // 劳动节：5/1（周五）–5/5（周二），5/9（周六）上班
      { label: '劳动节', start: '2026-05-01', end: '2026-05-05', workdays: ['2026-05-09'] },
      // 端午：6/19（周五）–6/21（周日），无调休
      { label: '端午节', start: '2026-06-19', end: '2026-06-21', workdays: [] },
      // 中秋：9/25（周五）–9/27（周日），无调休
      { label: '中秋节', start: '2026-09-25', end: '2026-09-27', workdays: [] },
      // 国庆：10/1（周四）–10/7（周三），9/20（周日）、10/10（周六）上班
      { label: '国庆节', start: '2026-10-01', end: '2026-10-07', workdays: ['2026-09-20', '2026-10-10'] },
    ],
  },
  2027: {
    ranges: [
      // 元旦：1/1（周五）–1/3（周日）3 天，无调休
      { label: '元旦', start: '2027-01-01', end: '2027-01-03', workdays: [] },
      // 春节：2/5（除夕，周五）–2/13（正月初八，周六）9 天；1/31（周日）、2/14（周日）上班
      { label: '春节', start: '2027-02-05', end: '2027-02-13', workdays: ['2027-01-31', '2027-02-14'] },
      // 清明：4/3（周六）–4/5（周一）3 天，无调休
      { label: '清明节', start: '2027-04-03', end: '2027-04-05', workdays: [] },
      // 劳动节：5/1（周六）–5/5（周三）5 天；5/8（周六）上班
      { label: '劳动节', start: '2027-05-01', end: '2027-05-05', workdays: ['2027-05-08'] },
      // 端午：6/9（周三）仅 1 天，无调休
      { label: '端午节', start: '2027-06-09', end: '2027-06-09', workdays: [] },
      // 中秋：9/15（周三）仅 1 天，无调休
      { label: '中秋节', start: '2027-09-15', end: '2027-09-15', workdays: [] },
      // 国庆：10/1（周五）–10/7（周四）7 天；9/26（周日）、10/9（周六）上班
      { label: '国庆节', start: '2027-10-01', end: '2027-10-07', workdays: ['2027-09-26', '2027-10-09'] },
    ],
  },
}

/** 解析 YYYY-MM-DD 为年月日；非法返回 null（本模块不抛错，查不到就当没有）。 */
function parseYmd(text: string): { year: number; month: number; day: number } | null {
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

/** 两个 YYYY-MM-DD 的整天差（b - a），UTC 计算避开时区/夏令时。 */
function dayDiff(a: string, b: string): number {
  const pa = parseYmd(a)
  const pb = parseYmd(b)
  if (pa === null || pb === null) return Number.NaN
  const msA = Date.UTC(pa.year, pa.month - 1, pa.day)
  const msB = Date.UTC(pb.year, pb.month - 1, pb.day)
  return Math.round((msB - msA) / 86_400_000)
}

/**
 * 公告未发布年份的粗估（source = estimated）。
 *
 * 只估"公历日期固定"的三个节：元旦 1/1 起 3 天、劳动节 5/1 起 5 天、国庆 10/1 起 7 天。
 * 不估调休（每年不同），也不估依赖农历/节气的节日。调用方必须把 estimated 标注为"预计"。
 */
function estimate(date: string): HolidayInfo | undefined {
  const p = parseYmd(date)
  if (p === null) return undefined
  if (p.month === 1 && p.day <= 3) {
    return { status: '休', label: '元旦', dayIndex: p.day, totalDays: 3, source: 'estimated' }
  }
  if (p.month === 5 && p.day <= 5) {
    return { status: '休', label: '劳动节', dayIndex: p.day, totalDays: 5, source: 'estimated' }
  }
  if (p.month === 10 && p.day <= 7) {
    return { status: '休', label: '国庆节', dayIndex: p.day, totalDays: 7, source: 'estimated' }
  }
  return undefined
}

/**
 * 查某天的法定状态。
 *
 * 返回 undefined 表示"不是法定假日，也不是调休上班日"（普通工作日/普通周末）。
 * 注意：普通周末不返回 '休'——法定假日和周末是两件事，月视图各自标注。
 */
export function holidayOf(date: string): HolidayInfo | undefined {
  const p = parseYmd(date)
  if (p === null) return undefined
  const year = ANNOUNCED[p.year]
  if (year !== undefined) {
    // 调休上班日优先于放假区间判断：公告里两者不会重叠，但顺序上先查班更安全。
    for (const range of year.ranges) {
      if (range.workdays.includes(date)) {
        return { status: '班', label: range.label, source: 'announced' }
      }
    }
    for (const range of year.ranges) {
      const offset = dayDiff(range.start, date)
      if (offset < 0) continue
      const span = dayDiff(range.start, range.end)
      if (offset > span) continue
      return {
        status: '休',
        label: range.label,
        dayIndex: offset + 1,
        totalDays: span + 1,
        source: 'announced',
      }
    }
    // 已公布年份但没命中：就是普通日子，不做 estimated 兜底（避免把公告年份也猜一遍）。
    return undefined
  }
  return estimate(date)
}

/** 已公布安排的年份列表（供 UI 判断"今年数据是否已收录"）。 */
export function announcedYears(): number[] {
  return Object.keys(ANNOUNCED).map(Number).sort((a, b) => a - b)
}
