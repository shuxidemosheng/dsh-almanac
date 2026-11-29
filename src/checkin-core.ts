/**
 * 打卡核心逻辑（0.4.0）：纯函数、不碰 DOM/localStorage——宿主与客户端都可复用，
 * 单测直接打这里。
 *
 * 状态语义：
 * - lastCheckIn：最后一次打卡的日期（YYYY-MM-DD）
 * - streak / bestStreak：最后一次打卡时的连续天数 / 历史最长连续
 * - zodiac：用户生肖（可选，用于运势冲煞联动；记在本机）
 *
 * 展示口径：effectiveStreak——最后打卡日是"今天或昨天"时 streak 算连续中，
 * 否则连续已断（显示 0，bestStreak 仍保留）。
 */

export interface CheckInState {
  /** 最后一次打卡日期（YYYY-MM-DD），null = 从未打卡 */
  lastCheckIn: string | null
  /** 最后一次打卡时的连续天数 */
  streak: number
  /** 历史最长连续 */
  bestStreak: number
  /** 用户生肖（可选） */
  zodiac?: string
}

/** 空状态。 */
export const CHECKIN_DEFAULT: CheckInState = { lastCheckIn: null, streak: 0, bestStreak: 0 }

/**
 * 从 localStorage 原文安全恢复状态：null/损坏 JSON/字段类型不对都回退默认，
 * 绝不抛错（打卡是娱乐功能，坏数据不能拖垮卡片）。
 */
export function loadCheckIn(raw: string | null): CheckInState {
  if (raw === null) return { ...CHECKIN_DEFAULT }
  try {
    const parsed = JSON.parse(raw) as Partial<CheckInState>
    return {
      lastCheckIn: typeof parsed.lastCheckIn === 'string' && parsed.lastCheckIn !== '' ? parsed.lastCheckIn : null,
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) && parsed.streak >= 0
        ? Math.floor(parsed.streak)
        : 0,
      bestStreak: typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak) && parsed.bestStreak >= 0
        ? Math.floor(parsed.bestStreak)
        : 0,
      ...(typeof parsed.zodiac === 'string' && parsed.zodiac !== '' ? { zodiac: parsed.zodiac } : {}),
    }
  } catch {
    return { ...CHECKIN_DEFAULT }
  }
}

/** 把 YYYY-MM-DD 解析成 UTC 日期对象（打卡日期只做日历运算，不含时区语义）。 */
function parseYmd(text: string): Date {
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) throw new Error('invalid date "' + text + '", expected YYYY-MM-DD')
  const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  if (Number.isNaN(d.getTime())) throw new Error('invalid date "' + text + '"')
  return d
}

/** YYYY-MM-DD 的前一天。 */
export function yesterdayOf(today: string): string {
  const d = parseYmd(today)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/**
 * 打卡一天：同日重复打卡幂等（返回同一引用）；昨天打过则 streak+1，
 * 否则从 1 重新开始；bestStreak 取历史最大。
 */
export function applyCheckIn(state: CheckInState, today: string): CheckInState {
  if (state.lastCheckIn === today) return state
  const consecutive = state.lastCheckIn !== null && state.lastCheckIn === yesterdayOf(today)
  const streak = consecutive ? state.streak + 1 : 1
  return {
    lastCheckIn: today,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    ...(state.zodiac !== undefined ? { zodiac: state.zodiac } : {}),
  }
}

/**
 * 展示口径的"当前连续"：最后打卡日是今天或昨天 → streak（昨天打过说明连续还在，
 * 今天打卡会 +1）；再往前 → 已断签，返回 0。bestStreak 由调用方单独展示。
 */
export function effectiveStreak(state: CheckInState, today: string): number {
  if (state.lastCheckIn === null) return 0
  if (state.lastCheckIn === today || state.lastCheckIn === yesterdayOf(today)) return state.streak
  return 0
}

// —— 连续打卡里程碑彩蛋（0.4.0） ——

export interface CheckInMilestone {
  /** 里程碑天数 */
  days: number
  /** 彩蛋标题，如 "七日不辍" */
  label: string
  /** 彩蛋引文（真实公版古语，不杜撰） */
  quote: string
  /** 引文出处 */
  source: string
}

/** 真实公版引文表：7/30/100 天各一条；key 为天数。 */
const MILESTONES: Readonly<Record<number, CheckInMilestone>> = {
  7: { days: 7, label: '七日不辍', quote: '锲而不舍，金石可镂', source: '荀子·劝学' },
  30: { days: 30, label: '卅日不辍', quote: '三十而立', source: '论语·为政' },
  100: { days: 100, label: '百日不辍', quote: '百尺竿头，更进一步', source: '景德传灯录' },
}

/** 连续打卡到达里程碑时的彩蛋；非里程碑天数返回 undefined。 */
export function milestoneFor(streak: number): CheckInMilestone | undefined {
  return MILESTONES[streak]
}
