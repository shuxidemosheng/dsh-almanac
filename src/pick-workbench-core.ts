/**
 * 「大事择日工作台」纯逻辑层（0.33.0）。
 *
 * 目标：把「挑一个好日子」从通用宜忌列表，升级为按「这件事 + 相关人 + 偏好」的
 * 透明方案：
 * 1. 硬条件过滤（黄历明确忌/诸事不宜、默认只保留黄历宜该事项、默认剔除冲参与者生肖日、
 *    仅周末、手动排除日期）——每类剔除数量都计数，用户能看到「为什么只剩这几天」。
 * 2. 透明打分：每个候选日的分数 = 下列可核对因素分值之和（无黑箱权重、无机器学习）：
 *    - 黄历宜该事项          +30
 *    - 黄道日 / 黑道日        +10 / -5（值神黄黑道）
 *    - 建除十二神口诀         成、开 +10；除、定、执 +6；危 +3；
 *                            建、满、平、收、闭、破 -3（口诀「建满平收黑，除危定执黄，成开皆可用，闭破不相当」）
 *    - 时段内黄道吉时         ≥2 个 +8；1 个 +4（已剔除冲参与者生肖的时辰）
 *    - 偏好周末（软偏好）     +8
 *    - 与参与者生肖六合/三合  每人 +4，封顶 +8
 *    - 不硬剔除冲生肖时       当日冲参与者生肖 -20（并标「已保留」）
 * 3. 吉时窗口：当日黄道吉时（`times[].tianShenLuck === '吉'`）按时段偏好筛选，
 *    并剔除与任何参与者生肖六冲的时辰（如午时冲属鼠者）。
 *
 * 本模块只列传统依据与透明分值，不保证任何结果、不替用户做最终决定；所有输出带免责声明。
 */
import { ALMANAC_TERMS, buildAlmanac, daysBetween, DISCLAIMER, judgeEvent, resolveSolar } from './lunar-core.js'
import { branchOfGanZhi, branchRelation } from './ganzhi-utils.js'
import { branchOfZodiac, computePersonChart, type MyProfile } from './my-almanac-core.js'
import type { AlmanacDay } from './types.js'

/** 择日参与者：label 用于展示，branch 为地支（子丑…亥，用于冲合判定）。 */
export interface PickParticipant {
  label: string
  branch: string
}

export type PlanTimeWindow = 'any' | 'morning' | 'afternoon'

/** 工作台扫描天数上限（与工具 schema 对齐）。 */
export const PLAN_MAX_DAYS = 180
/** 默认向后扫描天数。 */
export const PLAN_DEFAULT_DAYS = 60
/** 返回候选日上限。 */
export const PLAN_MAX_LIMIT = 12
/** 默认候选日数量。 */
export const PLAN_DEFAULT_LIMIT = 6

/** 评分因素（透明展示：分值与依据原文）。 */
export interface PlanFactor {
  label: string
  points: number
}

/** 吉时窗口。 */
export interface PlanLuckyHour {
  /** 起始 HH:mm（与 almanac.times[].start 一致） */
  start: string
  /** 时辰地支，如 "巳" */
  name: string
  /** 时辰干支，如 "丁巳" */
  ganZhi: string
  /** 展示标签，如 "巳时（09:00–11:00）" */
  label: string
}

export interface PlanCandidate {
  date: string
  weekday: string
  lunarText: string
  dayGanZhi: string
  zhiXing: string
  tianShen: string
  tianShenType: string
  /** 当日冲生肖（黄历通用口径，来自 chongSha.zodiac） */
  chongZodiac: string
  /** 黄历五档判定（宜/未明确；忌/不宜已在过滤阶段剔除） */
  verdict: '宜' | '未明确'
  /** 透明总分 = factors 的 points 之和 */
  score: number
  factors: PlanFactor[]
  /** 所选时段内、且不冲参与者生肖的黄道吉时 */
  luckyHours: PlanLuckyHour[]
  /** 当日特别说明（如非硬模式保留的冲生肖提示） */
  notes: string[]
}

