/**
 * lunar-javascript 的封装层：把 CJS 库的散装 API 收敛成本插件工具需要的
 * 强类型数据结构，外加"择日事项 → 黄历词条"的别名映射。
 *
 * 该库零依赖、纯本地计算（节气用天文算法，宜忌用作者整理的查表数据），运行时
 * 不发起任何网络请求。宜忌数据作者自注"可能与其他数据有出入"，所有出口都带
 * 免责声明。
 */
import lunarPkg from 'lunar-javascript'
import { devHintsFor } from './dev-map.js'
import { holidayOf } from './festival-data.js'
import { folkFestivalsOf } from './folk-festivals.js'
import { buildBoneWeight } from './bone-weight.js'
import { compareCompatibility } from './compatibility.js'
import { buildZiwei } from './ziwei.js'
import type { ZiweiLeapMonthRule } from './ziwei.js'
import { hourBranchOrdinal } from './ganzhi-utils.js'
import { adjustToStandardTime } from './solar-time.js'
import { addDaysYmd, isValidYmdText } from './day-math.js'
import type { SolarCorrectionOptions } from './solar-time.js'

/**
 * 起卦时刻干支选项：真太阳时/夏令时校正 + 晚子时日柱口径。
 * `sect` 与八字 `BaziInput.sect` 同义：1（缺省）= 23:00 起算次日日柱；2 = 晚子时（23:00–24:00）日柱仍算当天。
 * 注意：六爻默认（缺省）沿用 23 点换日（与八字默认 sect=2 不同），需要对齐时显式传 sect。
 */
export interface GuaPillarOptions extends SolarCorrectionOptions {
  sect?: 1 | 2
}
// CJS default interop：取整体对象再解构（不依赖 Node 对 CJS 的具名导出探测）。
const { Solar, Lunar, LunarUtil } = lunarPkg as { Solar: any; Lunar: any; LunarUtil: { SHI_SHEN: Record<string, string> } }

/** 所有工具输出统一携带的免责声明。 */
export const DISCLAIMER =
  '传统历法与命理内容仅供参考与娱乐，不构成任何专业建议。宜忌数据由开源万年历库整理，可能与其他黄历版本存在出入。'

/** 择日扫描的日期上限：黄历词条是按天的，超过两个月的扫描对模型没有意义。 */
export const PICK_MAX_DAYS = 62
/** 择日返回明细的上限：超过 40 条命中说明范围内吉日很密，列表没必要全给。 */
export const PICK_MAX_LISTED = 40
/** forward 模式向后扫描的天数上限（返回值有 limit 封顶，token 可控，所以范围可以放宽）。 */
export const PICK_FORWARD_MAX_DAYS = 180
/** forward 模式默认命中上限。 */
export const PICK_FORWARD_DEFAULT_LIMIT = 5
/** 宜/忌列表里的占位词，不参与事项匹配（"无"/"馀事勿取"/"诸事不宜"）。 */
const PLACEHOLDER_TERMS: readonly string[] = ['无', '馀事勿取', '诸事不宜']

// —— 日期解析 ——

/** 解析 YYYY-MM-DD 字符串；非法格式/越界月日抛出友好错误。 */
function parseYmd(text: string, label: string): { year: number; month: number; day: number } {
  // 用 String.match 而不是 RegExp.exec：静态扫描器会把 ".exec(" 误判为 shell
  // 命令执行点（本文件的历法计算全部纯函数、不起子进程；系统通知子进程在 notify.ts 走 execFile）。
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) {
    throw new Error(`${label} must be Gregorian date "YYYY-MM-DD" (e.g. 2026-01-15), got "${text}"`)
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12) throw new Error(`${label}: month must be 1-12, got ${month}`)
  if (day < 1 || day > 31) throw new Error(`${label}: day must be 1-31, got ${day}`)
  return { year, month, day }
}

/**
 * 两个 YYYY-MM-DD 之间的整天数（to - from），返回负数表示 to 在 from 之前。
 *
 * 用 Date.UTC 构造再相减，避开本机时区与夏令时：黄历日期是"日历日"，不含时刻
 * 语义，用本地时间构造会在跨时区/夏令时切换时差出一天。日期非法直接抛错，
 * 由调用方决定是否兜底（客户端展示层一律 try/catch）。
 */
export function daysBetween(from: string, to: string): number {
  const a = parseYmd(from, 'from')
  const b = parseYmd(to, 'to')
  // parseYmd 只查 1-12 / 1-31，2 月 30 日这种要靠 createSolar 的回读校验拦住
  // （与 buildAlmanac 同一口径，避免"倒计时算出 0 天"这种静默错误）。
  createSolar(a.year, a.month, a.day, 'from')
  createSolar(b.year, b.month, b.day, 'to')
  const msFrom = Date.UTC(a.year, a.month - 1, a.day)
  const msTo = Date.UTC(b.year, b.month - 1, b.day)
  return Math.round((msTo - msFrom) / 86_400_000)
}

/**
 * 构造 Solar 前先做真实公历存在性校验：lunar-javascript 不校验公历日期
 * （2026-02-30 会被原样接受并推出错误的农历），所以用宿主 Date 做回读检查。
 */
function createSolar(year: number, month: number, day: number, label: string): any {
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new Error(`${label}: not a valid Gregorian date ${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`)
  }
  return Solar.fromYmd(year, month, day)
}

/** 今天（本机时区）的 Solar 对象。 */
function todaySolar(): any {
  const now = new Date()
  return Solar.fromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

/**
 * 把可选的 date 参数变成 Solar 对象。
 * 未提供 → 今天；提供 → 校验后构造（Solar.fromYmd 对 2 月 30 日这类日期会抛错）。
 */
/** 起卦/起课用的「标准时刻」（0.14.0）：钟表日期 + 小时经真太阳时/夏令时校正后的结果。 */
export interface CastClock {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  /** 真的发生了校正（经度不为 120°、触发夏令时回拨或启用均时差）时才存在 */
  adjustment?: import('./types.js').SolarTimeAdjustment
}

/**
 * 起卦/起课时刻校正（0.14.0）：把「钟表日期 + 小时」换算成排盘用的标准时刻。
 *
 * 与 buildBazi 同一口径：先还原夏令时（1986–1991 夏季默认回拨 60 分钟，与 bazi_chart 一致），
 * 再按经度修正，可选叠加均时差。不给 options 时只有夏令时回拨会生效——跨日时日期一起退。
 * 未指定 hour 且按「此刻」起卦时，带上当前分钟，避免经度校正后落在时辰边界却判错。
 */
export function castClockOf(
  date: string | undefined,
  hour: number | undefined,
  options?: SolarCorrectionOptions,
): CastClock {
  const now = new Date()
  const useToday = date === undefined || date === ''
  let year = now.getFullYear()
  let month = now.getMonth() + 1
  let day = now.getDate()
  if (!useToday) {
    const parsed = parseYmd(date, 'date')
    year = parsed.year
    month = parsed.month
    day = parsed.day
    // 先做公历存在性校验（2 月 30 日之类）
    createSolar(year, month, day, 'date')
  }
  const h = hour ?? (useToday ? now.getHours() : 0)
  if (!Number.isInteger(h) || h < 0 || h > 23) {
    throw new Error(`hour must be an integer 0-23, got ${String(hour)}`)
  }
  const minute = hour === undefined && useToday ? now.getMinutes() : 0
  const adjusted = adjustToStandardTime({
    year,
    month,
    day,
    hour: h,
    minute,
    ...(options?.longitude === undefined ? {} : { longitude: options.longitude }),
    ...(options?.dst === undefined ? {} : { dst: options.dst }),
    ...(options?.equationOfTime === undefined ? {} : { equationOfTime: options.equationOfTime }),
  })
  const changed = adjusted.deltaMinutes !== 0 || adjusted.dstApplied
  return {
    year: adjusted.year,
    month: adjusted.month,
    day: adjusted.day,
    hour: adjusted.hour,
    minute: adjusted.minute,
    ...(changed
      ? {
          adjustment: {
            notes: adjusted.notes,
            deltaMinutes: adjusted.deltaMinutes,
            dstApplied: adjusted.dstApplied,
          },
        }
      : {}),
  }
}

/** 起卦时刻 → Solar 对象（0.14.0，梅花易数 / 小六壬用）。 */
export function castSolar(
  date: string | undefined,
  hour: number | undefined,
  options?: SolarCorrectionOptions,
): { solar: any; clock: CastClock } {
  const clock = castClockOf(date, hour, options)
  return {
    solar: Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, 0),
    clock,
  }
}

