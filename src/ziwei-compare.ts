/**
 * 紫微口径对照（0.28.0）：同一个盘只换一个开关，列出差异。
 *
 * 两个对照：
 * 1. 闰月三口径：折中法（split）/ 全按本月（current）/ 全按下月（next）；
 * 2. 真太阳时：钟表时间 vs 经度校正后（仅在填了经度且校正后结果不同时显示差异）。
 *
 * 口径：只列变化项（命宫/身宫/五行局/命主/身主/命宫主星/十二宫星曜），
 * 不判哪套更准、不改盘面；不同流派差异如实并列。
 */
import { buildZiweiAtClock } from './lunar-core.js'
import type { ZiweiChart, ZiweiPalace } from './types.js'
import type { ZiweiLeapMonthRule } from './ziwei.js'

export interface ZiweiRuleColumn {
  rule: ZiweiLeapMonthRule
  label: string
  chart: ZiweiChart | null
  error?: string
}

export interface CompareRow {
  label: string
  /** 与 columnLabels 对齐 */
  values: string[]
  changed: boolean
}

export interface ZiweiLeapCompare {
  columnLabels: string[]
  columnRules: ZiweiLeapMonthRule[]
  currentIndex: number
  /** 关键字段（仅含发生变化的行） */
  rows: CompareRow[]
  /** 十二宫星曜/四化差异（仅含发生变化的宫） */
  palaceRows: CompareRow[]
  identical: boolean
  changedCount: number
}

export interface ZiweiSolarCompare {
  columnLabels: [string, string]
  /** 关键字段（仅含发生变化的行） */
  rows: CompareRow[]
  identical: boolean
  changedCount: number
}

export const ZIWEI_RULE_COLUMNS: readonly { rule: ZiweiLeapMonthRule; label: string }[] = [
  { rule: 'split', label: '折中法' },
  { rule: 'current', label: '全按本月' },
  { rule: 'next', label: '全按下月' },
]

function parseDate(date: string): [number, number, number] | null {
  const parts = date.split('-').map(Number)
  if (parts.length !== 3 || parts.some(value => !Number.isFinite(value))) return null
  return [parts[0]!, parts[1]!, parts[2]!]
}

function buildRuleChart(year: number, month: number, day: number, hour: number, longitude: number | undefined, rule: ZiweiLeapMonthRule): ZiweiChart | null {
  try {
    return buildZiweiAtClock({
      year, month, day, hour, minute: 0,
      ...(longitude === undefined ? {} : { longitude }),
      leapMonthRule: rule,
    })
  } catch {
    return null
  }
}

function mingMainStars(chart: ZiweiChart): string {
  const ming = chart.palaces.find(palace => palace.name === '命宫')
  const stars = (ming?.stars ?? []).filter(star => star.type === '主星').map(star => star.name)
  return stars.length === 0 ? '（无主星）' : stars.join('、')
}

function palaceStars(palace: ZiweiPalace | undefined): string {
  if (palace === undefined) return '（无）'
  if (palace.stars.length === 0) return '（空宫）'
  return palace.stars.map(star => `${star.name}${star.hua !== undefined && star.hua !== '' ? `化${star.hua}` : ''}`).join('、')
}

/** 关键字段取值器（与对照表行顺序一致）。 */
const FIELD_PICKERS: readonly { label: string; pick: (chart: ZiweiChart) => string }[] = [
  { label: '命宫', pick: chart => chart.mingGong },
  { label: '身宫', pick: chart => chart.shenGong },
  { label: '五行局', pick: chart => chart.wuXingJu },
  { label: '命主', pick: chart => chart.mingZhu },
  { label: '身主', pick: chart => chart.shenZhu },
  { label: '命宫主星', pick: mingMainStars },
]

function compareCharts(charts: readonly (ZiweiChart | null)[], columnLabels: string[]): { rows: CompareRow[]; palaceRows: CompareRow[] } {
  const rows: CompareRow[] = []
  for (const picker of FIELD_PICKERS) {
    const values = charts.map(chart => chart === null ? '—' : picker.pick(chart))
    if (new Set(values).size > 1) rows.push({ label: picker.label, values, changed: true })
  }
  // 十二宫按宫名对比星曜/四化：只列有差异的宫
  const base = charts.find(chart => chart !== null)
  const palaceRows: CompareRow[] = []
  if (base !== undefined) {
    for (const palace of base.palaces) {
      const values = charts.map(chart => {
        if (chart === null) return '—'
        return palaceStars(chart.palaces.find(item => item.name === palace.name))
      })
      if (new Set(values).size > 1) palaceRows.push({ label: `${palace.name}星曜`, values, changed: true })
    }
  }
  return { rows, palaceRows }
}

/** 闰月三口径对照：输入与紫微面板一致（公历日期 + 小时 + 可选经度 + 当前口径）。 */
export function compareZiweiRules(input: {
  date: string
  hour: number
  longitude?: number
  currentRule: ZiweiLeapMonthRule
}): ZiweiLeapCompare | null {
  const ymd = parseDate(input.date)
  if (ymd === null) return null
  const [year, month, day] = ymd
  const columns: ZiweiRuleColumn[] = ZIWEI_RULE_COLUMNS.map(({ rule, label }) => ({
    rule, label, chart: buildRuleChart(year, month, day, input.hour, input.longitude, rule),
  }))
  if (columns.every(column => column.chart === null)) return null
  const { rows, palaceRows } = compareCharts(columns.map(column => column.chart), columns.map(column => column.label))
  const currentIndex = Math.max(0, columns.findIndex(column => column.rule === input.currentRule))
  return {
    columnLabels: columns.map(column => column.label),
    columnRules: columns.map(column => column.rule),
    currentIndex,
    rows,
    palaceRows,
    identical: rows.length === 0 && palaceRows.length === 0,
    changedCount: rows.length + palaceRows.length,
  }
}

/** 真太阳时对照：同一口径下，钟表时间 vs 经度校正后；未填经度返回 null。 */
export function compareZiweiSolarTime(input: {
  date: string
  hour: number
  longitude?: number
  currentRule: ZiweiLeapMonthRule
}): ZiweiSolarCompare | null {
  if (input.longitude === undefined) return null
  const ymd = parseDate(input.date)
  if (ymd === null) return null
  const [year, month, day] = ymd
  const clock = buildRuleChart(year, month, day, input.hour, undefined, input.currentRule)
  const solar = buildRuleChart(year, month, day, input.hour, input.longitude, input.currentRule)
  if (clock === null && solar === null) return null
  const columnLabels: [string, string] = ['钟表时间', `真太阳时（经度 ${input.longitude}°）`]
  const { rows } = compareCharts([clock, solar], columnLabels)
  return {
    columnLabels,
    rows,
    identical: rows.length === 0,
    changedCount: rows.length,
  }
}