export interface PlanExcluded {
  /** 实际扫描天数 */
  scanned: number
  /** 黄历明确忌或不宜（诸事不宜/馀事勿取）被剔除 */
  byEventJi: number
  /** 未选「只要黄历宜该事项」时不会出现；选了则统计黄历未明确而被剔除 */
  notYi: number
  /** 冲参与者生肖被剔除（avoidClash=true 时） */
  byClash: number
  /** 非周末被剔除（weekendOnly=true 时） */
  byWeekend: number
  /** 手动排除日期命中数 */
  manualExcluded: number
  /** 通过全部硬条件进入打分的天数 */
  kept: number
}

export interface PickPlanOptions {
  /** 事项（口语或标准词条） */
  event: string
  /** 扫描起点（默认今天） */
  startDate?: string
  /** 扫描终点（含）；与 startDate 配合；不给则按 days 向后扫 */
  endDate?: string
  /** 未给 endDate 时的扫描天数（1–180，默认 60） */
  days?: number
  /** 参与者（本人 + 亲友 + 临时添加） */
  participants?: readonly PickParticipant[]
  /** 默认 true：剔除与任何参与者生肖六冲的日子 */
  avoidClash?: boolean
  /** 默认 true：只保留黄历「宜」该事项的日子（未明确剔除；忌/不宜始终剔除） */
  requireYi?: boolean
  /** 默认 false：只保留周六/周日 */
  weekendOnly?: boolean
  /** 默认 false：周末加分（软偏好） */
  preferWeekend?: boolean
  /** 吉时时段偏好（默认不限） */
  timeWindow?: PlanTimeWindow
  /** 手动排除的日期列表（YYYY-MM-DD） */
  excludeDates?: readonly string[]
  /** 返回候选上限（1–12，默认 6） */
  limit?: number
}

export interface PickPlanResult {
  event: string
  matchedEvent: boolean
  resolvedTerms: string[]
  /** 事项未收录时给模型/用户的可选词条 */
  availableTerms?: string[]
  rangeStart: string
  rangeEnd: string
  totalDays: number
  participants: PickParticipant[]
  options: {
    avoidClash: boolean
    requireYi: boolean
    weekendOnly: boolean
    preferWeekend: boolean
    timeWindow: PlanTimeWindow
    limit: number
  }
  excluded: PlanExcluded
  /** 进入打分的候选总数（截取 limit 前） */
  totalCandidates: number
  candidates: PlanCandidate[]
  scoringNotes: string[]
  notes: string[]
  disclaimer: string
}

/** 十二时辰时间范围（子时跨日，按传统写法）。 */
const HOUR_RANGES: Readonly<Record<string, string>> = {
  子: '23:00–01:00', 丑: '01:00–03:00', 寅: '03:00–05:00', 卯: '05:00–07:00',
  辰: '07:00–09:00', 巳: '09:00–11:00', 午: '11:00–13:00', 未: '13:00–15:00',
  申: '15:00–17:00', 酉: '17:00–19:00', 戌: '19:00–21:00', 亥: '21:00–23:00',
}

/** 建除十二神口诀分值：成、开皆可用（+10）；除、定、执为黄道建除（+6）；危亦在黄（+3）；其余按「黑/不相当」-3。 */
const JIANCHU_SCORES: Readonly<Record<string, number>> = {
  成: 10, 开: 10,
  除: 6, 定: 6, 执: 6,
  危: 3,
  建: -3, 满: -3, 平: -3, 收: -3, 闭: -3, 破: -3,
}
const JIANCHU_RULE_TEXT = '建除口诀「建满平收黑，除危定执黄，成开皆可用，闭破不相当」'

/** 打分规则说明（输出给 UI 与模型，保持完全透明）。 */
export const PLAN_SCORING_NOTES: readonly string[] = [
  '黄历宜该事项 +30（选「只要黄历宜该事项」时未明确日已先被剔除）',
  '值神黄道日 +10；黑道日 -5',
  `建除十二神按${JIANCHU_RULE_TEXT}：成、开 +10；除、定、执 +6；危 +3；建、满、平、收、闭、破 -3`,
  '所选时段内黄道吉时 ≥2 个 +8；1 个 +4（已剔除与参与者生肖六冲的时辰）',
  '偏好周末 +8（仅软偏好；「只要周末」是硬条件）',
  '与参与者生肖六合/三合：每人 +4，最多 +8',
  '关闭「避开冲参与者生肖」后：当日冲参与者生肖 -20 并标「已保留」',
]