/**
 * 取起卦时的日干（0.7.0，六爻起六神用）。
 *
 * 六爻的日辰以**子时换日**：23:00 起已算次日，因此必须用 getDayGanExact()。
 * 注意不能复用 resolveSolar——它只取年月日，时分被丢掉后退化成 0 点，
 * Exact 也就无从判断子时，23:30 起卦会拿到当天（而非次日）的日干，六神整盘偏移一格。
 *
 * @param date 公历 YYYY-MM-DD，缺省今天
 * @param hour 小时 0-23，缺省当前小时（仅缺省日期时有意义）
 * @param options 真太阳时/夏令时校正（0.14.0）：给了经度按校正后的时刻取日干
 */
export function dayGanOf(date?: string, hour?: number, options?: GuaPillarOptions): string {
  const clock = castClockOf(date, hour, options)
  const lunar = Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, 0).getLunar()
  // 晚子时口径（sect，与八字同义）：1/缺省 = 23 点后算次日（getDayGanExact）；2 = 晚子时日柱仍算当天（getDayGan）
  return (options?.sect === 2 ? lunar.getDayGan() : lunar.getDayGanExact()) as string
}

/**
 * 起卦时刻的月建 / 日辰干支（与 dayGanOf 同一精确口径）：
 * - `dayGanZhi` 用 `getDayInGanZhiExact()`（23 点晚子时换日，与 `getDayGanExact()` 同源，
 *   保证天干、地支、旬空、六神同属一个日柱，不会在 23:00–24:00 出现干是次日、支是当天的错位）；
 * - `monthGanZhi` 用 `getMonthInGanZhiExact()`（按十二「节」精确到交节时刻换月柱，如惊蛰交节后才换卯月），
 *   与六爻月建口径一致；`dayGan` 直接取 `dayGanZhi[0]`。
 */
export function guaPillarsOf(date?: string, hour?: number, options?: GuaPillarOptions): {
  dayGan: string
  dayGanZhi: string
  monthGanZhi: string
} {
  const clock = castClockOf(date, hour, options)
  const lunar = Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, 0).getLunar()
  // 日辰：默认 getDayInGanZhiExact（23 点换日，与 getDayGanExact 同源）；sect=2 时改用 getDayInGanZhi（晚子时日柱仍算当天，干与支同属当天一柱）
  const dayGanZhi = (options?.sect === 2 ? lunar.getDayInGanZhi() : lunar.getDayInGanZhiExact()) as string
  // 月建不受晚子时影响，始终按十二节交节时刻换月
  const monthGanZhi = lunar.getMonthInGanZhiExact() as string
  return { dayGan: dayGanZhi.slice(0, 1), dayGanZhi, monthGanZhi }
}

export function resolveSolar(date: string | undefined, label: string): any {
  if (date === undefined || date === '') return todaySolar()
  const { year, month, day } = parseYmd(date, label)
  try {
    return createSolar(year, month, day, label)
  } catch (error) {
    if (error instanceof Error && /not a valid Gregorian date/.test(error.message)) throw error
    throw new Error(`${label}: not a valid Gregorian date "${date}" (${error instanceof Error ? error.message : String(error)})`)
  }
}

// —— 今日黄历 ——

/** 农历文本：干支(生肖)年 + 月日（闰月带"闰"字），如 "丙午(马)年十月廿一"。 */
function lunarTextOf(lunar: any): string {
  const leapPrefix = lunar.getMonth() < 0 ? '闰' : ''
  return `${lunar.getYearInGanZhi()}(${lunar.getYearShengXiao()})年${leapPrefix}${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`
}

/** 校验可选的 hour 参数（0-23 整数）。 */
function validateHourArg(hour: number | undefined): void {
  if (hour !== undefined && (!Number.isInteger(hour) || hour < 0 || hour > 23)) {
    throw new Error('hour must be an integer 0-23 (24h clock)')
  }
}

/**
 * 紫白九星短名（0.38.0）：库的九星对象 → "一白"（数 + 色）。
 * 年 / 月 / 日 / 时九星共用；库的 toString() 是 "一白水天枢"（带五行与玄空星名），太长，展示用短名。
 */
function nineStarName(star: any): string {
  return `${star.getNumber()}${star.getColor()}`
}

/** 十二时辰吉时格：lunar.getTimes() 返回 13 条（子时跨 00:00 与 23:00 各一条）。 */
function timesGridOf(lunar: any): import('./types.js').TimeSlot[] {
  return (lunar.getTimes() as any[]).map(time => {
    const ganZhi = time.getGanZhi() as string
    return {
      start: time.getMinHm() as string,
      // 时辰名取干支第二字（地支）。
      name: ganZhi.slice(1),
      ganZhi,
      tianShenType: time.getTianShenType() as string,
      tianShenLuck: time.getTianShenLuck() as string,
      nineStar: nineStarName(time.getNineStar()),
    }
  })
}

/** 24 小时制 hour → getTimes() 数组下标（0=早子 00:00，12=晚子 23:00）。 */
function hourIndex(hour: number): number {
  if (hour === 0) return 0
  if (hour === 23) return 12
  return Math.floor((hour + 1) / 2)
}

/** buildAlmanac 的可选行为开关（0.5.0）。 */
export interface BuildAlmanacOptions {
  /**
   * 开启后附加 devHints（程序员视角：宜忌词条 → 开发动作）。
   * 默认关闭，保证既有调用方的输出形状不变；只有词条命中映射表时才挂字段。
   */
  developerView?: boolean
}

/** 生成单日完整黄历数据。date 未提供时取今天；hour 提供时附该时辰完整宜忌；event 提供时附单事项判定。 */
export function buildAlmanac(
  date: string | undefined,
  hour?: number,
  event?: string,
  options?: BuildAlmanacOptions,
): import('./types.js').AlmanacDay {
  validateHourArg(hour)
  const solar = resolveSolar(date, 'date')
  const lunar = solar.getLunar()
  const nextJieQi = lunar.getNextJieQi()
  // 今日物候（0.16.0）：lunar-javascript 自带 72 候表，getHou() 给"节气 候序"、
  // getWuHou() 给物候名（如 大雪 三候 · 荔挺出）。仅展示用，异常时留空不拖垮黄历。
  let wuHou = ''
  try {
    const hou = lunar.getHou()
    const wuHouName = lunar.getWuHou()
    if (typeof hou === 'string' && typeof wuHouName === 'string' && hou !== '' && wuHouName !== '') {
      wuHou = `${hou} · ${wuHouName}`
    }
  } catch { /* 物候取不到就留空 */ }
  const result: import('./types.js').AlmanacDay = {
    date: solar.toYmd(),
    weekday: `周${solar.getWeekInChinese()}`,
    lunarText: lunarTextOf(lunar),
    ganzhi: {
      year: lunar.getYearInGanZhi(),
      month: lunar.getMonthInGanZhi(),
      day: lunar.getDayInGanZhi(),
    },
    shengXiao: lunar.getYearShengXiao(),
    jieQi: lunar.getJieQi() ?? '',
    wuHou,
    nextJieQi: {
      name: nextJieQi.getName(),
      date: nextJieQi.getSolar().toYmd(),
    },
    yi: [...lunar.getDayYi()],
    ji: [...lunar.getDayJi()],
    // 吉神宜趋 / 凶神宜忌（0.17.0）：lunar-javascript 同源数据，直接透传。
    jiShen: [...lunar.getDayJiShen()],
    xiongSha: [...lunar.getDayXiongSha()],
    chongSha: {
      desc: lunar.getDayChongDesc(),
      zodiac: lunar.getDayChongShengXiao(),
      sha: lunar.getDaySha(),
    },
    zhiXing: lunar.getZhiXing(),
    tianShen: lunar.getDayTianShen(),
    tianShenType: lunar.getDayTianShenType(),
    tianShenLuck: lunar.getDayTianShenLuck(),
    positions: {
      xi: lunar.getDayPositionXiDesc(),
      cai: lunar.getDayPositionCaiDesc(),
      fu: lunar.getDayPositionFuDesc(),
    },
    naYin: {
      year: lunar.getYearNaYin(),
      month: lunar.getMonthNaYin(),
      day: lunar.getDayNaYin(),
    },
    pengZu: {
      gan: lunar.getPengZuGan(),
      zhi: lunar.getPengZuZhi(),
    },
    dayLu: lunar.getDayLu(),
    positionTai: lunar.getDayPositionTai(),
    xiu28: {
      xiu: lunar.getXiu(),
      zheng: lunar.getZheng(),
      animal: lunar.getAnimal(),
      gong: lunar.getGong(),
      shou: lunar.getShou(),
    },
    xunKong: lunar.getDayXunKong(),
    // 0.38.0 补全：历法库本来就算、此前没接出来的字段（三伏 / 数九在下方按需挂载）。
    liuYao: lunar.getLiuYao(),
    yueXiang: lunar.getYueXiang(),
    nineStar: {
      year: nineStarName(lunar.getYearNineStar()),
      month: nineStarName(lunar.getMonthNineStar()),
      day: nineStarName(lunar.getDayNineStar()),
    },
    taiSui: {
      year: lunar.getYearPositionTaiSuiDesc(),
      month: lunar.getMonthPositionTaiSuiDesc(),
      day: lunar.getDayPositionTaiSuiDesc(),
    },
    guiRen: {
      yang: lunar.getDayPositionYangGuiDesc(),
      yin: lunar.getDayPositionYinGuiDesc(),
    },
    festivals: [...lunar.getFestivals()],
    otherFestivals: [...lunar.getOtherFestivals()],
    times: timesGridOf(lunar),
    disclaimer: DISCLAIMER,
  }
  // 三伏 / 数九（0.38.0）：库在期外返回 null，此时不挂字段（同 holiday 的处理方式）。
  const fu = lunar.getFu()
  if (fu !== null && fu !== undefined) result.fu = String(fu.toFullString())
  const shuJiu = lunar.getShuJiu()
  if (shuJiu !== null && shuJiu !== undefined) result.shuJiu = String(shuJiu.toFullString())
  // 法定节假日（0.5.0）：纯查表，不是法定假日/调休上班日就不挂字段。
  const holiday = holidayOf(result.date)
  if (holiday !== undefined) result.holiday = holiday
  // 民俗节日（0.6.0；0.38.0 起主表节日也补习俗）：主表在前、次要节日在后，统一按名称查习俗表；
  // 一个都查不到就整体不挂字段。
  const folkFestivals = folkFestivalsOf([...result.festivals, ...result.otherFestivals])
  if (folkFestivals.length > 0) result.folkFestivals = folkFestivals
  if (hour !== undefined) {
    const times = lunar.getTimes() as any[]
    const selected = times[hourIndex(hour)]
    result.hourDetail = {
      start: selected.getMinHm(),
      name: (selected.getGanZhi() as string).slice(1),
      ganZhi: selected.getGanZhi(),
      tianShen: selected.getTianShen(),
      tianShenType: selected.getTianShenType(),
      tianShenLuck: selected.getTianShenLuck(),
      nineStar: nineStarName(selected.getNineStar()),
      yi: [...(selected.getYi() as string[])],
      ji: [...(selected.getJi() as string[])],
    }
  }
  if (event !== undefined && event.trim() !== '') {
    result.eventVerdict = judgeEvent(result, event, hour)
  }
  // 程序员视角（0.5.0）：纯查表翻译，不改变 yi/ji 本身。两侧都没命中时不挂空对象，
  // 避免模型/渲染层为"有字段但没内容"多写一段解释。
  if (options?.developerView === true) {
    const hints = devHintsFor(result.yi, result.ji)
    if (hints.yi.length > 0 || hints.ji.length > 0) result.devHints = hints
  }
  return result
}

/** 单日节令/节日速查（0.16.0 年度回顾用）：只取节气名与节日名，不算宜忌/时辰。 */
export interface DayOccasion {
  date: string
  jieQi: string
  /** 主表节日 + 其他节日（含民俗节日名），去重 */
  festivals: string[]
}

export function dayOccasionOf(date: string): DayOccasion {
  const solar = resolveSolar(date, 'date')
  const lunar = solar.getLunar()
  const jieQi = lunar.getJieQi() ?? ''
  const names: string[] = [...lunar.getFestivals(), ...lunar.getOtherFestivals()]
  const festivals = [...new Set(names.filter(name => typeof name === 'string' && name !== ''))]
  return { date: solar.toYmd(), jieQi, festivals }
}

/**
 * 区间内的节气列表（0.46.0「即将到来」与 .ics 导出用）。
 * 返回 from..to（含两端）内的节气日 `{ date, name }`，按日期升序；非法日期或 from > to 返回空数组。
 * 走 `getNextJieQi()` 跳跃式推进（约 24 次/年），不逐日扫描，所以长区间也很便宜。
 */
export function jieQiBetween(from: string, to: string): { date: string; name: string }[] {
  if (!isValidYmdText(from) || !isValidYmdText(to) || from > to) return []
  const out: { date: string; name: string }[] = []
  let cursor = from
  // guard 上限 800 ≈ 33 年，足够任何合法调用；同时兼作接口异常时的死循环保护
  for (let guard = 0; guard < 800 && cursor <= to; guard += 1) {
    const solar = resolveSolar(cursor, 'date')
    const lunar = solar.getLunar()
    const name = (lunar.getJieQi() ?? '') as string
    if (name !== '') out.push({ date: solar.toYmd(), name })
    const next = lunar.getNextJieQi()
    const nextYmd = next.getSolar().toYmd() as string
    // 下一个候选日：通常是下一个节气当天；若库仍返回当天，就前进一天，避免原地打转
    cursor = nextYmd > cursor ? nextYmd : addDaysYmd(cursor, 1)
  }
  return out
}

// —— 区间黄历（0.6.0） ——

/** 区间黄历的最大天数：再长就该用择吉日或按月看，一天天列出来模型也读不完。 */
export const RANGE_MAX_DAYS = 7
/** 单日宜/忌各保留的条数上限（横向比较一周时，长列表只会稀释信息）。 */
const RANGE_LIST_LIMIT = 6