/** 参与者生肖/本人 + 亲友档案 → 地支列表（纯函数，供工作台与工具共用）。 */
export function participantsFromProfile(
  profile: MyProfile,
  options?: { includeSelf?: boolean; relativeIds?: readonly string[] | null },
): PickParticipant[] {
  const out: PickParticipant[] = []
  const includeSelf = options?.includeSelf !== false
  if (includeSelf && profile.self !== undefined) {
    try {
      const chart = computePersonChart(profile.self)
      out.push({ label: '本人（我）', branch: chart.yearBranch })
    } catch { /* 档案异常时忽略本人，不阻断择日 */ }
  }
  const ids = options?.relativeIds ?? null
  for (const rel of profile.relatives) {
    if (ids !== null && !ids.includes(rel.id)) continue
    const branch = branchOfZodiac(rel.zodiac)
    if (branch !== undefined) out.push({ label: rel.label, branch })
  }
  return out
}

/** 时段偏好的中文说明。 */
export function timeWindowLabel(window: PlanTimeWindow): string {
  return window === 'morning' ? '上午 07:00–12:00' : window === 'afternoon' ? '下午 12:00–18:00' : '不限时段'
}

/** 某时辰起始小时（HH:mm → 小时数）。 */
function startHourOf(start: string): number {
  const h = Number(start.slice(0, 2))
  return Number.isFinite(h) ? h : 0
}

/** 时辰是否落在时段偏好内（按时辰起始时刻判定；上午 [7,12)，下午 [12,18)）。 */
function inTimeWindow(start: string, window: PlanTimeWindow): boolean {
  if (window === 'any') return true
  const h = startHourOf(start)
  return window === 'morning' ? (h >= 7 && h < 12) : (h >= 12 && h < 18)
}

/**
 * 取某日黄道吉时（按时段偏好过滤，并剔除与参与者生肖六冲的时辰）。
 * 只取 tianShenLuck === '吉' 的时辰格；最多返回 4 个。
 */
export function luckyHoursFor(
  day: AlmanacDay,
  options: { timeWindow?: PlanTimeWindow; participants?: readonly PickParticipant[]; avoidClash?: boolean },
): PlanLuckyHour[] {
  const window = options.timeWindow ?? 'any'
  const participants = options.participants ?? []
  const avoidClash = options.avoidClash !== false
  const out: PlanLuckyHour[] = []
  for (const slot of day.times) {
    if (slot.tianShenLuck !== '吉') continue
    if (!inTimeWindow(slot.start, window)) continue
    // 时辰地支（slot.name 即子丑…亥）与参与者生肖六冲 → 剔除
    if (avoidClash && participants.some(p => branchRelation(slot.name, p.branch) === '六冲')) continue
    const range = HOUR_RANGES[slot.name] ?? ''
    out.push({
      start: slot.start,
      name: slot.name,
      ganZhi: slot.ganZhi,
      label: range !== '' ? `${slot.name}时（${range}）` : `${slot.name}时`,
    })
    if (out.length >= 4) break
  }
  return out
}

/** 校验 YYYY-MM-DD 并规范化；非法抛错（供 UI 与工具提示）。 */
function normalizeDate(raw: string, label: string): string {
  const solar = resolveSolar(raw, label)
  return solar.toYmd() as string
}

/**
 * 大事择日核心：扫描日期范围，按硬条件过滤 + 透明打分输出候选日与吉时。
 *
 * 规则：
 * - 黄历明确「忌」或「不宜」（诸事不宜/馀事勿取日）一律剔除；
 * - `requireYi`（默认 true）时黄历未明确该事项的日子也剔除，只留「宜」；
 * - `avoidClash`（默认 true）时剔除日支与任一参与者生肖六冲的日子；
 * - `weekendOnly` 只留周六/周日；
 * - 其余进入打分（见 PLAN_SCORING_NOTES），按分数降序、同分日期升序取前 `limit`。
 */