/** 由年月日偏移 n 天得到 YYYY-MM-DD（UTC 计算，避开时区/夏令时）。 */
function ymdPlusDays(year: number, month: number, day: number, delta: number): string {
  const d = new Date(Date.UTC(year, month - 1, day + delta))
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** 单日完整黄历裁剪成区间条目。 */
function toRangeDay(day: import('./types.js').AlmanacDay): import('./types.js').RangeDay {
  const item: import('./types.js').RangeDay = {
    date: day.date,
    weekday: day.weekday,
    lunarText: day.lunarText,
    dayGanZhi: day.ganzhi.day,
    yi: day.yi.slice(0, RANGE_LIST_LIMIT),
    ji: day.ji.slice(0, RANGE_LIST_LIMIT),
    chongSha: day.chongSha,
    tianShenType: day.tianShenType,
    tianShenLuck: day.tianShenLuck,
  }
  if (day.holiday !== undefined) item.holiday = day.holiday
  return item
}

/**
 * 连续多日的精简黄历（0.6.0）。
 *
 * 复用 buildAlmanac 保证与单日工具口径一致（同一天在两边给出的宜忌必须相同），
 * 再逐日裁掉时辰格/纳音/星宿等只在"单日深看"时才需要的字段。
 * days 非法时抛错，由工具层转成友好提示。
 */
export function buildRange(
  startDate: string | undefined,
  days: number,
  options?: BuildAlmanacOptions,
): import('./types.js').RangeResult {
  if (!Number.isInteger(days) || days < 1 || days > RANGE_MAX_DAYS) {
    throw new Error(`days must be an integer between 1 and ${RANGE_MAX_DAYS}, got ${String(days)}`)
  }
  const solar = resolveSolar(startDate, 'startDate')
  const first = parseYmd(solar.toYmd(), 'startDate')
  const items: import('./types.js').RangeDay[] = []
  for (let i = 0; i < days; i += 1) {
    const date = ymdPlusDays(first.year, first.month, first.day, i)
    items.push(toRangeDay(buildAlmanac(date, undefined, undefined, options)))
  }
  return {
    startDate: items[0].date,
    endDate: items[items.length - 1].date,
    days,
    items,
    disclaimer: DISCLAIMER,
  }
}

// —— 单日单事项判定 ——

/** 从宜/忌列表里筛出命中的目标词条（跳过占位词，保持原顺序）。 */
function matchTermsIn(list: readonly string[], terms: readonly string[]): string[] {
  return list.filter(item => !PLACEHOLDER_TERMS.includes(item) && terms.includes(item))
}

/**
 * 五档判定（对照 zeri-mcp 的 checkDate 语义，馀事勿取日显式判"不宜"）：
 * - 忌/宜：当日忌/宜列表直接含目标词条（忌优先——两表同提时按更严格的一档）；
 * - 不宜：宜为"馀事勿取"或忌为"诸事不宜"——黄历未认可任何正经事项；
 * - 未明确：两表都没提到该事项（黄历无表态）；
 * - 未收录：事项不在词条表与别名映射里。
 * hour 同时给出时附该时辰宜忌的复核（hourCheck），当日判定与时辰判定分开呈现。
 */
export function judgeEvent(day: import('./types.js').AlmanacDay, event: string, hour?: number): import('./types.js').EventVerdict {
  const trimmed = event.trim()
  const { terms } = resolveEvent(trimmed)
  const verdict: import('./types.js').EventVerdict = {
    event: trimmed,
    resolvedTerms: terms,
    verdict: '未收录',
    reason: '',
  }
  if (terms.length === 0) {
    verdict.reason = `事项 "${trimmed}" 不在黄历词条表与别名映射中，黄历对它没有可查询的宜忌判定。`
    return verdict
  }
  const jiHit = matchTermsIn(day.ji, terms)
  const yiHit = matchTermsIn(day.yi, terms)
  if (jiHit.length > 0) {
    verdict.verdict = '忌'
    verdict.reason = `当日忌列表含 ${jiHit.join('/')}。`
  } else if (yiHit.length > 0) {
    verdict.verdict = '宜'
    verdict.reason = `当日宜列表含 ${yiHit.join('/')}。`
  } else if (day.yi.includes('馀事勿取') || day.yi.includes('诸事不宜') || day.ji.includes('诸事不宜')) {
    verdict.verdict = '不宜'
    verdict.reason = '当日宜为"馀事勿取"或忌为"诸事不宜"——黄历未认可任何正经事项，按传统不宜办理。'
  } else {
    verdict.verdict = '未明确'
    verdict.reason = '当日宜忌列表均未提到该事项（黄历对此无明确表态），可结合当日黄道/黑道与建除值神综合判断。'
  }
  if (hour !== undefined && day.hourDetail !== undefined) {
    const detail = day.hourDetail
    const hourYi = matchTermsIn(detail.yi, terms)
    const hourJi = matchTermsIn(detail.ji, terms)
    const level = hourJi.length > 0 ? '忌' : hourYi.length > 0 ? '宜' : '未明确'
    verdict.hourCheck = {
      start: detail.start,
      name: detail.name,
      verdict: level,
      reason: level === '宜'
        ? `${detail.start} ${detail.name}时宜列表含 ${hourYi.join('/')}`
        : level === '忌'
          ? `${detail.start} ${detail.name}时忌列表含 ${hourJi.join('/')}`
          : `${detail.start} ${detail.name}时宜忌列表未提到该事项`,
    }
  }
  return verdict
}

// —— 择吉日 ——

/**
 * 2020–2030 扫描得到的宜词条全集（构建期探测固化）。
 * 末尾的 "无" / "馀事勿取" / "诸事不宜" 是占位词，不参与事项匹配。
 */
export const ALMANAC_TERMS: readonly string[] = [
  '祭祀', '安葬', '嫁娶', '出行', '祈福', '动土', '开光', '安床', '入殓', '纳采',
  '破土', '移徙', '解除', '入宅', '修造', '拆卸', '立券', '移柩', '订盟', '交易',
  '求嗣', '启钻', '除服', '会亲友', '成服', '出火', '上梁', '纳畜', '栽种', '沐浴',
  '冠笄', '纳财', '进人口', '起基', '裁衣', '斋醮', '牧养', '安门', '竖柱', '扫舍',
  '结网', '理发', '挂匾', '塑绘', '治病', '坏垣', '作灶', '立碑', '伐木', '谢土',
  '安机械', '安香', '破屋', '捕捉', '塞穴', '造畜稠', '畋猎', '开池', '盖屋', '平治道涂',
  '求医', '修坟', '经络', '放水', '修饰垣墙', '合帐', '补垣', '定磉', '掘井', '入学',
  '教牛马', '作梁', '造仓', '造车器', '取渔', '整手足甲', '开厕', '赴任', '开生坟', '置产',
  '架马', '开仓', '开柱眼', '造庙', '安碓磑', '筑堤', '合寿木', '合脊', '出货财', '造船',
  '雕刻', '普渡', '针灸', '诸事不宜', '习艺', '纳婿', '断蚁', '造桥', '开渠', '酬神',
  '问名', '割蜜', '归岫', '分居', '雇佣', '归宁', '修门', '无', '馀事勿取',
  // 0.33.0 补齐：2026 年实际宜忌数据中出现但原扫描表遗漏的词条（开市 184 次、行丧、词讼、探病）
  '开市', '行丧', '词讼', '探病',
]

/**
 * 用户口语 → 黄历标准词条的别名表。
 * 请求 ≥4 字时"包含别名"也算命中（如 "下个月搬家" → 移徙/入宅/安床）。
 */
const EVENT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  嫁娶: ['结婚', '嫁娶', '婚礼', '办喜事', '办酒', '摆酒'],
  订盟: ['订婚', '订盟', '文定'],
  纳采: ['提亲', '纳采'],
  问名: ['问名', '合婚'],
  移徙: ['搬家', '移徙', '乔迁', '搬新家'],
  入宅: ['入宅', '进新居', '入住', '搬进去'],
  安床: ['安床', '装床', '放床'],
  开市: ['开业', '开张', '开市', '开店', '开公司'],
  交易: ['交易', '买卖', '成交'],
  立券: ['签约', '立券', '签合同', '订合同'],
  纳财: ['收款', '收账', '收钱', '纳财', '进账'],
  置产: ['买房', '购房', '置业', '买店铺', '置产'],
  修造: ['装修', '修造', '整修', '修缮', '翻新'],
  动土: ['动土', '开工', '破土动工'],
  上梁: ['上梁'],
  竖柱: ['竖柱'],
  起基: ['奠基', '起基'],
  盖屋: ['盖屋', '盖房', '建房'],
  作灶: ['作灶', '打灶', '修灶'],
  安门: ['安门', '装门'],
  挂匾: ['挂匾', '挂牌', '题匾'],
  拆卸: ['拆卸', '拆除'],
  出行: ['出行', '旅游', '出门', '远行', '出差', '旅行'],
  祭祀: ['祭祀', '祭祖', '上香', '祭拜'],
  祈福: ['祈福', '许愿', '还愿'],
  求嗣: ['求子', '求嗣'],
  酬神: ['酬神', '还神'],
  斋醮: ['斋醮', '做法事'],
  开光: ['开光'],
  求医: ['求医', '看病', '就医', '手术'],
  针灸: ['针灸'],
  入学: ['入学', '开学', '上学'],
  赴任: ['赴任', '上任', '就职'],
  雇佣: ['雇佣', '招聘', '请人'],
  会亲友: ['聚会', '宴请', '请客', '会亲友'],
  理发: ['理发', '剪发', '剪头发', '剃头'],
  沐浴: ['沐浴', '洗澡'],
  扫舍: ['扫舍', '大扫除', '打扫'],
  解除: ['除旧', '解除'],
  栽种: ['栽种', '种植', '种树', '种花'],
  纳畜: ['纳畜', '买宠物', '买牲畜'],
  伐木: ['伐木', '砍树'],
  掘井: ['掘井', '打井'],
  开池: ['开池', '挖池塘'],
  取渔: ['取渔', '捕鱼', '钓鱼'],
  立碑: ['立碑'],
  修坟: ['修坟'],
  安葬: ['安葬', '下葬'],
  破土: ['破土'],
  入殓: ['入殓'],
  移柩: ['移柩'],
  除服: ['除服', '脱孝'],
  裁衣: ['裁衣', '做衣服', '制衣'],
  冠笄: ['冠笄', '成人礼'],
  出货财: ['出货', '发货', '出货财'],
  开仓: ['开仓'],
  归宁: ['归宁', '回娘家'],
}

/** 事项匹配结果：命中的黄历词条集合（保持发现顺序）。 */
export interface ResolvedEvent {
  terms: string[]
}

/**
 * 把用户的事项描述解析成黄历词条集合。
 * 三级匹配：① 本身就是标准词条；② 别名表（请求包含别名也算命中）；
 * ③ 与标准词条互为子串。全失败返回空数组。
 */
export function resolveEvent(input: string): ResolvedEvent {
  const text = input.trim()
  if (text.length === 0) return { terms: [] }
  const terms = new Set<string>()

  // ① 精确词条
  if (ALMANAC_TERMS.includes(text)) {
    return { terms: [text] }
  }

  // ② 别名表：请求 ≥4 字时"包含别名"即命中（"我想下个月搬家" → 移徙/入宅/安床）；
  //    短请求要求全等，避免单字误伤。
  const loose = text.length >= 4
  for (const [term, aliases] of Object.entries(EVENT_ALIASES)) {
    const hit = loose
      ? aliases.some(alias => text.includes(alias))
      : aliases.some(alias => text === alias)
    if (hit) terms.add(term)
  }
  if (terms.size > 0) return { terms: [...terms] }

  // ③ 子串互含（用户词 ≥2 字才参与，避免单字误伤一片）
  if (text.length >= 2) {
    for (const term of ALMANAC_TERMS) {
      if (term.length >= 2 && (term.includes(text) || text.includes(term))) terms.add(term)
    }
  }
  return { terms: [...terms] }
}

/** pickDays 的选项（0.3.0 起选项式：日期可省 → forward 模式）。 */
export interface PickOptions {
  /** 事项（口语词或标准词条） */
  event: string
  /** 显式范围起点；不给 = forward 模式（两个必须同时给） */
  startDate?: string
  /** 显式范围终点（含）；不给 = forward 模式（两个必须同时给） */
  endDate?: string
  /** 择日对象生肖，剔除当日冲该生肖的日子 */
  zodiac?: string
  /** 只保留周六/日的命中（婚嫁等需要亲友到场的场景） */
  weekendOnly?: boolean
  /** forward 模式命中上限（1-10，默认 5）；range 模式忽略（按 40 上限截断） */
  limit?: number
}

/**
 * 择吉日扫描。两种模式：
 * - range：显式 [startDate, endDate] 闭区间（≤62 天），返回全部命中（明细上限 40 条）；
 * - forward（0.3.0）：日期省略时从今天向后扫最多 180 天，凑满 limit（默认 5）个命中即停，
 *   rangeStart/rangeEnd/totalDays 反映实际扫过的区间。
 * zodiac/weekendOnly 两种模式都生效；事项未收录时 matchedEvent=false 且不扫描。
 */
export function pickDays(options: PickOptions): import('./types.js').PickResult {
  const event = options.event
  const hasRange = options.startDate !== undefined || options.endDate !== undefined
  if (hasRange && (options.startDate === undefined || options.endDate === undefined)) {
    throw new Error('startDate and endDate must be given together (or omit both to scan forward from today)')
  }
  const zodiac = options.zodiac
  if (zodiac !== undefined && !ZODIAC_LIST.includes(zodiac)) {
    throw new Error(`zodiac must be one of ${ZODIAC_LIST.join('/')}, got "${zodiac}"`)
  }
  const weekendOnly = options.weekendOnly === true
  const isForward = !hasRange
  // forward 模式的命中上限（凑满即停，1-10）；range 模式按明细 40 条截断。
  const stopAt = isForward
    ? Math.min(Math.max(options.limit ?? PICK_FORWARD_DEFAULT_LIMIT, 1), 10)
    : PICK_MAX_LISTED

  // 扫描窗口：range 模式用显式区间；forward 模式从今天起 PICK_FORWARD_MAX_DAYS 天。
  let startSolar: any
  let endSolar: any
  if (hasRange) {
    const from = parseYmd(options.startDate!, 'startDate')
    const to = parseYmd(options.endDate!, 'endDate')
    startSolar = createSolar(from.year, from.month, from.day, 'startDate')
    endSolar = createSolar(to.year, to.month, to.day, 'endDate')
  } else {
    startSolar = todaySolar()
    endSolar = startSolar.next(PICK_FORWARD_MAX_DAYS - 1)
  }
  // Solar.subtract 返回相差天数（end > start 为正）。
  const windowDays = endSolar.subtract(startSolar) + 1
  if (windowDays < 1) {
    throw new Error(`endDate (${options.endDate}) must be on or after startDate (${options.startDate})`)
  }
  if (!isForward && windowDays > PICK_MAX_DAYS) {
    throw new Error(`date range too wide: ${windowDays} days; keep it within ${PICK_MAX_DAYS} days`)
  }

  const { terms } = resolveEvent(event)
  const days: import('./types.js').PickedDay[] = []
  let excludedByClash = 0
  let excludedByWeekend = 0
  let totalDays = 0
  let lastScanned = startSolar
  if (terms.length > 0) {
    for (let i = 0; i < windowDays; i++) {
      const daySolar = startSolar.next(i)
      lastScanned = daySolar
      totalDays = i + 1
      const lunar = daySolar.getLunar()
      const yi: string[] = [...lunar.getDayYi()]
      if (!yi.some(item => terms.includes(item))) continue
      const chongZodiac = lunar.getDayChongShengXiao() as string
      // 生肖过滤：当日冲该生肖 → 剔除并计数（冲煞日大事勿用）。
      if (zodiac !== undefined && chongZodiac === zodiac) {
        excludedByClash++
        continue
      }
      // 仅周末过滤：婚嫁等要亲友到场，只留周六/日。
      const weekday = `周${daySolar.getWeekInChinese() as string}`
      if (weekendOnly && weekday !== '周六' && weekday !== '周日') {
        excludedByWeekend++
        continue
      }
      days.push({
        date: daySolar.toYmd(),
        weekday,
        lunarText: lunarTextOf(lunar),
        dayGanZhi: lunar.getDayInGanZhi(),
        tianShen: lunar.getDayTianShen(),
        tianShenType: lunar.getDayTianShenType(),
        zhiXing: lunar.getZhiXing(),
        chongZodiac,
        yi,
      })
      // 明细/命中达到上限就停：matched 语义要如实（notes 里说明）。
      if (days.length >= stopAt) break
    }
  }

  // rangeEnd 语义：range 模式 = 显式终点；forward 模式 = 实际扫到的最后一天
  // （凑满 limit 时即最后一个命中日；窗口扫完没凑满时即窗口末日）。
  const result: import('./types.js').PickResult = {
    event,
    mode: isForward ? 'forward' : 'range',
    matchedEvent: terms.length > 0,
    resolvedTerms: terms,
    rangeStart: startSolar.toYmd(),
    rangeEnd: terms.length > 0
      ? (isForward ? lastScanned.toYmd() : endSolar.toYmd())
      : startSolar.toYmd(),
    totalDays: terms.length > 0 ? (isForward ? totalDays : windowDays) : 0,
    matched: days.length,
    days,
    disclaimer: DISCLAIMER,
  }
  if (isForward) result.limit = stopAt
  const notes: string[] = []
  if (terms.length === 0) {
    // 未识别事项：把词条表交给模型，让它引导用户改用可识别的说法。
    result.availableTerms = [...ALMANAC_TERMS.filter(
      term => term.length >= 2 && term !== '诸事不宜' && term !== '无' && term !== '馀事勿取',
    )]
    notes.push(`Event "${event}" did not match any almanac term. Ask the user to pick from availableTerms, then retry.`)
  } else {
    if (terms.length > 1) {
      notes.push(`Matched ${terms.length} almanac terms (${terms.join(' / ')}); a day counts if its 宜 list contains any of them.`)
    }
    if (isForward) {
      notes.push(`Forward mode: scanned ${result.rangeStart} ~ ${result.rangeEnd} (${result.totalDays} day(s)) from today, stopped at ${days.length} hit(s) (limit ${result.limit}). Pass startDate+endDate (≤62 days) for an exhaustive window.`)
    }
  }
  if (zodiac !== undefined) {
    result.zodiac = zodiac
    result.excludedByClash = excludedByClash
    notes.push(`Zodiac filter: days clashing ${zodiac} (当日冲${zodiac}) are excluded — ${excludedByClash} day(s) removed; each listed day shows its own 冲生肖 in chongZodiac.`)
  }
  if (weekendOnly) {
    result.weekendOnly = true
    result.excludedByWeekend = excludedByWeekend
    notes.push(`Weekend filter: only 周六/周日 kept — ${excludedByWeekend} non-weekend matching day(s) skipped.`)
  }
  if (!isForward && days.length >= PICK_MAX_LISTED) {
    notes.push(`Match list truncated at ${PICK_MAX_LISTED} days; matched count covers the listed portion only when truncation happened.`)
  }
  if (notes.length > 0) result.notes = notes
  return result
}