export function planPickDays(options: PickPlanOptions): PickPlanResult {
  const event = typeof options.event === 'string' ? options.event.trim() : ''
  if (event === '') throw new Error('event is required (e.g. 搬家 / 结婚 / 开业 / 签约)')
  const startRaw = options.startDate !== undefined && options.startDate !== '' ? options.startDate : undefined
  const endRaw = options.endDate !== undefined && options.endDate !== '' ? options.endDate : undefined
  const startSolar = resolveSolar(startRaw, 'startDate')
  const startYmd = startSolar.toYmd() as string
  let span: number
  if (endRaw !== undefined) {
    const endYmd = normalizeDate(endRaw, 'endDate')
    span = daysBetween(startYmd, endYmd) + 1
    if (span < 1) throw new Error(`endDate (${endYmd}) must be on or after startDate (${startYmd})`)
  } else {
    span = options.days ?? PLAN_DEFAULT_DAYS
  }
  if (!Number.isInteger(span) || span < 1 || span > PLAN_MAX_DAYS) {
    throw new Error(`date range must be 1-${PLAN_MAX_DAYS} days, got ${span}`)
  }
  const limit = Math.min(Math.max(Math.floor(options.limit ?? PLAN_DEFAULT_LIMIT), 1), PLAN_MAX_LIMIT)
  const avoidClash = options.avoidClash !== false
  const requireYi = options.requireYi !== false
  const weekendOnly = options.weekendOnly === true
  const preferWeekend = options.preferWeekend === true
  const timeWindow: PlanTimeWindow = options.timeWindow ?? 'any'
  const participants = (options.participants ?? []).filter(p => p.branch !== '' && p.label !== '')

  // 手动排除日期先做合法性校验，非法直接抛错（避免静默忽略用户的排除条件）
  const excludeSet = new Set<string>()
  for (const raw of options.excludeDates ?? []) {
    if (typeof raw === 'string' && raw.trim() !== '') excludeSet.add(normalizeDate(raw.trim(), 'excludeDates'))
  }

  const resolvedTerms = judgeEvent(buildAlmanac(startYmd), event).resolvedTerms
  const endSolar = startSolar.next(span - 1)
  const rangeEnd = endSolar.toYmd() as string

  const excluded: PlanExcluded = {
    scanned: span,
    byEventJi: 0,
    notYi: 0,
    byClash: 0,
    byWeekend: 0,
    manualExcluded: 0,
    kept: 0,
  }
  const result: PickPlanResult = {
    event,
    matchedEvent: resolvedTerms.length > 0,
    resolvedTerms,
    rangeStart: startYmd,
    rangeEnd,
    totalDays: span,
    participants,
    options: { avoidClash, requireYi, weekendOnly, preferWeekend, timeWindow, limit },
    excluded,
    totalCandidates: 0,
    candidates: [],
    scoringNotes: [...PLAN_SCORING_NOTES],
    notes: [],
    disclaimer: DISCLAIMER,
  }

  if (resolvedTerms.length === 0) {
    // 未识别事项：把可选词条交给调用方（模型/用户），不扫描
    result.availableTerms = [...ALMANAC_TERMS.filter(
      term => term.length >= 2 && term !== '诸事不宜' && term !== '无' && term !== '馀事勿取',
    )]
    result.notes.push(`事项 "${event}" 未匹配到黄历词条；请从 availableTerms 选一个标准说法（如 移徙/入宅/嫁娶/开市/立券/出行）。`)
    return result
  }

  const scored: PlanCandidate[] = []
  for (let i = 0; i < span; i += 1) {
    const solar = startSolar.next(i)
    const date = solar.toYmd() as string
    if (excludeSet.has(date)) { excluded.manualExcluded += 1; continue }

    const almanac = buildAlmanac(date)
    const verdict = judgeEvent(almanac, event)
    // 黄历明确忌/不宜：始终剔除（传统上大事勿用）
    if (verdict.verdict === '忌' || verdict.verdict === '不宜') { excluded.byEventJi += 1; continue }
    // 未明确：按 requireYi 决定是否保留
    if (verdict.verdict === '未明确' && requireYi) { excluded.notYi += 1; continue }

    const weekday = `周${solar.getWeekInChinese() as string}`
    if (weekendOnly && weekday !== '周六' && weekday !== '周日') { excluded.byWeekend += 1; continue }

    const dayBranch = branchOfGanZhi(almanac.ganzhi.day)
    const clashed = participants.filter(p => branchRelation(dayBranch, p.branch) === '六冲')
    if (clashed.length > 0 && avoidClash) { excluded.byClash += 1; continue }

    excluded.kept += 1
    const factors: PlanFactor[] = []
    const notes: string[] = []

    if (verdict.verdict === '宜') {
      factors.push({ label: `黄历宜「${resolvedTerms.join(' / ')}」`, points: 30 })
    } else {
      factors.push({ label: '黄历未明确列入宜项', points: 0 })
    }

    if (almanac.tianShenType === '黄道') {
      factors.push({ label: `黄道日（值神 ${almanac.tianShen}）`, points: 10 })
    } else {
      factors.push({ label: `黑道日（值神 ${almanac.tianShen}）`, points: -5 })
    }

    const jianchu = JIANCHU_SCORES[almanac.zhiXing] ?? 0
    if (jianchu !== 0) {
      factors.push({ label: `建除 ${almanac.zhiXing}日（${JIANCHU_RULE_TEXT}）`, points: jianchu })
    }

    const luckyHours = luckyHoursFor(almanac, { timeWindow, participants, avoidClash })
    if (luckyHours.length >= 2) {
      factors.push({ label: `所选时段内黄道吉时 ${luckyHours.length} 个`, points: 8 })
    } else if (luckyHours.length === 1) {
      factors.push({ label: '所选时段内黄道吉时 1 个', points: 4 })
    }

    const isWeekend = weekday === '周六' || weekday === '周日'
    if (preferWeekend && !weekendOnly && isWeekend) {
      factors.push({ label: '周末（偏好加分）', points: 8 })
    }

    // 与参与者生肖的六合/三合：每人 +4，封顶 +8（只列非冲的关系）
    let harmonyPoints = 0
    for (const p of participants) {
      const rel = branchRelation(dayBranch, p.branch)
      if ((rel === '六合' || rel === '三合') && harmonyPoints < 8) {
        factors.push({ label: `与「${p.label}」生肖${rel}`, points: 4 })
        harmonyPoints += 4
      }
    }

    if (clashed.length > 0) {
      // 只在 avoidClash=false 时走到这里
      const names = clashed.map(p => `${p.label}（${p.branch}）`).join('、')
      factors.push({ label: `今日冲 ${names}（已按设置保留）`, points: -20 })
      notes.push(`今日日支 ${dayBranch} 与 ${names} 生肖六冲——你关闭了「避开冲生肖」，仅作提示。`)
    }

    const score = factors.reduce((sum, f) => sum + f.points, 0)
    scored.push({
      date,
      weekday,
      lunarText: almanac.lunarText,
      dayGanZhi: almanac.ganzhi.day,
      zhiXing: almanac.zhiXing,
      tianShen: almanac.tianShen,
      tianShenType: almanac.tianShenType,
      chongZodiac: almanac.chongSha.zodiac,
      verdict: verdict.verdict === '宜' ? '宜' : '未明确',
      score,
      factors,
      luckyHours,
      notes,
    })
  }

  scored.sort((a, b) => (b.score - a.score) || a.date.localeCompare(b.date))
  result.totalCandidates = scored.length
  result.candidates = scored.slice(0, limit)

  // 汇总结论说明（给模型/用户看，不做“一定选它”的断言）
  if (scored.length === 0) {
    result.notes.push(
      `范围内 ${span} 天没有满足全部硬条件的候选：黄历忌/不宜 ${excluded.byEventJi} 天、未明确 ${excluded.notYi} 天、`
      + `冲参与者生肖 ${excluded.byClash} 天、非周末 ${excluded.byWeekend} 天、手动排除 ${excluded.manualExcluded} 天。`
      + '可以放宽「只要黄历宜该事项」（requireYi=false）、扩大日期范围或关闭「只要周末」。',
    )
  } else {
    result.notes.push(`共扫描 ${span} 天，进入打分的候选 ${scored.length} 天，按透明分值列出前 ${result.candidates.length} 天。`)
    if (excluded.byClash > 0) {
      result.notes.push(`已剔除冲参与者生肖（${participants.map(p => `${p.label}·${p.branch}`).join('、')}）的日期 ${excluded.byClash} 天。`)
    }
  }
  return result
}