// —— 八字排盘 ——

export interface BaziInput {
  year: number
  month: number
  day: number
  hour?: number
  minute?: number
  /** 输入历法：solar（默认）| lunar。农历闰月用负数月份（如 2023 年闰二月 → -2）。 */
  calendar?: 'solar' | 'lunar'
  /** 提供性别才排大运（起运方向由性别 + 年干阴阳决定）。 */
  gender?: 'male' | 'female'
  /** 子时流派：1 = 23:00 起算次日日柱；2 = 晚子时日柱仍算当天（库默认）。 */
  sect?: 1 | 2
  /**
   * 当地经度（东经正、西经负），0.11.0 起支持真太阳时。
   * 给定时按「每偏离东经 120° 一度差 4 分钟」修正时辰；不给则按钟表时间。
   */
  longitude?: number
  /** 夏令时：默认 auto（1986–1991 年夏季自动回拨 60 分钟）；off 表示用户已自行换算过。 */
  dst?: 'auto' | 'off'
  /** 是否在经度校正之上再叠加均时差（默认 false，与主流排盘口径一致）。 */
  equationOfTime?: boolean
  /**
   * 附加流年（0.6.0）：需要 gender（流年挂在起运后的大运段上，没有大运就没有流年）。
   * 只输出客观干支/年龄/所属大运，不做吉凶判断。
   */
  liuNian?: boolean
  /** 流年起始年份（公历），默认今年。 */
  liuNianFrom?: number
  /** 流年条数 1-10，默认 10。 */
  liuNianCount?: number
  /**
   * 附加流月（0.42.0）：**不需要 gender**（流月由流年干支与十二「节」交节决定，不依赖大运）。
   * 返回 targetYear 年立春至次年立春前共 12 个流月的干支、十神与精确起止交节时刻，不含吉凶判断。
   */
  liuYue?: boolean
  /** 流月所属流年的公历年（立春为界），默认今年（当前公历年）。 */
  liuYueYear?: number
  /** 附称骨算命（0.6.0）：按年干支 + 农历月/日/时折钱相加，只给重量不算命。 */
  boneWeight?: boolean
  /** 附合婚比对（0.6.0）：对方生辰；只输出地支关系与五行分布，不打分。 */
  partner?: {
    year: number
    month: number
    day: number
    hour?: number
    minute?: number
    calendar?: 'solar' | 'lunar'
  }
  /** 附紫微斗数排盘（0.6.0）：命身宫/五行局/十二宫/主星四化；0.40.0 起含庙旺、四层十二神、大限流年小限、自化飞星。 */
  ziwei?: boolean
  /**
   * 紫微闰月口径（0.14.0）：split 折中法（默认）| current 全按本月 | next 全按下月。
   * 仅 ziwei: true 且生月为闰月时生效；不传与 0.13.0 行为一致。
   */
  ziweiLeapMonth?: ZiweiLeapMonthRule
  /** 紫微流年目标公历年（0.40.0，可选，默认当前年）：决定 liuNian / xiaoXian 输出。 */
  ziweiYear?: number
}

/** 地支生肖对照（schema enum 取后半部分）。 */
const ZODIAC_ORDER = ['子鼠', '丑牛', '寅虎', '卯兔', '辰龙', '巳蛇', '午马', '未羊', '申猴', '酉鸡', '戌狗', '亥猪'] as const

function validateHourMinute(hour: number | undefined, minute: number | undefined): void {
  if (hour !== undefined && (!Number.isInteger(hour) || hour < 0 || hour > 23)) {
    throw new Error('hour must be an integer 0-23 (24h clock)')
  }
  if (minute !== undefined && (!Number.isInteger(minute) || minute < 0 || minute > 59)) {
    throw new Error('minute must be an integer 0-59')
  }
}

/** 四柱五行（每柱"天干+地支"两字）统计成五元素计数。 */
function wuXingCountsOf(four: string[]): { 木: number; 火: number; 土: number; 金: number; 水: number } {
  const counts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  for (const pair of four) {
    for (const char of pair) {
      if (char in counts) counts[char as keyof typeof counts]++
    }
  }
  return counts
}

/**
 * 收集从 from 年起的流年（0.6.0）。
 *
 * 流年挂在每段大运下（DaYun.getLiuNian()），必须顺着大运遍历。起运前那段的干支是
 * 空串，这里照实保留，让调用方知道某年还没起运——不编造一个干支填进去。
 */
function collectLiuNian(
  yun: any,
  from: number,
  count: number,
): import('./types.js').LiuNianItem[] {
  const items: import('./types.js').LiuNianItem[] = []
  for (const daYun of yun.getDaYun() as any[]) {
    const daYunGanZhi = (daYun.getGanZhi() as string) ?? ''
    for (const liuNian of daYun.getLiuNian() as any[]) {
      const year = liuNian.getYear() as number
      if (year < from) continue
      items.push({
        year,
        age: liuNian.getAge() as number,
        ganZhi: liuNian.getGanZhi() as string,
        daYunGanZhi,
      })
      if (items.length >= count) return items
    }
  }
  return items
}

const LIU_YUE_GAN_WUXING: Readonly<Record<string, string>> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}
const LIU_YUE_ZHI_WUXING: Readonly<Record<string, string>> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}

/** 把 lunar-javascript 的 Solar 时刻加上若干分钟（用 UTC 毫秒运算避免本地时区/DST 干扰），再取 Lunar。 */
function lunarAfterMinutes(s: any, minutes: number): any {
  const ms = Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute()) + minutes * 60_000
  const d = new Date(ms)
  return Solar.fromYmdHms(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), 0).getLunar()
}

/** 把 Solar 格式化成 YYYY-MM-DD HH:mm。 */
function fmtSolarMinute(s: any): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())} ${pad(s.getHour())}:${pad(s.getMinute())}`
}

/**
 * 收集指定流年的 12 个流月（0.42.0）：从 targetYear 年「立春」交节时刻起到次年「立春」交节时刻前，
 * 依次按十二「节」（立春、惊蛰、清明、立夏、芒种、小暑、立秋、白露、寒露、立冬、大雪、小寒）换月。
 *
 * 口径要点：
 * - **按节换月，不按农历初一换月**（惊蛰换卯月，不是二月初一换卯月），与八字月柱同口径；
 * - 区间左闭右开：交节时刻起算入本流月，下一「节」交节时刻起算入下一流月；
 * - 月干支用交节后 2 分钟的 `getMonthInGanZhiExact()` 取（避免卡在交节整分边界），与五虎遁结果一致；
 * - 十神取流月天干对日主天干的 `LunarUtil.SHI_SHEN`（与 buildBazi 十神表同源）；
 * - 不需要 gender（不依赖大运），只给客观数据，不含吉凶判断。
 */
export function collectLiuYue(
  targetYear: number,
  dayGan: string,
  birthSolarYear: number,
): { year: number; ganZhi: string; items: import('./types.js').LiuYueItem[] } {
  if (!Number.isInteger(targetYear) || targetYear < 1 || targetYear > 9999) {
    throw new Error(`liuYueYear must be an integer year 1-9999, got ${String(targetYear)}`)
  }
  if (!(dayGan in LIU_YUE_GAN_WUXING)) {
    throw new Error(`dayGan must be a valid Heavenly Stem (甲乙丙丁戊己庚辛壬癸), got "${dayGan}"`)
  }
  // 1 月 1 日必在当年立春之前（立春恒在 2 月 3–5 日），由此向后找第一个「节」直到立春
  let cursorLunar = Solar.fromYmd(targetYear, 1, 1).getLunar()
  let jie = cursorLunar.getNextJie(false)
  let guard = 0
  while (jie.getName() !== '立春') {
    cursorLunar = lunarAfterMinutes(jie.getSolar(), 1)
    jie = cursorLunar.getNextJie(false)
    guard += 1
    if (guard > 4) throw new Error('failed to locate 立春 jie for liuYue')
  }
  // 流年干支取立春交节后 2 分钟的 getYearInGanZhiExact()（立春换年口径）
  const liuNianGanZhi = lunarAfterMinutes(jie.getSolar(), 2).getYearInGanZhiExact() as string
  const age = targetYear - birthSolarYear + 1
  const items: import('./types.js').LiuYueItem[] = []
  let curJie = jie
  for (let i = 0; i < 12; i += 1) {
    const nextLunar = lunarAfterMinutes(curJie.getSolar(), 1)
    const nextJie = nextLunar.getNextJie(false)
    const startSolar = curJie.getSolar()
    const sample = lunarAfterMinutes(startSolar, 2)
    const ganZhi = sample.getMonthInGanZhiExact() as string
    const monthGan = ganZhi.slice(0, 1)
    const branch = ganZhi.slice(1, 2)
    items.push({
      jie: curJie.getName() as string,
      branch,
      ganZhi,
      wuXing: `${LIU_YUE_GAN_WUXING[monthGan]}${LIU_YUE_ZHI_WUXING[branch]}`,
      shiShen: String(LunarUtil.SHI_SHEN[`${dayGan}${monthGan}`] ?? ''),
      startSolar: fmtSolarMinute(startSolar),
      endSolar: fmtSolarMinute(nextJie.getSolar()),
      age,
    })
    curJie = nextJie
  }
  return { year: targetYear, ganZhi: liuNianGanZhi, items }
}

/** 排八字。历法/日期/时辰校验失败抛友好错误；性别给定时附起运与大运。 */
export function buildBazi(input: BaziInput): import('./types.js').BaziChart {
  const calendar = input.calendar ?? 'solar'
  const hour = input.hour
  const minute = input.minute ?? 0
  validateHourMinute(hour, minute)
  const timeKnown = hour !== undefined
  // 未提供时辰按午时（12:00）占位：四柱里只有时柱不可信，notes 里说明。
  const h = hour ?? 12

  let lunar: any
  let solar: any
  // —— 真太阳时 / 夏令时校正（0.11.0） ——
  //
  // 顺序很关键：校正必须在构造 Solar **之前**完成，因为它会改时、分，甚至跨日；
  // 跨日会连带改变日柱与农历日期，所以不能等排完四柱再补。
  //
  // 农历输入先折算成公历，再与公历输入走同一条校正路径，避免两套分支各写一遍。
  let baseSolar: { year: number; month: number; day: number } | undefined
  let adjustment: import('./solar-time.js').SolarTimeResult | undefined
  try {
    let baseYear = input.year
    let baseMonth = input.month
    let baseDay = input.day
    if (calendar === 'lunar') {
      const solarProbe = Lunar.fromYmdHms(input.year, input.month, input.day, h, minute, 0).getSolar()
      baseYear = solarProbe.getYear() as number
      baseMonth = solarProbe.getMonth() as number
      baseDay = solarProbe.getDay() as number
    } else {
      // 公历输入先过真实存在性校验（2 月 30 日这类日期会被库静默接受）。
      createSolar(input.year, input.month, input.day, 'birth date')
    }
    baseSolar = { year: baseYear, month: baseMonth, day: baseDay }

    adjustment = adjustToStandardTime({
      year: baseYear,
      month: baseMonth,
      day: baseDay,
      hour: h,
      minute,
      ...(input.longitude === undefined ? {} : { longitude: input.longitude }),
      ...(input.dst === undefined ? {} : { dst: input.dst }),
      ...(input.equationOfTime === undefined ? {} : { equationOfTime: input.equationOfTime }),
    })

    solar = Solar.fromYmdHms(adjustment.year, adjustment.month, adjustment.day, adjustment.hour, adjustment.minute, 0)
    lunar = solar.getLunar()
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`invalid birth ${calendar === 'lunar' ? 'lunar' : 'gregorian'} date ${input.year}-${input.month}-${input.day}: ${detail}`)
  }

  const eightChar = lunar.getEightChar()
  // 默认流派 2（晚子时日柱按当天）；调用方显式选择时切换。
  const sect = input.sect ?? (eightChar.getSect() as number)
  eightChar.setSect(sect)

  const pillars = {
    year: eightChar.getYear() as string,
    month: eightChar.getMonth() as string,
    day: eightChar.getDay() as string,
    time: eightChar.getTime() as string,
  }
  const wuXing = {
    year: eightChar.getYearWuXing() as string,
    month: eightChar.getMonthWuXing() as string,
    day: eightChar.getDayWuXing() as string,
    time: eightChar.getTimeWuXing() as string,
  }
  const shiShenZhi = {
    year: [...(eightChar.getYearShiShenZhi() as string[])],
    month: [...(eightChar.getMonthShiShenZhi() as string[])],
    day: [...(eightChar.getDayShiShenZhi() as string[])],
    time: [...(eightChar.getTimeShiShenZhi() as string[])],
  }
  const hideGan = {
    year: [...(eightChar.getYearHideGan() as string[])],
    month: [...(eightChar.getMonthHideGan() as string[])],
    day: [...(eightChar.getDayHideGan() as string[])],
    time: [...(eightChar.getTimeHideGan() as string[])],
  }

  const notes: string[] = []
  // 真太阳时 / 夏令时校正的说明（0.11.0）：只在真的动了时刻时才写，避免默认路径也刷提示。
  if (adjustment !== undefined && adjustment.deltaMinutes !== 0) {
    notes.push(...adjustment.notes)
    if (
      baseSolar !== undefined
      && (adjustment.year !== baseSolar.year || adjustment.month !== baseSolar.month || adjustment.day !== baseSolar.day)
    ) {
      const pad = (value: number): string => String(value).padStart(2, '0')
      notes.push(
        `校正后日期变为 ${adjustment.year}-${pad(adjustment.month)}-${pad(adjustment.day)}，日柱与农历日期均以校正后为准`,
      )
    }
  }
  if (!timeKnown) {
    notes.push('Birth hour not provided: the hour pillar was computed with a 午时 (12:00) placeholder and is NOT reliable. Ask the user for the birth time and call again.')
  }
  if (hour === 23) {
    notes.push('Hour 23:00 is 晚子时 (spans midnight). sect=1 treats the day pillar as the NEXT day, sect=2 keeps the current day; confirm the convention with the user when in doubt.')
  }
  if (calendar === 'lunar' && input.month < 0) {
    notes.push(`Lunar leap month input: month ${input.month} was treated as 闰${-input.month}月.`)
  }

  const result: import('./types.js').BaziChart = {
    calendar,
    solarText: (solar.toYmdHms() as string).slice(0, 16),
    lunarText: lunarTextOf(lunar),
    pillars,
    wuXing,
    wuXingCounts: wuXingCountsOf([wuXing.year, wuXing.month, wuXing.day, wuXing.time]),
    naYin: {
      year: eightChar.getYearNaYin() as string,
      month: eightChar.getMonthNaYin() as string,
      day: eightChar.getDayNaYin() as string,
      time: eightChar.getTimeNaYin() as string,
    },
    xunKong: {
      year: eightChar.getYearXunKong() as string,
      month: eightChar.getMonthXunKong() as string,
      day: eightChar.getDayXunKong() as string,
      time: eightChar.getTimeXunKong() as string,
    },
    shiShenGan: {
      year: eightChar.getYearShiShenGan() as string,
      month: eightChar.getMonthShiShenGan() as string,
      time: eightChar.getTimeShiShenGan() as string,
    },
    shiShenZhi,
    hideGan,
    shengXiao: lunar.getYearShengXiao() as string,
    taiYuan: eightChar.getTaiYuan() as string,
    mingGong: eightChar.getMingGong() as string,
    shenGong: eightChar.getShenGong() as string,
    timeKnown,
    sect,
    disclaimer: DISCLAIMER,
  }

  if (input.gender !== undefined) {
    const genderIndex = input.gender === 'male' ? 1 : 0
    const yun = eightChar.getYun(genderIndex, sect)
    const dayun = (yun.getDaYun(9) as any[]).map(item => ({
      ganZhi: item.getGanZhi() as string,
      startAge: item.getStartAge() as number,
      endAge: item.getEndAge() as number,
      startYear: item.getStartYear() as number,
      endYear: item.getEndYear() as number,
    }))
    result.yun = {
      startSolar: String(yun.getStartSolar().toYmd()),
      startYearOffset: yun.getStartYear() as number,
      startMonthOffset: yun.getStartMonth() as number,
      startDayOffset: yun.getStartDay() as number,
      forward: yun.isForward() as boolean,
      dayun,
    }
    notes.push(input.gender === 'male'
      ? 'DaYun direction: 阳男顺排 / 阴男逆排; pass the other `gender` to compare.'
      : 'DaYun direction: 阴女顺排 / 阳女逆排; pass the other `gender` to compare.')

    // 流年（0.6.0）：挂在每一段大运下，遍历到大运覆盖范围为止。
    if (input.liuNian === true) {
      const count = input.liuNianCount ?? 10
      if (!Number.isInteger(count) || count < 1 || count > 10) {
        throw new Error(`liuNianCount must be an integer 1-10, got ${String(count)}`)
      }
      const from = input.liuNianFrom ?? new Date().getFullYear()
      if (!Number.isInteger(from)) throw new Error(`liuNianFrom must be a year number, got ${String(from)}`)
      const items = collectLiuNian(yun, from, count)
      if (items.length > 0) {
        result.liuNian = items
      } else {
        notes.push(`流年：${from} 年不在起运后的大运覆盖范围内，未返回流年数据（可换一个较近年份）。`)
      }
    }
  } else if (input.liuNian === true) {
    // 没有性别就没有大运，也就取不到流年——明确告知而不是静默返回空。
    notes.push('流年需要性别（gender）才能排大运；未提供 gender，本次不输出流年。')
  }

  // 流月（0.42.0）：只取决于流年干支与十二「节」交节，**不需要 gender**；与流年开关相互独立。
  if (input.liuYue === true) {
    const targetYear = input.liuYueYear ?? new Date().getFullYear()
    const dayGan = pillars.day.slice(0, 1)
    const birthSolarYear = solar.getYear() as number
    result.liuYue = collectLiuYue(targetYear, dayGan, birthSolarYear)
    notes.push(`流月（${targetYear} 流年 ${result.liuYue.ganZhi}）按十二「节」交节时刻换月（非农历初一），区间为立春起至次年立春前；月干十神相对日主 ${dayGan} 计算，只给客观干支序列，不含吉凶判断。`)
  }

  // 称骨（0.6.0）：只做"查表相加"，歌诀不内置（各抄本用字差异大，凭记忆录入等于伪造文本）。
  if (input.boneWeight === true) {
    result.boneWeight = buildBoneWeight(
      pillars.year,
      Math.abs(lunar.getMonth() as number),
      lunar.getDay() as number,
      input.hour,
    )
  }

  // 合婚（0.6.0）：对方按同一套历法独立排盘再比对；对方不需要性别，也不递归带 partner。
  if (input.partner !== undefined) {
    const partnerChart = buildBazi({
      year: input.partner.year,
      month: input.partner.month,
      day: input.partner.day,
      hour: input.partner.hour,
      minute: input.partner.minute,
      calendar: input.partner.calendar,
    })
    result.compatibility = compareCompatibility(
      { year: pillars.year, day: pillars.day, wuXingCounts: result.wuXingCounts },
      {
        year: partnerChart.pillars.year,
        day: partnerChart.pillars.day,
        wuXingCounts: partnerChart.wuXingCounts,
      },
    )
  }

  // 紫微（0.6.0）：只排命身宫、五行局、十二宫、主星与四化。
  if (input.ziwei === true) {
    const rawMonth = lunar.getMonth() as number
    // 流年（0.40.0）：目标公历年默认当前年；流年干支按该年农历年（年中取农历，确保已过春节）
    const ziweiTargetYear = input.ziweiYear ?? new Date().getFullYear()
    const ziweiBirthYear = lunar.getYear() as number
    const liuNianGanZhi = Solar.fromYmd(ziweiTargetYear, 7, 1).getLunar().getYearInGanZhi() as string
    result.ziwei = buildZiwei({
      // 紫微以正月初一换年，与八字的立春换年不同，不能复用 pillars.year
      yearGanZhi: lunar.getYearInGanZhi() as string,
      lunarMonth: Math.abs(rawMonth),
      lunarDay: lunar.getDay() as number,
      hourOrdinal: hourBranchOrdinal(h),
      isLeapMonth: rawMonth < 0,
      ...(input.ziweiLeapMonth === undefined ? {} : { leapMonthRule: input.ziweiLeapMonth }),
      // 0.40.0：性别用于十二神顺逆、大限顺逆与小限方向；未提供时这些层不输出
      ...(input.gender === undefined ? {} : { gender: input.gender }),
      liuNian: { year: ziweiTargetYear, ganZhi: liuNianGanZhi, age: ziweiTargetYear - ziweiBirthYear + 1 },
    })
  }

  if (notes.length > 0) result.notes = notes
  return result
}

/**
 * 紫微排盘（0.11.0）：按「公历日期 + 钟表时刻」起盘，内部先做真太阳时/夏令时校正。
 *
 * 为什么不复用 buildBazi 的 ziwei 分支：面板只要紫微盘，走八字整条链路要顺带算大运、
 * 五行统计、藏干等一堆用不上的东西。这里直接取校正后的农历年月日调 buildZiwei。
 *
 * 关键：`hourOrdinal` 必须用**校正后**的小时——真太阳时把 13:05 拉到 12:55 时，
 * 命宫会跟着变，这正是校正的意义所在。
 */
export function buildZiweiAtClock(input: {
  year: number
  month: number
  day: number
  hour: number
  minute?: number
  longitude?: number
  dst?: 'auto' | 'off'
  /** 闰月口径（0.14.0）：split 折中法（默认）| current 全按本月 | next 全按下月 */
  leapMonthRule?: ZiweiLeapMonthRule
  /** 性别（0.40.0）：长生、博士十二神顺逆用 */
  gender?: 'male' | 'female'
  /** 流年目标公历年（0.40.0，可选，默认当前年）：决定 liuNian / xiaoXian 输出 */
  ziweiYear?: number
}): import('./types.js').ZiweiChart {
  const adjusted = adjustToStandardTime({
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute ?? 0,
    ...(input.longitude === undefined ? {} : { longitude: input.longitude }),
    ...(input.dst === undefined ? {} : { dst: input.dst }),
  })
  const solar = Solar.fromYmdHms(adjusted.year, adjusted.month, adjusted.day, adjusted.hour, adjusted.minute, 0)
  const lunar = solar.getLunar()
  const rawMonth = lunar.getMonth() as number
  // 流年（0.40.0）：目标公历年默认当前年；流年干支按该年农历年（年中取农历，确保已过春节）
  const targetYear = input.ziweiYear ?? new Date().getFullYear()
  const birthYear = lunar.getYear() as number
  const liuNianGanZhi = Solar.fromYmd(targetYear, 7, 1).getLunar().getYearInGanZhi() as string
  return buildZiwei({
    // 紫微以正月初一换年，不能复用八字的立春口径
    yearGanZhi: lunar.getYearInGanZhi() as string,
    lunarMonth: Math.abs(rawMonth),
    lunarDay: lunar.getDay() as number,
    hourOrdinal: hourBranchOrdinal(adjusted.hour),
    isLeapMonth: rawMonth < 0,
    ...(input.leapMonthRule === undefined ? {} : { leapMonthRule: input.leapMonthRule }),
    // 0.40.0：性别用于十二神顺逆、大限顺逆与小限方向；未提供时这些层不输出
    ...(input.gender === undefined ? {} : { gender: input.gender }),
    liuNian: { year: targetYear, ganZhi: liuNianGanZhi, age: targetYear - birthYear + 1 },
  })
}

/** 生肖的合法取值（fortune_draw 的 zodiac 参数用）。 */
export const ZODIAC_LIST: readonly string[] = ZODIAC_ORDER.map(entry => entry.slice(1))

/** 从 "子鼠" 式对照取生肖名。 */
export function zodiacLabel(zodiac: string): string {
  const found = ZODIAC_ORDER.find(entry => entry.slice(1) === zodiac)
  return found ?? zodiac
}
