/**
 * dsh-almanac：DeepSeek Harness 的黄历工具箱。
 *
 * 十一个模型工具，全部纯本地计算（lunar-javascript + 离线签文 JSON + 本机存储文件），无网络请求：
 * - almanac_today   单日黄历（宜忌/干支/冲煞/黄黑道/吉神方位/纳音/彭祖/星宿/节日）
 * - almanac_pick_day 择吉日：扫描日期范围内"宜"含目标事项的日子
 * - almanac_range   区间黄历：连续 1-7 天的精简黄历（横向比较一周用）
 * - bazi_chart      八字排盘（四柱/五行/十神/纳音/胎元命宫/大运/流年/紫微）
 * - fortune_draw    观音灵签（100 签离线）+ 每日运势（黄历因子 + 确定性种子）
 * - xiaoliuren      小六壬：按月/日/时三步顺数六神，附可手算复核的推演轨迹
 * - gua_divine      起卦：梅花易数时间/报数起卦 / 六爻完整装卦（八宫纳甲六亲世应六神与月建日辰客观层），不做吉凶论断
 * - calendar_event  本地日程增删改查（农历周年与提醒）
 * - my_almanac      我的黄历（个人/亲友档案与干支十神/犯太岁关系）
 * - almanac_pick_plan 大事择日工作台
 * - divination_cases 卦例库只读查询与统计（读取服务端卦例文件，0.42.0）
 *
 * 纪律（沿用 dsh-tool-todo-plus 的教训）：
 * - 绝不 export default（Loader 的 unwrapExports 会折叠模块并丢弃 inject）；
 * - 每个工具注册各自 try/catch，注册失败记日志后继续（entry 激活失败会让
 *   会话创建失败，输家必须优雅退出）；
 * - 注册前用 ctx.tools.get 冲突守卫，同名工具让位不硬抢；
 * - output.schema 与 types.ts 一一对应，宿主对返回值强制校验。
 */
import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { buildAlmanac, buildBazi, buildRange, daysBetween, pickDays, resolveSolar, ZODIAC_LIST, DISCLAIMER } from './lunar-core.js'
import { buildXiaoLiuRen, hourBranchName } from './xiao-liu-ren.js'
import { buildMeihua, type MeihuaNumberInput } from './meihua.js'
import { buildLiuyao } from './liuyao.js'
import { liuyaoSchoolReading } from './liuyao-reading.js'
import { meihuaSchoolReading } from './meihua-reading.js'
import { castClockOf, guaPillarsOf } from './lunar-core.js'
import type { SolarCorrectionOptions } from './solar-time.js'
import type { GuaSchoolReading } from './types.js'
import { fortuneDraw } from './fortune.js'
import { dailyQuote } from './quotes.js'
import { renderAlmanac, renderBazi, renderCalendarEvent, renderDivinationCases, renderFortune, renderMyAlmanac, renderPick, renderPickPlan, renderRange, renderXiaoLiuRen, renderGua } from './render.js'
import { registerCommands } from './commands.js'
import {
  addCalendarEvent, createCalendarRpcHandler, listCalendarEvents,
  removeCalendarEvent, updateCalendarEvent,
} from './calendar-store.js'
import { createCaseRpcHandler, listStoredCases } from './case-store.js'
import { createJournalRpcHandler } from './journal-store.js'
import { CASE_KIND_LABELS, CASE_STATUSES, caseStatsOf, filterCasesDetailed } from './case-core.js'
import type { CaseKind, CaseStatus } from './case-types.js'
import type { DivinationCasesToolResult } from './types.js'
import { describeCalendarEvent } from './calendar-core.js'
import { startReminderScheduler } from './reminders-server.js'
import { createProfileRpcHandler, loadProfile, updateProfile } from './my-almanac-store.js'
import { branchOfZodiac, computePersonChart, normalizeProfile, personalDayInsight, WU_XING_LIST, MAX_RELATIVES } from './my-almanac-core.js'
import { TAI_SUI_RELATIONS } from './ganzhi-utils.js'
import { participantsFromProfile, planPickDays } from './pick-workbench-core.js'
import type { AlmanacConfig } from './types.js'
import type { BaziInput } from './lunar-core.js'

export const name = 'almanac'

/** 宿主服务依赖：tools（注册模型工具）。 */
export const inject = ['tools'] as const

// —— 配置 ——

/** 默认工具名（patch config 的 toolNames 可覆盖，用于与其他插件并存）。 */
const DEFAULT_NAMES = {
  today: 'almanac_today',
  pickDay: 'almanac_pick_day',
  bazi: 'bazi_chart',
  fortune: 'fortune_draw',
  range: 'almanac_range',
  liuRen: 'xiaoliuren',
  gua: 'gua_divine',
  calendarEvent: 'calendar_event',
  myAlmanac: 'my_almanac',
  pickPlan: 'almanac_pick_plan',
  cases: 'divination_cases',
} as const

/** 手写配置校验：未知键直接抛错，让部署笔误启动时就炸出来。 */
function resolveConfig(
  config: AlmanacConfig | undefined,
): {
  today: string; pickDay: string; bazi: string; fortune: string
  range: string; liuRen: string; gua: string; calendarEvent: string; myAlmanac: string; pickPlan: string
  cases: string
  developerView: boolean
  backgroundReminders: boolean
} {
  if (config === undefined) return { ...DEFAULT_NAMES, developerView: false, backgroundReminders: true }
  const unknown = Object.keys(config).filter(
    key => key !== 'toolNames' && key !== 'developerView' && key !== 'backgroundReminders',
  )
  if (unknown.length > 0) {
    throw new Error(
      `dsh-almanac config has unknown key(s) ${unknown.join(', ')}`
      + ' — config is { toolNames?: { today?, pickDay?, bazi?, fortune? }, developerView?: boolean, backgroundReminders?: boolean }',
    )
  }
  if (config.developerView !== undefined && typeof config.developerView !== 'boolean') {
    throw new Error('dsh-almanac config.developerView must be a boolean')
  }
  if (config.backgroundReminders !== undefined && typeof config.backgroundReminders !== 'boolean') {
    throw new Error('dsh-almanac config.backgroundReminders must be a boolean')
  }
  const names = config.toolNames ?? {}
  const unknownNames = Object.keys(names).filter(
    key => key !== 'today' && key !== 'pickDay' && key !== 'bazi' && key !== 'fortune'
      && key !== 'range' && key !== 'liuRen' && key !== 'gua' && key !== 'calendarEvent' && key !== 'myAlmanac' && key !== 'pickPlan'
      && key !== 'cases',
  )
  if (unknownNames.length > 0) {
    throw new Error(
      `dsh-almanac config.toolNames has unknown key(s) ${unknownNames.join(', ')}`,
    )
  }
  for (const [key, value] of Object.entries(names)) {
    if (value !== undefined && (typeof value !== 'string' || value.trim() === '')) {
      throw new Error(`dsh-almanac config.toolNames.${key} must be a non-empty string`)
    }
  }
  return {
    today: names.today?.trim() ?? DEFAULT_NAMES.today,
    pickDay: names.pickDay?.trim() ?? DEFAULT_NAMES.pickDay,
    bazi: names.bazi?.trim() ?? DEFAULT_NAMES.bazi,
    fortune: names.fortune?.trim() ?? DEFAULT_NAMES.fortune,
    range: names.range?.trim() ?? DEFAULT_NAMES.range,
    liuRen: names.liuRen?.trim() ?? DEFAULT_NAMES.liuRen,
    gua: names.gua?.trim() ?? DEFAULT_NAMES.gua,
    calendarEvent: names.calendarEvent?.trim() ?? DEFAULT_NAMES.calendarEvent,
    myAlmanac: names.myAlmanac?.trim() ?? DEFAULT_NAMES.myAlmanac,
    pickPlan: names.pickPlan?.trim() ?? DEFAULT_NAMES.pickPlan,
    cases: names.cases?.trim() ?? DEFAULT_NAMES.cases,
    developerView: config.developerView === true,
    backgroundReminders: config.backgroundReminders !== false,
  }
}

// —— 工具 description（模型每次调用都可见，是行为纪律的主要载体）——

const DESCRIBE_TODAY =
  "Query the Chinese almanac (黄历) for one Gregorian date (defaults to today): lunar date, GanZhi, "
  + '宜/忌 lists, 冲煞, 黄道/黑道 deity, 12-day officer (建除), lucky-god directions, NaYin, PengZu taboos, '
  + '28 lunar mansions, festivals, plus a 13-slot 时辰 grid (吉时/凶时 per hour). '
  + 'Also carries calendar-library pass-throughs: 三伏/数九 status (`fu`/`shuJiu`, present only inside those periods, '
  + 'e.g. "初伏第1天"), 六曜 (`liuYao`), 月相 (`yueXiang`), 紫白九星 (`nineStar` year/month/day + per-slot '
  + '`times[].nineStar`), 太岁方位 (`taiSui`) and 贵人方位 (`guiRen`) — report them verbatim, never turn them into predictions. '
  + 'Pass `hour` (0-23) to also get '
  + 'that 时辰\'s full 宜/忌 lists in hourDetail. Pass `event` (e.g. 签约/搬家/结婚) to also get a verdict for '
  + 'that one activity: 宜 / 忌 / 不宜 (馀事勿取 day) / 未明确 (not on that day\'s lists) / 未收录 (unknown term), '
  + 'with an hour-level recheck in eventVerdict.hourCheck when `hour` is also given. '
  + 'Use for questions like "今天宜什么 / 明天适合签约吗 / 黄历 / 宜忌 / 吉时 / 农历 / 黄道吉日当天怎么样" '
  + 'Chinese public-holiday status (法定节假日/调休，放假 or 补班) is included as `holiday` when the date hits one, '
  + 'sourced from an embedded State Council schedule; years not yet announced are marked source="estimated". '
  + 'When the developerView option is enabled the response also carries devHints: 宜/忌 terms translated into '
  + 'developer actions (entertainment mapping, not engineering advice). '
  + 'To find good days for a future event use almanac_pick_day instead. Offline computation, entertainment/reference only.'

const DESCRIBE_PICK =
  'Pick auspicious days (择吉日 / 黄道吉日) for an event by scanning each day\'s 宜 list. '
  + '`event` accepts colloquial Chinese (搬家/结婚/开业/签约...) or a standard almanac term (移徙/嫁娶/开市...). '
  + 'Two scan modes: give BOTH `startDate`+`endDate` (inclusive, max 62 days) for an explicit window, '
  + 'or give NEITHER to scan forward from today and return the first `limit` (default 5, max 10) hits within 180 days. '
  + '`weekendOnly` keeps 周六/周日 matches only — use it when guests are involved (weddings, openings). '
  + 'Pass `zodiac` (the asker\'s zodiac) to exclude days clashing them — ask for the zodiac when picking for a person. '
  + 'When `matchedEvent` is false the event matched no almanac term and the response carries the full vocabulary '
  + 'list — ask the user to rephrase, never guess a date. For a single day\'s details or verdict use almanac_today.'

const DESCRIBE_RANGE =
  'Show 1-7 consecutive days of almanac at once (区间黄历 / 连续几天), for comparing a week or a short trip: '
  + 'each day gets date, weekday, lunar date, day GanZhi, 宜/忌 (up to 6 each), 冲煞, 黄道/黑道 and '
  + 'public-holiday status. Use when the user asks "这周哪几天适合…" across several days. '
  + 'For one single day use almanac_today; for scanning a longer window for one activity use almanac_pick_day. '
  + 'Offline computation, entertainment/reference only.'

const DESCRIBE_BAZI = 'BaZi (八字/四柱) chart from a birth date (+ optional time): four GanZhi pillars, WuXing counts, NaYin, '
  + 'Ten Gods (十神), hidden stems, per-pillar 旬空 (`xunKong`, the two void branches of each pillar\'s decade), 胎元/命宫/身宫, and 大运 (DaYun) when `gender` is provided. '
  + 'Accepts solar or lunar birth dates (lunar leap months use negative month, e.g. 2023 leap 2nd month -> month -2). '
  + 'Without `hour` the hour pillar is a 12:00 placeholder flagged unreliable — ask the user for birth time first, then call. '
  + 'Pass `liuNian: true` (requires `gender`) to also get future yearly pillars (流年: year/age/ganZhi/the DaYun segment). '
  + '`liuNian` returns objective data only — never invent a fortune rating from it. '
  + 'Pass `liuYue: true` (NO gender required; target year via `liuYueYear`) to get 12 流月 for that 流年 (立春 to next 立春, switching at exact 节 solar-term moments, not lunar month 1) with ganZhi/wuXing/shiShen and start/end times. '
  + '`boneWeight: true` adds 称骨算命, which only sums the traditional weight table (no verse: copies differ). '
  + '`partner: {...}` adds 合婚, reporting only branch relations and WuXing distribution — '
  + 'never turn that into "you two are compatible/incompatible". '
  + 'True solar time: pass `longitude` (east positive) to correct the hour by 4 min per degree from 120°E; '
  + 'China 1986–1991 summer DST is rewound 60 min automatically unless `dst: off`. '
  + 'Correction can move the date, and the day pillar follows the corrected date. '
  + 'Every response carries a short `handle` (bz-…): pass it in follow-up calls INSTEAD of year/month/day '
  + 'to reuse the same birth data (add liuNian/ziwei/boneWeight or supply gender/longitude without re-asking); '
  + 'explicit fields override the stored ones. Handles live in the current plugin process only and expire on restart. '
  + 'Entertainment/reference only.'

const DESCRIBE_XIAOLIUREN =
  '小六壬 (马前课, "counting the six palaces"): a traditional time-based divination using lunar month, '
  + 'day and hour. Returns the full three-step derivation (起月 / 起日 / 起时, each with the palace it '
  + 'lands on) plus the final palace — 大安 / 留连 / 速喜 / 赤口 / 小吉 / 空亡 — with its traditional verse, '
  + 'element, direction and colour. The rules are fully deterministic, so the user can hand-check every step. '
  + 'Use it when the user asks 小六壬 / 马前课 / 掐指一算 / 按时辰起一卦; '
  + 'for drawing a Guanyin lot use fortune_draw instead. '
  + 'True solar time: pass `longitude` (east positive) to correct the casting moment by 4 min per degree from 120°E '
  + '(China 1986–1991 summer DST rewinds 60 min unless `dst: off`); omitted = clock time. '
  + 'Folk custom, entertainment only — never turn the verse into a factual prediction.'

const DESCRIBE_GUA =
  'Cast a hexagram (起卦), two methods. '
  + 'meihua = 梅花易数. Default is time-based casting: from lunar year-branch number, lunar month, lunar day and 时辰 number '
  + 'it derives 上卦/下卦/动爻. Alternatively number-based (报数起卦): pass `numbers: [a, b]`, the two integers the user reports — '
  + 'a ÷ 8 remainder = 上卦, b ÷ 8 remainder = 下卦 (remainder 0 → 8), (a + b) ÷ 6 remainder = 动爻 (remainder 0 → 6); '
  + '`addHour: true` adds the 时辰 number of the casting moment to the moving-line sum (a school variant, default off). '
  + 'When the user wants 报数, ask them for two numbers — never invent the numbers yourself. '
  + 'Both return 本卦/互卦/变卦 with 体/用 and their WuXing relation. '
  + 'liuyao = 六爻 coin tossing: pass 6 line values (6=老阴, 7=少阳, 8=少阴, 9=老阳, bottom-up) '
  + 'or omit them to let the program toss; returns full 装卦 — 八宫归属, 纳甲, 六亲, 世应, 六神, '
  + 'plus 变卦 装好（六亲按变卦自身宫）, and a `trace` chain (八宫→世应→纳甲→六亲→六神→变卦) '
  + 'explaining how each piece is derived so the user can hand-check it. '
  + 'By default only the chart is computed (no 用神/旺衰/应期, no verdict). '
  + 'Pass `schoolReading: true` (optional `direction` 综合/财运/事业/感情/健康/学业/出行) to append a SEPARATE traditional-school reading layer (`schoolReading`): for liuyao, 《增删卜易》 用神/元神/忌神/仇神, 暗动/日破, 应期候选 with chapter citations; for meihua, 《梅花易数·体用总诀》 卦气盛衰/他卦生克/体党用党 (0.43.0). It is folk interpretation with sources — never present it as a prediction or as objective fact. '
  + 'For liuyao, `sect: 2` keeps the current day pillar in 晚子时 (23:00–24:00); default 1 = day changes at 23:00. '
  + 'Explain the structure and let the user read it; never claim the hexagram predicts an outcome. '
  + 'True solar time: pass `longitude` (east positive) to correct the casting moment by 4 min per degree from 120°E '
  + '(China 1986–1991 summer DST rewinds 60 min unless `dst: off`); omitted = clock time. '
  + 'For liuyao the corrected moment decides the day stem that starts 六神. '
  + 'Folk custom, entertainment only.'

const DESCRIBE_FORTUNE =
  'Guanyin oracle lots (观音灵签, 100 lots, offline) and per-zodiac daily fortune. '
  + 'mode=draw: draw one lot (optionally with the user\'s question); '
  + 'mode=daily: day-level fortune for a zodiac, derived from that day\'s 黄道/黑道, 12-day officer and 冲煞 '
  + '(deterministic for the same day+zodiac, not pure random). Entertainment only.'

/** 统一的 presentCall 卡片标题。 */
const CARD_TITLES = {
  today: 'Query almanac (黄历)',
  pickDay: 'Pick auspicious days (择吉日)',
  bazi: 'BaZi chart (八字排盘)',
  fortune: 'Fortune (运势/抽签)',
  range: 'Range almanac (区间黄历)',
  liuRen: 'Xiao Liu Ren (小六壬)',
  gua: 'Gua divination (梅花/六爻)',
  calendar: 'Calendar events (日程)',
  myAlmanac: 'My almanac (我的黄历)',
  pickPlan: 'Pick-day workbench (大事择日工作台)',
} as const

/** 真太阳时/夏令时校正摘要的 output schema（0.14.0，梅花/六爻/小六壬共用）。 */
const SOLAR_TIME_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    notes: { type: 'array', required: true, items: { type: 'string' } },
    deltaMinutes: { type: 'number', required: true },
    dstApplied: { type: 'boolean', required: true },
  },
} as const

/** 经度/夏令时/均时差入参 → 校正选项（都没传时返回 undefined，保持旧行为）。 */
function solarCorrectionOf(args: {
  longitude?: number
  dst?: 'auto' | 'off'
  equationOfTime?: boolean
}): SolarCorrectionOptions | undefined {
  if (args.longitude === undefined && args.dst === undefined && args.equationOfTime === undefined) return undefined
  return {
    ...(args.longitude === undefined ? {} : { longitude: args.longitude }),
    ...(args.dst === undefined ? {} : { dst: args.dst }),
    ...(args.equationOfTime === undefined ? {} : { equationOfTime: args.equationOfTime }),
  }
}

// —— 工具定义 ——

/** almanac_today：单日黄历。 */
function buildTodayTool(toolName: string, developerView: boolean) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_TODAY,
    parameters: {
      date: {
        type: 'string',
        description: 'Gregorian date "YYYY-MM-DD" (e.g. 2026-01-15). Omit for today.',
      },
      hour: {
        type: 'integer',
        description: 'Optional hour 0-23 (24h clock): when given, the response adds hourDetail with that 时辰\'s full 宜/忌 lists. The 13-slot 吉时 grid is always included.',
      },
      event: {
        type: 'string',
        description: 'Optional activity to judge for that day (口语词或词条, e.g. 签约/搬家/结婚). The response adds eventVerdict: 宜 | 忌 | 不宜 (馀事勿取 day) | 未明确 (not on that day\'s lists) | 未收录 (unknown term); with `hour` also given, eventVerdict.hourCheck rechecks that 时辰\'s 宜/忌.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          date: { type: 'string', required: true },
          weekday: { type: 'string', required: true },
          lunarText: { type: 'string', required: true },
          ganzhi: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              day: { type: 'string', required: true },
            },
          },
          shengXiao: { type: 'string', required: true },
          jieQi: { type: 'string', required: true },
          // 0.16.0：今日物候（如 "大雪 三候 · 荔挺出"），取不到时为空串
          wuHou: { type: 'string', required: true },
          nextJieQi: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              name: { type: 'string', required: true },
              date: { type: 'string', required: true },
            },
          },
          yi: { type: 'array', required: true, items: { type: 'string' } },
          ji: { type: 'array', required: true, items: { type: 'string' } },
          // 0.17.0：吉神宜趋 / 凶神宜忌（lunar-javascript 同源）
          jiShen: { type: 'array', required: true, items: { type: 'string' } },
          xiongSha: { type: 'array', required: true, items: { type: 'string' } },
          chongSha: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              desc: { type: 'string', required: true },
              zodiac: { type: 'string', required: true },
              sha: { type: 'string', required: true },
            },
          },
          zhiXing: { type: 'string', required: true },
          tianShen: { type: 'string', required: true },
          tianShenType: { type: 'string', required: true },
          tianShenLuck: { type: 'string', required: true },
          positions: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              xi: { type: 'string', required: true },
              cai: { type: 'string', required: true },
              fu: { type: 'string', required: true },
            },
          },
          naYin: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              day: { type: 'string', required: true },
            },
          },
          pengZu: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              gan: { type: 'string', required: true },
              zhi: { type: 'string', required: true },
            },
          },
          dayLu: { type: 'string', required: true },
          positionTai: { type: 'string', required: true },
          xiu28: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              xiu: { type: 'string', required: true },
              zheng: { type: 'string', required: true },
              animal: { type: 'string', required: true },
              gong: { type: 'string', required: true },
              shou: { type: 'string', required: true },
            },
          },
          xunKong: { type: 'string', required: true },
          // 0.38.0 补全：历法库本来就算、此前没接出。fu / shuJiu 只在三伏 / 数九期内出现（可选，同 holiday）。
          liuYao: { type: 'string', required: true },
          yueXiang: { type: 'string', required: true },
          fu: { type: 'string' },
          shuJiu: { type: 'string' },
          nineStar: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              day: { type: 'string', required: true },
            },
          },
          taiSui: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              day: { type: 'string', required: true },
            },
          },
          guiRen: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              yang: { type: 'string', required: true },
              yin: { type: 'string', required: true },
            },
          },
          festivals: { type: 'array', required: true, items: { type: 'string' } },
          otherFestivals: { type: 'array', required: true, items: { type: 'string' } },
          // 0.6.0 可选字段：节日 + 一句习俗（0.38.0 起主表节日也出现）
          folkFestivals: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                name: { type: 'string', required: true },
                custom: { type: 'string', required: true },
              },
            },
          },
          // 0.5.0 可选字段：仅在 config.developerView=true 且词条命中映射表时出现。
          // 不加 required —— 关闭开关时该字段整体缺失，宿主校验按可选处理。
          devHints: {
            type: 'object',
            additionalProperties: false,
            properties: {
              yi: {
                type: 'array',
                required: true,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    term: { type: 'string', required: true },
                    hint: { type: 'string', required: true },
                  },
                },
              },
              ji: {
                type: 'array',
                required: true,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    term: { type: 'string', required: true },
                    hint: { type: 'string', required: true },
                  },
                },
              },
            },
          },
          // 0.5.0 可选字段：法定节假日/调休，仅命中时出现。
          holiday: {
            type: 'object',
            additionalProperties: false,
            properties: {
              status: { type: 'string', required: true, enum: ['休', '班'] },
              label: { type: 'string', required: true },
              dayIndex: { type: 'integer' },
              totalDays: { type: 'integer' },
              source: { type: 'string', required: true, enum: ['announced', 'estimated'] },
            },
          },
          times: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                start: { type: 'string', required: true },
                name: { type: 'string', required: true },
                ganZhi: { type: 'string', required: true },
                tianShenType: { type: 'string', required: true },
                tianShenLuck: { type: 'string', required: true },
                // 0.38.0：该时辰的紫白九星（时九星按格放，日级不放——不带时刻的日级"时九星"只是早子时的值）
                nineStar: { type: 'string', required: true },
              },
            },
          },
          hourDetail: {
            type: 'object',
            additionalProperties: false,
            properties: {
              start: { type: 'string', required: true },
              name: { type: 'string', required: true },
              ganZhi: { type: 'string', required: true },
              tianShen: { type: 'string', required: true },
              tianShenType: { type: 'string', required: true },
              tianShenLuck: { type: 'string', required: true },
              nineStar: { type: 'string', required: true },
              yi: { type: 'array', required: true, items: { type: 'string' } },
              ji: { type: 'array', required: true, items: { type: 'string' } },
            },
          },
          eventVerdict: {
            type: 'object',
            additionalProperties: false,
            properties: {
              event: { type: 'string', required: true },
              resolvedTerms: { type: 'array', required: true, items: { type: 'string' } },
              verdict: { type: 'string', required: true, enum: ['宜', '忌', '不宜', '未明确', '未收录'] },
              reason: { type: 'string', required: true },
              hourCheck: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  start: { type: 'string', required: true },
                  name: { type: 'string', required: true },
                  verdict: { type: 'string', required: true, enum: ['宜', '忌', '未明确'] },
                  reason: { type: 'string', required: true },
                },
              },
            },
          },
          disclaimer: { type: 'string', required: true },
          // 0.15.0 可选字段：今日一句古语（与卡片同日同句），供对话引用原文与出处。
          quote: {
            type: 'object',
            additionalProperties: false,
            properties: {
              text: { type: 'string', required: true },
              source: { type: 'string', required: true },
            },
          },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderAlmanac(value) }],
    },
    execute(args) {
      const day = buildAlmanac(args.date, args.hour, args.event, { developerView })
      // 0.15.0：把当日古语随黄历一起给模型（AI 对话分工：插件给料，模型接话）。
      return Promise.resolve({ ...day, quote: dailyQuote(day.date) })
    },
    presentCall: () => ({ card: 'generic', title: CARD_TITLES.today, kind: 'other' }),
  })
}

/** almanac_pick_day：择吉日。 */
function buildPickTool(toolName: string) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_PICK,
    parameters: {
      event: {
        type: 'string',
        required: true,
        description: 'The activity to find good days for. Colloquial Chinese (搬家/结婚/开业...) or a standard almanac term (移徙/嫁娶/开市...).',
      },
      startDate: {
        type: 'string',
        description: 'Explicit range start, Gregorian "YYYY-MM-DD". Give BOTH startDate and endDate for an explicit window (max 62 days) — or give NEITHER to scan forward from today (returns the first `limit` hits within 180 days).',
      },
      endDate: {
        type: 'string',
        description: 'Explicit range end (inclusive), Gregorian "YYYY-MM-DD". Must be given together with startDate.',
      },
      zodiac: {
        type: 'string',
        enum: [...ZODIAC_LIST],
        description: 'Optional asker zodiac (鼠牛虎兔龙蛇马羊猴鸡狗猪): days clashing that zodiac (当日冲X) are excluded from matches and counted in excludedByClash. Ask for the zodiac when picking days for a person.',
      },
      weekendOnly: {
        type: 'boolean',
        description: 'Keep 周六/周日 matches only (skipped non-weekend hits are counted in excludedByWeekend). Use when guests are involved — weddings, openings, gatherings.',
      },
      limit: {
        type: 'integer',
        description: 'Forward scan only (no startDate/endDate): stop after this many hits, 1-10, default 5.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          event: { type: 'string', required: true },
          mode: { type: 'string', required: true, enum: ['range', 'forward'] },
          matchedEvent: { type: 'boolean', required: true },
          resolvedTerms: { type: 'array', required: true, items: { type: 'string' } },
          rangeStart: { type: 'string', required: true },
          rangeEnd: { type: 'string', required: true },
          totalDays: { type: 'integer', required: true },
          matched: { type: 'integer', required: true },
          days: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                date: { type: 'string', required: true },
                weekday: { type: 'string', required: true },
                lunarText: { type: 'string', required: true },
                dayGanZhi: { type: 'string', required: true },
                tianShen: { type: 'string', required: true },
                tianShenType: { type: 'string', required: true },
                zhiXing: { type: 'string', required: true },
                chongZodiac: { type: 'string', required: true },
                yi: { type: 'array', required: true, items: { type: 'string' } },
              },
            },
          },
          weekendOnly: { type: 'boolean' },
          excludedByWeekend: { type: 'integer' },
          limit: { type: 'integer' },
          zodiac: { type: 'string' },
          excludedByClash: { type: 'integer' },
          notes: { type: 'array', items: { type: 'string' } },
          availableTerms: { type: 'array', items: { type: 'string' } },
          disclaimer: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderPick(value) }],
    },
    execute(args) {
      return Promise.resolve(pickDays({
        event: args.event,
        startDate: args.startDate,
        endDate: args.endDate,
        zodiac: args.zodiac,
        weekendOnly: args.weekendOnly,
        limit: args.limit,
      }))
    },
    presentCall: args => ({ card: 'generic', title: CARD_TITLES.pickDay, kind: 'other' }),
  })
}

/** almanac_range：连续多日精简黄历（0.6.0）。 */
function buildRangeTool(toolName: string) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_RANGE,
    parameters: {
      startDate: {
        type: 'string',
        description: 'First day "YYYY-MM-DD". Omit for today.',
      },
      days: {
        type: 'integer',
        description: 'How many consecutive days, 1-7 (default 5).',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          startDate: { type: 'string', required: true },
          endDate: { type: 'string', required: true },
          days: { type: 'integer', required: true },
          items: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                date: { type: 'string', required: true },
                weekday: { type: 'string', required: true },
                lunarText: { type: 'string', required: true },
                dayGanZhi: { type: 'string', required: true },
                yi: { type: 'array', required: true, items: { type: 'string' } },
                ji: { type: 'array', required: true, items: { type: 'string' } },
                chongSha: {
                  type: 'object',
                  required: true,
                  additionalProperties: false,
                  properties: {
                    desc: { type: 'string', required: true },
                    zodiac: { type: 'string', required: true },
                    sha: { type: 'string', required: true },
                  },
                },
                tianShenType: { type: 'string', required: true },
                tianShenLuck: { type: 'string', required: true },
                // 0.6.0 可选字段：仅法定假日/调休日出现
                holiday: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    status: { type: 'string', required: true, enum: ['休', '班'] },
                    label: { type: 'string', required: true },
                    dayIndex: { type: 'integer' },
                    totalDays: { type: 'integer' },
                    source: { type: 'string', required: true, enum: ['announced', 'estimated'] },
                  },
                },
              },
            },
          },
          disclaimer: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderRange(value) }],
    },
    execute(args) {
      return Promise.resolve(buildRange(args.startDate, args.days ?? 5))
    },
    presentCall: () => ({ card: 'generic', title: CARD_TITLES.range, kind: 'other' }),
  })
}

// —— 排盘句柄（0.14.0） ——
//
// 追问场景（"那他的流年呢""再排个紫微看看"）不必重报生辰：bazi_chart 每次返回一个
// 进程内短句柄，下次只传 handle + 想追加的开关即可。句柄由规范化的生辰核心字段哈希
// 生成（同输入同句柄、幂等），只存在本进程内存里（上限 64 条，FIFO 淘汰）——
// 插件重启或跨会话后失效，此时明确报错，让模型回退到重新收集生辰。

/** 进入句柄的核心字段（输出模式开关 liuNian/ziwei/partner 等不入句柄，每次按入参决定）。 */
const BAZI_CORE_KEYS = [
  'year', 'month', 'day', 'hour', 'minute', 'calendar', 'gender', 'sect', 'longitude', 'dst', 'equationOfTime',
] as const

/** 输出模式开关：只按本次入参决定，不从句柄继承（否则上次开了 ziwei，这次会莫名带上）。 */
const BAZI_FLAG_KEYS = ['liuNian', 'liuNianFrom', 'liuNianCount', 'liuYue', 'liuYueYear', 'boneWeight', 'partner', 'ziwei', 'ziweiLeapMonth'] as const

const BAZI_HANDLE_LIMIT = 64
const baziHandles = new Map<string, BaziInput>()

type BaziToolArgs = Partial<BaziInput> & { handle?: string }

/** FNV-1a 32 位哈希：只为生成稳定的短句柄，不用于安全用途。 */
function fnv1a(text: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

function pickBaziKeys(source: BaziToolArgs, keys: readonly string[]): Record<string, unknown> {
  const picked: Record<string, unknown> = {}
  const record = source as unknown as Record<string, unknown>
  for (const key of keys) {
    const value = record[key]
    if (value !== undefined) picked[key] = value
  }
  return picked
}

/** 句柄：由核心字段的规范序列哈希得到（字段顺序固定，缺省值先归一，同生辰同句柄）。 */
function baziHandleOf(core: Record<string, unknown>): string {
  const normalized: Record<string, unknown> = {
    ...core,
    minute: core.minute ?? 0,
    calendar: core.calendar ?? 'solar',
    sect: core.sect ?? 2,
    dst: core.dst ?? 'auto',
    equationOfTime: core.equationOfTime === true,
  }
  const canonical = BAZI_CORE_KEYS.map(key => `${key}=${String(normalized[key] ?? '')}`).join('|')
  return `bz-${fnv1a(canonical)}`
}

/** 存入句柄表并返回句柄；同一句柄先删后插（刷新位置），超过上限按插入顺序淘汰最旧一条。 */
function rememberBaziHandle(core: Record<string, unknown>): string {
  const handle = baziHandleOf(core)
  baziHandles.delete(handle)
  baziHandles.set(handle, core as unknown as BaziInput)
  while (baziHandles.size > BAZI_HANDLE_LIMIT) {
    const oldest = baziHandles.keys().next().value
    if (oldest === undefined) break
    baziHandles.delete(oldest)
  }
  return handle
}

/**
 * 工具入参 → buildBazi 输入。
 * - 有 handle：以句柄里的核心字段为底，本次显式传的核心字段覆盖（补性别/经度等）；
 * - 无 handle：year/month/day 必填（schema 已放宽为可选，这里补校验给友好报错）。
 * 输出开关只取本次入参。
 */
function resolveBaziToolArgs(args: BaziToolArgs): BaziInput {
  const overrides = pickBaziKeys(args, BAZI_CORE_KEYS)
  const flags = pickBaziKeys(args, BAZI_FLAG_KEYS)
  const handle = args.handle
  if (handle !== undefined && handle !== '') {
    const stored = baziHandles.get(handle)
    if (stored === undefined) {
      throw new Error(
        `排盘句柄「${handle}」已失效（插件重启或句柄超过 ${BAZI_HANDLE_LIMIT} 条被淘汰）`
        + ' — 请重新提供出生年月日时，或先不带 handle 排一次拿到新句柄',
      )
    }
    return { ...stored, ...overrides, ...flags } as unknown as BaziInput
  }
  if (args.year === undefined || args.month === undefined || args.day === undefined) {
    throw new Error('bazi_chart 需要 year、month、day；同一人追问时可改传之前返回的 handle 句柄')
  }
  return { ...overrides, ...flags } as unknown as BaziInput
}

/** bazi_chart：八字排盘。 */
function buildBaziTool(toolName: string) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_BAZI,
    parameters: {
      handle: {
        type: 'string',
        description: 'Chart handle returned by a previous bazi_chart call (e.g. "bz-3f9a2c1d"). Pass it INSTEAD of year/month/day to reuse the same birth data in a follow-up (add liuNian/ziwei/boneWeight, or supply gender/longitude without re-asking). Explicit fields override the stored ones; process-local, expires on restart.',
      },
      year: { type: 'integer', description: 'Birth year, e.g. 1998. Required unless `handle` is given.' },
      month: { type: 'integer', description: 'Birth month 1-12; lunar leap months use NEGATIVE month (2023 leap 2nd month -> -2). Required unless `handle` is given.' },
      day: { type: 'integer', description: 'Birth day of month. Required unless `handle` is given.' },
      hour: { type: 'integer', description: 'Birth hour 0-23 (24h clock). Omitting it makes the hour pillar a placeholder — ask first.' },
      minute: { type: 'integer', description: 'Birth minute 0-59, default 0.' },
      calendar: {
        type: 'string',
        enum: ['solar', 'lunar'],
        description: 'Calendar of the input date: solar (default) or lunar.',
      },
      gender: {
        type: 'string',
        enum: ['male', 'female'],
        description: 'Required for DaYun (大运): direction depends on gender + year-stem polarity; also sets 长生/博士十二神、大限 direction and 小限 direction in Ziwei (omitted -> those layers are omitted).',
      },
      sect: {
        type: 'integer',
        enum: [1, 2],
        description: 'Zi-hour convention: 1 = 23:00 counts as NEXT day pillar; 2 = late Zi-hour keeps current day (default).',
      },
      longitude: {
        type: 'number',
        description: 'True-solar-time correction: local longitude, east positive / west negative. Each degree away from 120°E shifts 4 minutes (0.11.0); Urumqi 87.6 ≈ −130 min. Omit to use clock time. Correcting may move the date — day pillar follows the corrected date.',
      },
      dst: {
        type: 'string',
        enum: ['auto', 'off'],
        description: 'Daylight saving: auto (default) rewinds 60 min for the China 1986–1991 summer periods; off if the user already did the conversion themselves.',
      },
      equationOfTime: {
        type: 'boolean',
        description: 'Also apply the equation of time (±16 min) on top of the longitude correction. Off by default: most almanacs use mean solar time, longitude-only.',
      },
      liuNian: {
        type: 'boolean',
        description: 'When true (needs `gender`, since 流年 hang off the DaYun list), add future yearly pillars (流年): year, age, ganZhi, and the DaYun segment it belongs to. Objective data only — no fortune rating.',
      },
      liuNianFrom: {
        type: 'integer',
        description: 'First 流年 year (e.g. 2026). Defaults to the current year.',
      },
      liuNianCount: {
        type: 'integer',
        description: 'How many 流年 to return, 1-10 (default 10).',
      },
      liuYue: {
        type: 'boolean',
        description: 'When true, add 流月 (12 monthly pillars for one 流年, target year via liuYueYear, default current year): each item has 起止「节」交节时刻 startSolar/endSolar, 节名 jie, 月支 branch, 月干支 ganZhi, 五行 wuXing, 相对日主的月干十神 shiShen, 所属流年虚岁 age. Does NOT require gender (unlike liuNian). Objective data only — never rate fortune from it.',
      },
      liuYueYear: {
        type: 'integer',
        description: 'Target 流年 solar year for 流月 (only when `liuYue: true`; default current year; 立春 as year boundary).',
      },
      boneWeight: {
        type: 'boolean',
        description: 'When true, add 称骨算命 (bone weight): year GanZhi, lunar month, lunar day and hour each convert to a weight in 钱 and get summed. Weight table only — the matching verse is NOT included because the surviving copies differ in wording.',
      },
      partner: {
        type: 'object',
        description: 'Add 合婚 (marriage compatibility) against another birth date: returns year/day branch relations and the WuXing distribution of both sides. Deliberately no score and no verdict.',
        additionalProperties: false,
        properties: {
          year: { type: 'integer', required: true, description: 'Partner birth year.' },
          month: { type: 'integer', required: true, description: 'Partner birth month 1-12 (lunar leap month -> negative).' },
          day: { type: 'integer', required: true, description: 'Partner birth day.' },
          hour: { type: 'integer', description: 'Partner birth hour 0-23.' },
          minute: { type: 'integer', description: 'Partner birth minute 0-59.' },
          calendar: { type: 'string', enum: ['solar', 'lunar'], description: 'Calendar of the partner date.' },
        },
      },
      ziwei: {
        type: 'boolean',
        description: 'When true, add a 紫微斗数 chart: 命宫/身宫, 五行局, twelve palaces, fourteen major stars (with 庙旺利陷 brightness), 四化, 六吉/禄存/羊陀, 火星/铃星/地空/地劫/天马 and 命主/身主; palaces also carry 四层十二神 (changSheng/boShi need gender; jiangQian/suiQian always), 大限 daxian (needs gender), 自化 selfHua / 飞化 feiHua (宫干四化); chart-level liuNian (流年干支/虚岁/流年命宫/流年四化, target year via ziweiYear), xiaoXian (小限, needs gender) and laiYinGong (来因宫). No 格局.',
      },
      ziweiLeapMonth: {
        type: 'string',
        enum: ['split', 'current', 'next'],
        description: 'Ziwei leap-month convention (only when `ziwei: true` and the lunar birth month is a leap month): split = default 折中法 (days 1-15 use the current month, 16-30 the next month), current = whole leap month uses the current month, next = whole leap month uses the next month.',
      },
      ziweiYear: {
        type: 'integer',
        description: 'Target solar year for 紫微 流年 (only when `ziwei: true`; default current year): outputs liuNian (流年干支/虚岁/流年命宫/流年四化) and xiaoXian (小限).',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          calendar: { type: 'string', required: true },
          solarText: { type: 'string', required: true },
          lunarText: { type: 'string', required: true },
          pillars: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              day: { type: 'string', required: true },
              time: { type: 'string', required: true },
            },
          },
          wuXing: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              day: { type: 'string', required: true },
              time: { type: 'string', required: true },
            },
          },
          wuXingCounts: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              木: { type: 'integer', required: true },
              火: { type: 'integer', required: true },
              土: { type: 'integer', required: true },
              金: { type: 'integer', required: true },
              水: { type: 'integer', required: true },
            },
          },
          naYin: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              day: { type: 'string', required: true },
              time: { type: 'string', required: true },
            },
          },
          shiShenGan: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              time: { type: 'string', required: true },
            },
          },
          shiShenZhi: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'array', required: true, items: { type: 'string' } },
              month: { type: 'array', required: true, items: { type: 'string' } },
              day: { type: 'array', required: true, items: { type: 'string' } },
              time: { type: 'array', required: true, items: { type: 'string' } },
            },
          },
          hideGan: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'array', required: true, items: { type: 'string' } },
              month: { type: 'array', required: true, items: { type: 'string' } },
              day: { type: 'array', required: true, items: { type: 'string' } },
              time: { type: 'array', required: true, items: { type: 'string' } },
            },
          },
          // 0.38.0：四柱旬空（每柱所在旬的两个空亡地支）
          xunKong: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              year: { type: 'string', required: true },
              month: { type: 'string', required: true },
              day: { type: 'string', required: true },
              time: { type: 'string', required: true },
            },
          },
          shengXiao: { type: 'string', required: true },
          taiYuan: { type: 'string', required: true },
          mingGong: { type: 'string', required: true },
          shenGong: { type: 'string', required: true },
          timeKnown: { type: 'boolean', required: true },
          sect: { type: 'integer', required: true },
          yun: {
            type: 'object',
            additionalProperties: false,
            properties: {
              startSolar: { type: 'string', required: true },
              startYearOffset: { type: 'integer', required: true },
              startMonthOffset: { type: 'integer', required: true },
              startDayOffset: { type: 'integer', required: true },
              forward: { type: 'boolean', required: true },
              dayun: {
                type: 'array',
                required: true,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    ganZhi: { type: 'string', required: true },
                    startAge: { type: 'integer', required: true },
                    endAge: { type: 'integer', required: true },
                    startYear: { type: 'integer', required: true },
                    endYear: { type: 'integer', required: true },
                  },
                },
              },
            },
          },
          // 0.6.0 可选字段：流年（仅 gender + liuNian 时出现）
          liuNian: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                year: { type: 'integer', required: true },
                age: { type: 'integer', required: true },
                ganZhi: { type: 'string', required: true },
                daYunGanZhi: { type: 'string', required: true },
              },
            },
          },
          // 0.42.0 可选字段：流月（请求 liuYue 时出现，不需要 gender；立春至次年立春共 12 个流月）
          liuYue: {
            type: 'object',
            additionalProperties: false,
            properties: {
              year: { type: 'integer', required: true },
              ganZhi: { type: 'string', required: true },
              items: {
                type: 'array',
                required: true,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    jie: { type: 'string', required: true },
                    branch: { type: 'string', required: true },
                    ganZhi: { type: 'string', required: true },
                    wuXing: { type: 'string', required: true },
                    shiShen: { type: 'string', required: true },
                    startSolar: { type: 'string', required: true },
                    endSolar: { type: 'string', required: true },
                    age: { type: 'integer', required: true },
                  },
                },
              },
            },
          },
          // 0.6.0 可选字段：称骨（只含重量，不含歌诀）
          boneWeight: {
            type: 'object',
            additionalProperties: false,
            properties: {
              items: {
                type: 'array',
                required: true,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    label: { type: 'string', required: true },
                    key: { type: 'string', required: true },
                    qian: { type: 'integer', required: true },
                    text: { type: 'string', required: true },
                  },
                },
              },
              totalQian: { type: 'integer', required: true },
              totalText: { type: 'string', required: true },
              note: { type: 'string', required: true },
            },
          },
          // 0.6.0 可选字段：合婚（只含关系与互补，不含评分）
          compatibility: {
            type: 'object',
            additionalProperties: false,
            properties: {
              partnerPillars: {
                type: 'object',
                required: true,
                additionalProperties: false,
                properties: {
                  year: { type: 'string', required: true },
                  day: { type: 'string', required: true },
                },
              },
              yearBranches: {
                type: 'object',
                required: true,
                additionalProperties: false,
                properties: {
                  self: { type: 'string', required: true },
                  partner: { type: 'string', required: true },
                  relation: { type: 'string' },
                  note: { type: 'string', required: true },
                },
              },
              dayBranches: {
                type: 'object',
                required: true,
                additionalProperties: false,
                properties: {
                  self: { type: 'string', required: true },
                  partner: { type: 'string', required: true },
                  relation: { type: 'string' },
                  note: { type: 'string', required: true },
                },
              },
              wuXingComplement: { type: 'array', required: true, items: { type: 'string' } },
              wuXingNote: { type: 'string', required: true },
              notes: { type: 'array', required: true, items: { type: 'string' } },
            },
          },
          // 0.6.0 可选字段：紫微盘（只含命身宫/五行局/十二宫/主星四化与部分辅星）
          ziwei: {
            type: 'object',
            additionalProperties: false,
            properties: {
              wuXingJu: { type: 'string', required: true },
              ju: { type: 'integer', required: true },
              mingGong: { type: 'string', required: true },
              shenGong: { type: 'string', required: true },
              mingGanZhi: { type: 'string', required: true },
              mingZhu: { type: 'string', required: true },
              shenZhu: { type: 'string', required: true },
              palaces: {
                type: 'array',
                required: true,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    name: { type: 'string', required: true },
                    branch: { type: 'string', required: true },
                    ganZhi: { type: 'string', required: true },
                    stars: {
                      type: 'array',
                      required: true,
                      items: {
                        type: 'object',
                        additionalProperties: false,
                        properties: {
                          name: { type: 'string', required: true },
                          type: { type: 'string', required: true },
                          hua: { type: 'string' },
                          brightness: { type: 'string' },
                        },
                      },
                    },
                    changSheng: { type: 'string' },
                    boShi: { type: 'string' },
                    jiangQian: { type: 'string' },
                    suiQian: { type: 'string' },
                    daxian: { type: 'string' },
                    selfHua: { type: 'array', items: { type: 'string' } },
                    feiHua: {
                      type: 'array',
                      items: {
                        type: 'object',
                        additionalProperties: false,
                        properties: {
                          hua: { type: 'string', required: true },
                          target: { type: 'string', required: true },
                          star: { type: 'string', required: true },
                        },
                      },
                    },
                  },
                },
              },
              liuNian: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  year: { type: 'integer', required: true },
                  ganZhi: { type: 'string', required: true },
                  age: { type: 'integer', required: true },
                  mingGong: { type: 'string', required: true },
                  siHua: {
                    type: 'object',
                    required: true,
                    additionalProperties: false,
                    properties: {
                      lu: { type: 'string', required: true },
                      quan: { type: 'string', required: true },
                      ke: { type: 'string', required: true },
                      ji: { type: 'string', required: true },
                    },
                  },
                },
              },
              xiaoXian: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  age: { type: 'integer', required: true },
                  branch: { type: 'string', required: true },
                },
              },
              laiYinGong: { type: 'string' },
              notes: { type: 'array', required: true, items: { type: 'string' } },
              disclaimer: { type: 'string', required: true },
            },
          },
          notes: { type: 'array', items: { type: 'string' } },
          // 0.14.0 可选字段：排盘句柄（追问时传回 handle 即可沿用生辰）
          handle: { type: 'string' },
          disclaimer: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderBazi(value) }],
    },
    execute(args) {
      const input = resolveBaziToolArgs(args as unknown as BaziToolArgs)
      const chart = buildBazi(input)
      // 排盘成功后才登记句柄：非法输入不污染句柄表
      const handle = rememberBaziHandle(pickBaziKeys(input as unknown as BaziToolArgs, BAZI_CORE_KEYS))
      return Promise.resolve({ ...chart, handle })
    },
    presentCall: () => ({ card: 'generic', title: CARD_TITLES.bazi, kind: 'other' }),
  })
}

/** fortune_draw：观音灵签 + 每日运势。 */
function buildFortuneTool(toolName: string) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_FORTUNE,
    parameters: {
      mode: {
        type: 'string',
        required: true,
        enum: ['daily', 'draw'],
        description: 'daily = per-zodiac day fortune (deterministic per day+zodiac); draw = draw one Guanyin lot.',
      },
      date: {
        type: 'string',
        description: 'daily only: Gregorian "YYYY-MM-DD", omit for today.',
      },
      zodiac: {
        type: 'string',
        enum: [...ZODIAC_LIST],
        description: 'daily only: the asker\'s zodiac (鼠牛虎兔龙蛇马羊猴鸡狗猪). Enables 冲煞-specific advice.',
      },
      question: {
        type: 'string',
        description: 'draw only: what the user is asking about, echoed on the lot.',
      },
      seed: {
        type: 'integer',
        description: 'draw only: explicit seed reproduces the same lot (debug/testing).',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          mode: { type: 'string', required: true, enum: ['daily', 'draw'] },
          date: { type: 'string' },
          zodiac: { type: 'string' },
          score: { type: 'integer' },
          stars: { type: 'string' },
          rating: { type: 'string' },
          summary: { type: 'string' },
          advice: { type: 'array', items: { type: 'string' } },
          basis: {
            type: 'object',
            additionalProperties: false,
            properties: {
              tianShen: { type: 'string', required: true },
              tianShenType: { type: 'string', required: true },
              zhiXing: { type: 'string', required: true },
              chongZodiac: { type: 'string', required: true },
              sha: { type: 'string', required: true },
            },
          },
          seed: { type: 'integer', required: true },
          sign: {
            type: 'object',
            additionalProperties: false,
            properties: {
              number: { type: 'integer', required: true },
              title: { type: 'string', required: true },
              level: { type: 'string', required: true },
              poem: { type: 'array', required: true, items: { type: 'string' } },
              gloss: { type: 'string', required: true },
              xiang: { type: 'string', required: true },
              items: {
                type: 'array',
                required: true,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    key: { type: 'string', required: true },
                    value: { type: 'string', required: true },
                  },
                },
              },
            },
          },
          question: { type: 'string' },
          // 0.15.0 可选字段：daily 分支附今日一句古语（与 almanac_today / 卡片同日同句）。
          quote: {
            type: 'object',
            additionalProperties: false,
            properties: {
              text: { type: 'string', required: true },
              source: { type: 'string', required: true },
            },
          },
          disclaimer: { type: 'string', required: true },
        },
      },
      // render 入参来自 schema 推断（字段全可选的扁平形状），运行时就是
      // FortuneResult 的两种分支之一；这里显式收窄交给渲染器。
      render: (_args, value) => [{ type: 'text', text: renderFortune(value as import('./types.js').FortuneResult) }],
    },
    execute(args) {
      return Promise.resolve(fortuneDraw(args.mode, args))
    },
    presentCall: args => ({ card: 'generic', title: CARD_TITLES.fortune, kind: 'other' }),
  })
}

/** xiaoliuren：小六壬起课（0.6.0）。 */
function buildXiaoLiuRenTool(toolName: string) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_XIAOLIUREN,
    parameters: {
      date: {
        type: 'string',
        description: 'Gregorian "YYYY-MM-DD" of the moment to cast; omit for today.',
      },
      hour: {
        type: 'integer',
        description: 'Hour 0-23 of the moment to cast; omit for the current hour. 23:00 and 00:00 both belong to 子时.',
      },
      longitude: {
        type: 'number',
        description: 'True-solar-time correction (0.14.0): local longitude, east positive / west negative. Each degree away from 120°E shifts 4 minutes; Urumqi 87.6 ≈ −130 min. Omit to use clock time.',
      },
      dst: {
        type: 'string',
        enum: ['auto', 'off'],
        description: 'Daylight saving: auto (default) rewinds 60 min for the China 1986–1991 summer periods; off if the user already converted.',
      },
      equationOfTime: {
        type: 'boolean',
        description: 'Also apply the equation of time (±16 min) on top of the longitude correction. Off by default.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          solarText: { type: 'string', required: true },
          lunarText: { type: 'string', required: true },
          lunarMonth: { type: 'integer', required: true },
          lunarDay: { type: 'integer', required: true },
          shiChen: { type: 'string', required: true },
          hour: { type: 'integer', required: true },
          steps: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                label: { type: 'string', required: true },
                detail: { type: 'string', required: true },
                from: { type: 'string', required: true, enum: ['大安', '留连', '速喜', '赤口', '小吉', '空亡'] },
                to: { type: 'string', required: true, enum: ['大安', '留连', '速喜', '赤口', '小吉', '空亡'] },
                position: { type: 'integer', required: true },
              },
            },
          },
          result: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              name: { type: 'string', required: true, enum: ['大安', '留连', '速喜', '赤口', '小吉', '空亡'] },
              wuXing: { type: 'string', required: true },
              direction: { type: 'string', required: true },
              color: { type: 'string', required: true },
              summary: { type: 'string', required: true },
              verse: { type: 'string', required: true },
            },
          },
          // 0.14.0 可选字段：真太阳时/夏令时校正摘要（给了经度或触发夏令时回拨时出现）
          solarTime: SOLAR_TIME_SCHEMA,
          disclaimer: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderXiaoLiuRen(value) }],
    },
    execute(args) {
      return Promise.resolve(buildXiaoLiuRen(args.date, args.hour, solarCorrectionOf(args)))
    },
    presentCall: () => ({ card: 'generic', title: CARD_TITLES.liuRen, kind: 'other' }),
  })
}

/** gua_divine：梅花易数 / 六爻起卦（0.6.0）。 */
function buildGuaTool(toolName: string) {
  // 卦的扁平结构：五处复用（梅花三卦 + 六爻两卦）
  const hexagram = {
    type: 'object',
    required: true,
    additionalProperties: false,
    properties: {
      name: { type: 'string', required: true },
      symbol: { type: 'string', required: true },
      upper: { type: 'string', required: true },
      lower: { type: 'string', required: true },
      lines: { type: 'string', required: true },
    },
  } as const

  // 六爻六爻皆静时没有变卦，这里需要一份"字段可缺省"的版本
  const hexagramOptional = {
    type: 'object',
    additionalProperties: false,
    properties: {
      name: { type: 'string', required: true },
      symbol: { type: 'string', required: true },
      upper: { type: 'string', required: true },
      lower: { type: 'string', required: true },
      lines: { type: 'string', required: true },
    },
  } as const

  // 0.43.0 可选输出：流派参考（独立于客观盘面字段，带出处与免责）
  const schoolReadingSchema = {
    type: 'object',
    additionalProperties: false,
    properties: {
      school: { type: 'string', required: true },
      summary: { type: 'array', required: true, items: { type: 'string' } },
      details: { type: 'array', required: true, items: { type: 'string' } },
      candidates: { type: 'array', required: true, items: { type: 'string' } },
      basis: { type: 'array', required: true, items: { type: 'string' } },
      disclaimer: { type: 'string', required: true },
    },
  } as const

  return defineTool({
    name: toolName,
    description: DESCRIBE_GUA,
    parameters: {
      method: {
        type: 'string',
        required: true,
        enum: ['meihua', 'liuyao'],
        description: 'meihua = 梅花易数 (time-based by default, or 报数起卦 with `numbers`); liuyao = 六爻 coin tossing.',
      },
      date: {
        type: 'string',
        description: 'meihua only: Gregorian "YYYY-MM-DD"; omit for today.',
      },
      hour: {
        type: 'integer',
        description: 'meihua only: hour 0-23; omit for the current hour.',
      },
      numbers: {
        type: 'array',
        items: { type: 'integer' },
        description: 'meihua only — 报数起卦 (0.38.0): exactly two positive integers the user reports (e.g. [3, 5]). first ÷ 8 remainder = 上卦, second ÷ 8 remainder = 下卦 (remainder 0 → 8); (first + second) ÷ 6 remainder = 动爻 (remainder 0 → 6). Replaces the time-based casting; date/hour then only record the casting moment (and feed addHour).',
      },
      addHour: {
        type: 'boolean',
        description: 'meihua 报数 only (0.38.0): add the 时辰 number (子=1 … 亥=12) of the casting moment to the two numbers before taking the 动爻 — a school-dependent variant; default false.',
      },
      lines: {
        type: 'array',
        items: { type: 'integer' },
        description: 'liuyao only: 6 values 6/7/8/9 bottom-up (6 老阴、7 少阳、8 少阴、9 老阳). Omit to have the program toss.',
      },
      sect: {
        type: 'integer',
        enum: [1, 2],
        description: 'liuyao only: 晚子时 (23:00–24:00) day-pillar convention. 1 (default) = day changes at 23:00 (晚子时算次日); 2 = 晚子时日柱仍算当天 (aligns with bazi default sect=2). Month pillar always switches at the exact 节.',
      },
      direction: {
        type: 'string',
        enum: ['综合', '财运', '事业', '感情', '健康', '学业', '出行'],
        description: 'Only used when schoolReading is true: what the user is asking about; it decides which 六亲 is taken as 用神 per 《增删卜易·用神章》 (default 综合 = 世爻).',
      },
      schoolReading: {
        type: 'boolean',
        description: 'When true, append a traditional-school reading layer in `schoolReading` (0.43.0): for liuyao, 《增删卜易》 用神/元神/忌神/仇神, 暗动/日破, 应期候选, with chapter citations; for meihua, 《梅花易数·体用总诀》 卦气盛衰与体用生克 (0.43.0). It is folk interpretation with sources — NOT a prediction. Default false.',
      },
      longitude: {
        type: 'number',
        description: 'True-solar-time correction (0.14.0): local longitude, east positive / west negative. Each degree away from 120°E shifts 4 minutes (Urumqi 87.6 ≈ −130 min). Applies to the casting moment of both methods; for liuyao it decides the day stem used for 六神. Omit to use clock time.',
      },
      dst: {
        type: 'string',
        enum: ['auto', 'off'],
        description: 'Daylight saving: auto (default) rewinds 60 min for the China 1986–1991 summer periods; off if the user already converted.',
      },
      equationOfTime: {
        type: 'boolean',
        description: 'Also apply the equation of time (±16 min) on top of the longitude correction. Off by default.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          method: { type: 'string', required: true, enum: ['meihua', 'liuyao'] },
          meihua: {
            type: 'object',
            additionalProperties: false,
            properties: {
              // 0.38.0：起卦方式（time = 年月日时起卦，number = 报数起卦）
              mode: { type: 'string', required: true, enum: ['time', 'number'] },
              solarText: { type: 'string', required: true },
              lunarText: { type: 'string', required: true },
              yearBranch: { type: 'string', required: true },
              lunarMonth: { type: 'integer', required: true },
              lunarDay: { type: 'integer', required: true },
              shiChen: { type: 'string', required: true },
              hour: { type: 'integer', required: true },
              numbers: {
                type: 'object',
                required: true,
                additionalProperties: false,
                properties: {
                  year: { type: 'integer', required: true },
                  month: { type: 'integer', required: true },
                  day: { type: 'integer', required: true },
                  hour: { type: 'integer', required: true },
                  upperSum: { type: 'integer', required: true },
                  totalSum: { type: 'integer', required: true },
                },
              },
              // 0.38.0 可选字段：报数起卦时出现
              castNumbers: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  upper: { type: 'integer', required: true },
                  lower: { type: 'integer', required: true },
                  hourAdded: { type: 'integer', required: true },
                },
              },
              upperNum: { type: 'integer', required: true },
              lowerNum: { type: 'integer', required: true },
              movingLine: { type: 'integer', required: true },
              original: hexagram,
              mutual: hexagram,
              changed: hexagram,
              ti: { type: 'string', required: true },
              yong: { type: 'string', required: true },
              tiWuXing: { type: 'string', required: true },
              yongWuXing: { type: 'string', required: true },
              relation: { type: 'string', required: true },
              solarTime: SOLAR_TIME_SCHEMA,
              note: { type: 'string', required: true },
            },
          },
          liuyao: {
            type: 'object',
            additionalProperties: false,
            properties: {
              lines: {
                type: 'array',
                required: true,
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    position: { type: 'integer', required: true },
                    value: { type: 'integer', required: true },
                    yinYang: { type: 'string', required: true, enum: ['阳', '阴'] },
                    moving: { type: 'boolean', required: true },
                    description: { type: 'string', required: true },
                    ganZhi: { type: 'string', required: true },
                    wuXing: { type: 'string', required: true },
                    liuQin: { type: 'string', required: true },
                    liuShen: { type: 'string', required: true },
                    shiYing: { type: 'string', enum: ['世', '应'] },
                    // 0.42.0 可选客观标记：月令旺相休囚死 / 月破 / 逢日冲 / 旬空（纯查表与六冲，不含吉凶断语）
                    yueState: { type: 'string', enum: ['旺', '相', '休', '囚', '死'] },
                    yuePo: { type: 'boolean' },
                    riChong: { type: 'boolean' },
                    xunKong: { type: 'boolean' },
                  },
                },
              },
              original: hexagram,
              changed: hexagramOptional,
              movingLines: { type: 'array', required: true, items: { type: 'integer' } },
              random: { type: 'boolean', required: true },
              palace: { type: 'string', required: true },
              palaceWuXing: { type: 'string', required: true },
              positionName: { type: 'string', required: true },
              shi: { type: 'integer', required: true },
              ying: { type: 'integer', required: true },
              dayGan: { type: 'string', required: true },
              monthGanZhi: { type: 'string' },
              dayGanZhi: { type: 'string' },
              xunKong: { type: 'string' },
              changedPalace: { type: 'string' },
              changedLines: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    ganZhi: { type: 'string', required: true },
                    wuXing: { type: 'string', required: true },
                    liuQin: { type: 'string', required: true },
                  },
                },
              },
              // 0.14.0 可选字段：装卦推导链（八宫/世应/纳甲/六亲/六神/变卦）
              trace: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    label: { type: 'string', required: true },
                    detail: { type: 'string', required: true },
                  },
                },
              },
              solarTime: SOLAR_TIME_SCHEMA,
              note: { type: 'string', required: true },
            },
          },
          schoolReading: schoolReadingSchema,
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderGua(value) }],
    },
    execute(args) {
      const correction = solarCorrectionOf(args)
      // 晚子时口径（0.43.0）：仅在显式传 2 时透传；缺省 1 与旧行为（23 点换日）完全一致
      const pillarOptions = args.sect === 2 ? { ...correction, sect: 2 as const } : correction
      if (args.method === 'liuyao') {
        const clock = castClockOf(undefined, undefined, correction)
        const pillars = guaPillarsOf(undefined, undefined, pillarOptions)
        const liuyao = buildLiuyao(args.lines, pillars.dayGan, clock.adjustment, { monthGanZhi: pillars.monthGanZhi, dayGanZhi: pillars.dayGanZhi })
        // 流派参考（0.43.0，可选）：独立字段，不改动上面的客观盘面
        const reading = args.schoolReading === true
          ? liuyaoSchoolReading(liuyao, args.direction !== undefined ? { direction: args.direction } : {})
          : null
        const schoolReading: GuaSchoolReading | undefined = reading === null ? undefined : {
          school: reading.school,
          summary: reading.summary,
          details: reading.details,
          candidates: reading.yingQi.map(q => q.text),
          basis: reading.basis,
          disclaimer: reading.disclaimer,
        }
        return Promise.resolve({
          method: 'liuyao' as const,
          liuyao,
          ...(schoolReading !== undefined ? { schoolReading } : {}),
        })
      }
      // 报数起卦（0.38.0）：给了 numbers 就走报数口径；数量不对时报明确错误，而不是悄悄退回时间起卦。
      let cast: MeihuaNumberInput | undefined
      if (args.numbers !== undefined) {
        if (!Array.isArray(args.numbers) || args.numbers.length !== 2) {
          throw new Error('numbers 需为用户所报的两个整数（如 [3, 5]）')
        }
        const [upper, lower] = args.numbers as number[]
        cast = { upper: upper!, lower: lower!, ...(args.addHour !== undefined ? { addHour: args.addHour } : {}) }
      }
      const meihua = buildMeihua(args.date, args.hour, correction, cast)
      // 梅花流派参考（0.43.0，可选）：独立字段，不改动上面的客观盘面
      const mReading = args.schoolReading === true ? meihuaSchoolReading(meihua) : null
      const mSchoolReading: GuaSchoolReading | undefined = mReading === null ? undefined : {
        school: mReading.school,
        summary: mReading.summary,
        details: mReading.details,
        candidates: [],
        basis: mReading.basis,
        disclaimer: mReading.disclaimer,
      }
      return Promise.resolve({ method: 'meihua' as const, meihua, ...(mSchoolReading !== undefined ? { schoolReading: mSchoolReading } : {}) })
    },
    presentCall: () => ({ card: 'generic', title: CARD_TITLES.gua, kind: 'other' }),
  })
}

// —— calendar_event：本地日程（0.19.0） ——

const DESCRIBE_CALENDAR =
  'Manage local calendar events shown in the desktop almanac card (日程): action = add | list | update | remove. '
  + 'Events are stored on this machine only (no network); background reminders are checked by the host process every 20s (still work when the window is closed to tray; not after fully quitting the app). '
  + 'Dates are Gregorian YYYY-MM-DD; optional time HH:mm (omit for all-day; all-day reminders use 09:00 local). '
  + 'repeat: none = one-off; yearly-solar = every year on the same Gregorian month-day; '
  + 'yearly-lunar = every year on the same lunar month-day derived from the base date (e.g. lunar birthdays; leap months match the same month by default, or pass lunarLeap="skip" to skip leap-month occurrences). '
  + 'remindBefore = minutes before the event (0 = on time; e.g. 10, 60, 1440). '
  + 'Use this for the user\'s own appointments and anniversaries; for scheduled agent tasks use the host schedule tools instead.'

/** 日历事件对象 schema（工具输出用）。 */
const CALENDAR_EVENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    id: { type: 'string', required: true },
    title: { type: 'string', required: true },
    date: { type: 'string', required: true },
    time: { type: 'string' },
    repeat: { type: 'string', required: true, enum: ['none', 'yearly-solar', 'yearly-lunar'] },
    lunarLeap: { type: 'string', enum: ['same', 'skip'] },
    remindBefore: { type: 'integer', required: true },
    note: { type: 'string' },
    createdAt: { type: 'string', required: true },
  },
} as const

function buildCalendarTool(toolName: string) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_CALENDAR,
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['add', 'list', 'update', 'remove'],
        description: 'Operation to perform on local calendar events.',
      },
      id: {
        type: 'string',
        description: 'Event id (required for update / remove; ids come from add or list).',
      },
      title: {
        type: 'string',
        description: 'Event title (required for add; optional for update).',
      },
      date: {
        type: 'string',
        description: 'Gregorian date "YYYY-MM-DD" (required for add; for yearly-lunar this is the base date used to derive the lunar month/day).',
      },
      time: {
        type: 'string',
        description: 'Optional "HH:mm" 24-hour time; omit for an all-day event. On update pass an empty string to clear the time.',
      },
      repeat: {
        type: 'string',
        enum: ['none', 'yearly-solar', 'yearly-lunar'],
        description: 'Repeat rule (default none). yearly-lunar repeats on the same lunar month/day each year.',
      },
      lunarLeap: {
        type: 'string',
        enum: ['same', 'skip'],
        description: 'For yearly-lunar only: same (default) = leap month counts as the same month and still reminds; skip = skip leap-month occurrences.',
      },
      remindBefore: {
        type: 'integer',
        description: 'Minutes before the event to remind (0 = on time; default 0).',
      },
      note: {
        type: 'string',
        description: 'Optional note (on update pass an empty string to clear it).',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string', required: true, enum: ['add', 'list', 'update', 'remove'] },
          ok: { type: 'boolean', required: true },
          message: { type: 'string', required: true },
          event: CALENDAR_EVENT_SCHEMA,
          events: { type: 'array', items: CALENDAR_EVENT_SCHEMA },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderCalendarEvent(value) }],
    },
    execute(args) {
      if (args.action === 'list') {
        const events = listCalendarEvents()
        return Promise.resolve({
          action: 'list' as const,
          ok: true,
          message: events.length === 0 ? '当前没有日程' : `共 ${events.length} 条日程`,
          events,
        })
      }
      if (args.action === 'add') {
        const result = addCalendarEvent({
          title: args.title,
          date: args.date,
          ...(args.time !== undefined ? { time: args.time } : {}),
          ...(args.repeat !== undefined ? { repeat: args.repeat } : {}),
          ...(args.lunarLeap !== undefined ? { lunarLeap: args.lunarLeap } : {}),
          ...(args.remindBefore !== undefined ? { remindBefore: args.remindBefore } : {}),
          ...(args.note !== undefined ? { note: args.note } : {}),
        })
        if (!result.ok) {
          return Promise.resolve({ action: 'add' as const, ok: false, message: result.message })
        }
        return Promise.resolve({
          action: 'add' as const,
          ok: true,
          message: `已添加日程：${describeCalendarEvent(result.event)}`,
          event: result.event,
        })
      }
      if (args.action === 'update') {
        if (typeof args.id !== 'string' || args.id.trim() === '') {
          return Promise.resolve({ action: 'update' as const, ok: false, message: '缺少日程 id' })
        }
        const patch: Record<string, unknown> = {}
        if (args.title !== undefined) patch.title = args.title
        if (args.date !== undefined) patch.date = args.date
        if (args.time !== undefined) patch.time = args.time
        if (args.repeat !== undefined) patch.repeat = args.repeat
        if (args.lunarLeap !== undefined) patch.lunarLeap = args.lunarLeap
        if (args.remindBefore !== undefined) patch.remindBefore = args.remindBefore
        if (args.note !== undefined) patch.note = args.note
        const result = updateCalendarEvent(args.id, patch)
        if (!result.ok) {
          return Promise.resolve({ action: 'update' as const, ok: false, message: result.message })
        }
        return Promise.resolve({
          action: 'update' as const,
          ok: true,
          message: `已修改日程：${describeCalendarEvent(result.event)}`,
          event: result.event,
        })
      }
      if (args.action === 'remove') {
        if (typeof args.id !== 'string' || args.id.trim() === '') {
          return Promise.resolve({ action: 'remove' as const, ok: false, message: '缺少日程 id' })
        }
        const result = removeCalendarEvent(args.id)
        if (!result.ok) {
          return Promise.resolve({ action: 'remove' as const, ok: false, message: result.message })
        }
        return Promise.resolve({
          action: 'remove' as const,
          ok: true,
          message: `已删除日程（id: ${result.removed}）`,
        })
      }
      return Promise.resolve({ action: args.action, ok: false, message: '未知操作' })
    },
    presentCall: () => ({ card: 'generic', title: CARD_TITLES.calendar, kind: 'other' }),
  })
}

// —— my_almanac：我的黄历（0.32.0，个人档案 + 今日与我 + 亲友避冲） ——

const DESCRIBE_MY_ALMANAC =
  'Personalized almanac ("我的黄历"): save the user\'s own birth info (self) and important people\'s zodiac/birth dates '
  + '(relatives, e.g. 妈妈/合伙人), and check how a day relates to them. '
  + 'action: get (read saved profile), save (update profile; omitted self/relatives keep existing values, clearSelf=true clears self, '
  + 'removeRelativeId deletes one person), day (personal insight for date, default today), range (daily insights over startDate..endDate, max 31 days). '
  + 'Zodiac uses the BaZi LiChun (立春) year-pillar boundary, NOT Chinese New Year. Ten Gods use the same LunarUtil table as bazi_chart. '
  + 'XiYong (喜用五行) is NEVER inferred by the plugin — it is only reported when the user explicitly supplies xiYongWuXing. '
  + 'Output lists verifiable branch relations and Ten God meanings only; never turn them into deterministic good/bad verdicts. '
  + 'For action=day, each person also carries `taiSui`: whether their year branch 值/冲/刑/害/破 the Tai Sui (the year branch, LiChun boundary; '
  + 'the same-branch case is 值太岁 = 本命年). Report the relation and its literal meaning; 安太岁 is a folk custom, not advice — never predict misfortune from it. '
  + 'Profile is stored locally in $DSH_HOME/almanac-profile.json and shared with the desktop card. Pure local computation, no network.'

const PROFILE_SELF_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    birthDate: { type: 'string', required: true },
    birthHour: { type: 'integer' },
    xiYongWuXing: { type: 'string', enum: [...WU_XING_LIST] },
  },
} as const

const PROFILE_RELATIVE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    id: { type: 'string', required: true },
    label: { type: 'string', required: true },
    birthDate: { type: 'string' },
    zodiac: { type: 'string', required: true },
  },
} as const

const RELATION_HIT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    subject: { type: 'string', required: true },
    branch: { type: 'string', required: true },
    relation: { type: 'string', enum: ['六合', '三合', '六冲', '六害', '相刑', '自刑'] },
    tone: { type: 'string', required: true, enum: ['harmony', 'clash', 'neutral'] },
    text: { type: 'string', required: true },
  },
} as const

/** 犯太岁（0.38.0）：可选字段，只在 action=day 出现（range 不带）。 */
const TAI_SUI_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    yearGanZhi: { type: 'string', required: true },
    yearBranch: { type: 'string', required: true },
    taiSuiZodiac: { type: 'string', required: true },
    branch: { type: 'string', required: true },
    relations: { type: 'array', required: true, items: { type: 'string', enum: [...TAI_SUI_RELATIONS] } },
    isFan: { type: 'boolean', required: true },
    note: { type: 'string', required: true },
  },
} as const

const INSIGHT_ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    date: { type: 'string', required: true },
    dayGanZhi: { type: 'string', required: true },
    dayWuXing: {
      type: 'object',
      required: true,
      additionalProperties: false,
      properties: {
        gan: { type: 'string', required: true },
        zhi: { type: 'string', required: true },
      },
    },
    self: {
      type: 'object',
      additionalProperties: false,
      properties: {
        zodiac: { type: 'string', required: true },
        dayMaster: { type: 'string', required: true },
        dayMasterWuXing: { type: 'string', required: true },
        tenGod: { type: 'string', required: true },
        tenGodNote: { type: 'string', required: true },
        yearRelation: RELATION_HIT_SCHEMA,
        dayBranchRelation: RELATION_HIT_SCHEMA,
        xiYongNote: { type: 'string' },
        taiSui: TAI_SUI_SCHEMA,
      },
    },
    relatives: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string', required: true },
          label: { type: 'string', required: true },
          zodiac: { type: 'string', required: true },
          branch: { type: 'string', required: true },
          relation: { type: 'string', enum: ['六合', '三合', '六冲', '六害', '相刑', '自刑'] },
          isChong: { type: 'boolean', required: true },
          note: { type: 'string', required: true },
          taiSui: TAI_SUI_SCHEMA,
        },
      },
    },
    summaryLines: { type: 'array', required: true, items: { type: 'string' } },
    notes: { type: 'array', required: true, items: { type: 'string' } },
  },
} as const

/** 把 computePersonChart 收窄成 selfChart output.schema 声明的字段（防多字段触发 INVALID_TOOL_OUTPUT）。 */
function toSelfChartBrief(self: { birthDate: string; birthHour?: number }) {
  const c = computePersonChart(self)
  return {
    zodiac: c.zodiac,
    yearGanZhi: c.yearGanZhi,
    dayGanZhi: c.dayGanZhi,
    dayMaster: c.dayMaster,
    dayBranch: c.dayBranch,
    timeKnown: c.timeKnown,
  }
}

function buildMyAlmanacTool(toolName: string) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_MY_ALMANAC,
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['get', 'save', 'day', 'range'],
        description: 'get = read profile; save = update profile (merge by default); day = personal insight for one day; range = personal insights for startDate..endDate (max 31 days).',
      },
      self: {
        type: 'object',
        additionalProperties: false,
        description: 'For save: own birth info. Omit to keep current self. birthDate required when there is no existing self.',
        properties: {
          birthDate: { type: 'string', description: 'Gregorian birth date "YYYY-MM-DD" (1920-01-01..2100-12-31).' },
          birthHour: { type: 'integer', description: 'Birth hour 0-23 (clock time). Omit if unknown; year/day pillars do not depend on it except LiChun boundary instants.' },
          xiYongWuXing: { type: 'string', enum: [...WU_XING_LIST], description: 'User-specified favorable element (only when the user states it; never guess it for them).' },
        },
      },
      clearSelf: { type: 'boolean', description: 'For save: set true to clear own birth info.' },
      relatives: {
        type: 'array',
        description: `For save: full replacement list of relatives (max ${MAX_RELATIVES}). Omit to keep current list.`,
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            id: { type: 'string', description: 'Keep existing id when editing an item; omit for new people.' },
            label: { type: 'string', required: true, description: 'Display label, e.g. 妈妈, 合伙人 (1-20 chars).' },
            birthDate: { type: 'string', description: 'Gregorian birth date "YYYY-MM-DD". If given, zodiac is derived via LiChun rule and overrides zodiac field.' },
            zodiac: { type: 'string', enum: [...ZODIAC_LIST], description: 'Zodiac short name (鼠..猪), required when birthDate is omitted.' },
          },
        },
      },
      removeRelativeId: { type: 'string', description: 'For save: delete one relative by id.' },
      date: { type: 'string', description: 'For day: Gregorian date "YYYY-MM-DD" (default today).' },
      startDate: { type: 'string', description: 'For range: start date "YYYY-MM-DD" (required for range).' },
      endDate: { type: 'string', description: 'For range: end date "YYYY-MM-DD" inclusive, within 31 days of startDate (required for range).' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string', required: true, enum: ['get', 'save', 'day', 'range'] },
          ok: { type: 'boolean', required: true },
          message: { type: 'string', required: true },
          profile: {
            type: 'object',
            additionalProperties: false,
            properties: {
              self: PROFILE_SELF_SCHEMA,
              relatives: { type: 'array', required: true, items: PROFILE_RELATIVE_SCHEMA },
            },
          },
          selfChart: {
            type: 'object',
            additionalProperties: false,
            properties: {
              zodiac: { type: 'string', required: true },
              yearGanZhi: { type: 'string', required: true },
              dayGanZhi: { type: 'string', required: true },
              dayMaster: { type: 'string', required: true },
              dayBranch: { type: 'string', required: true },
              timeKnown: { type: 'boolean', required: true },
            },
          },
          day: INSIGHT_ITEM_SCHEMA,
          days: { type: 'array', items: INSIGHT_ITEM_SCHEMA },
          notes: { type: 'array', items: { type: 'string' } },
          disclaimer: { type: 'string' },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderMyAlmanac(value) }],
    },
    execute(args) {
      if (args.action === 'get') {
        const profile = loadProfile()
        const selfChart = profile.self !== undefined ? toSelfChartBrief(profile.self) : undefined
        return Promise.resolve({
          action: 'get' as const,
          ok: true,
          message: profile.self === undefined && profile.relatives.length === 0 ? '尚未保存我的黄历档案' : '已读取我的黄历档案',
          profile,
          ...(selfChart !== undefined ? { selfChart } : {}),
          disclaimer: DISCLAIMER,
        })
      }
      if (args.action === 'save') {
        const current = loadProfile()
        let self = current.self
        if (args.clearSelf === true) self = undefined
        else if (args.self !== undefined) {
          self = {
            ...(args.self.birthDate !== undefined ? { birthDate: args.self.birthDate } : current.self !== undefined ? { birthDate: current.self.birthDate } : {}),
            ...(args.self.birthHour !== undefined ? { birthHour: args.self.birthHour } : self?.birthHour !== undefined ? { birthHour: self.birthHour } : {}),
            ...(args.self.xiYongWuXing !== undefined ? { xiYongWuXing: args.self.xiYongWuXing as (typeof WU_XING_LIST)[number] } : self?.xiYongWuXing !== undefined ? { xiYongWuXing: self.xiYongWuXing } : {}),
          } as typeof self
        }
        let relatives = args.relatives !== undefined
          ? args.relatives.map(item => ({ ...item, ...(item.zodiac !== undefined ? { zodiac: item.zodiac as string } : {}) }))
          : current.relatives.slice()
        if (typeof args.removeRelativeId === 'string' && args.removeRelativeId.trim() !== '') {
          const before = relatives.length
          relatives = relatives.filter(item => item.id !== args.removeRelativeId)
          if (relatives.length === before) {
            return Promise.resolve({ action: 'save' as const, ok: false, message: `未找到 id 为 ${args.removeRelativeId} 的亲友` })
          }
        }
        const candidate: Record<string, unknown> = { relatives }
        if (self !== undefined) candidate.self = self
        // 先用 normalizeProfile 预检一遍，把字段错误以 ok:false + 中文原因返回给模型（方便它自纠）
        const check = normalizeProfile(candidate)
        if (!check.ok) {
          return Promise.resolve({ action: 'save' as const, ok: false, message: check.message })
        }
        const result = updateProfile(check.value)
        if (!result.ok) return Promise.resolve({ action: 'save' as const, ok: false, message: result.message })
        return Promise.resolve({
          action: 'save' as const,
          ok: true,
          message: '已保存我的黄历档案（桌面卡片刷新后同步显示）',
          profile: result.profile,
          ...(result.profile.self !== undefined ? { selfChart: toSelfChartBrief(result.profile.self) } : {}),
          disclaimer: DISCLAIMER,
        })
      }
      if (args.action === 'day') {
        const profile = loadProfile()
        const targetDate = typeof args.date === 'string' && args.date !== '' ? args.date : undefined
        // 日期非法时 resolveSolar 抛错由宿主包装为工具错误（与 almanac_today 一致）；
        // 缺省“今天”取本地 Solar.toYmd()，不用 UTC 的 toISOString（避免早上 8 点前差一天）。
        const targetYmd = resolveSolar(targetDate, 'date').toYmd() as string
        const insight = personalDayInsight(profile, targetYmd)
        const selfChart = profile.self !== undefined ? toSelfChartBrief(profile.self) : undefined
        return Promise.resolve({
          action: 'day' as const,
          ok: true,
          message: `${insight.date} 我的黄历`,
          profile,
          ...(selfChart !== undefined ? { selfChart } : {}),
          day: insight,
          notes: insight.notes,
          disclaimer: DISCLAIMER,
        })
      }
      // action === 'range'
      if (typeof args.startDate !== 'string' || args.startDate === '' || typeof args.endDate !== 'string' || args.endDate === '') {
        return Promise.resolve({ action: 'range' as const, ok: false, message: 'range 需同时提供 startDate 与 endDate（YYYY-MM-DD）' })
      }
      const span = daysBetween(args.startDate, args.endDate) + 1
      if (span < 1) {
        return Promise.resolve({ action: 'range' as const, ok: false, message: 'endDate 不能早于 startDate' })
      }
      if (span > 31) {
        return Promise.resolve({ action: 'range' as const, ok: false, message: `范围最多 31 天（当前 ${span} 天）` })
      }
      const profile = loadProfile()
      const startSolar = resolveSolar(args.startDate, 'startDate')
      const days = []
      for (let i = 0; i < span; i += 1) {
        const s = startSolar.next(i)
        const ymd = `${s.getYear()}-${String(s.getMonth()).padStart(2, '0')}-${String(s.getDay()).padStart(2, '0')}`
        // range 不带犯太岁：整年不变的事实逐日 × 逐亲友重复只会撑大输出（要太岁用 action=day）。
        days.push(personalDayInsight(profile, ymd, { taiSui: false }))
      }
      return Promise.resolve({
        action: 'range' as const,
        ok: true,
        message: `${args.startDate} 至 ${args.endDate} 共 ${span} 天我的黄历`,
        profile,
        days,
        disclaimer: DISCLAIMER,
      })
    },
    presentCall: () => ({ card: 'generic', title: CARD_TITLES.myAlmanac, kind: 'other' }),
  })
}

// —— almanac_pick_plan：大事择日工作台（0.33.0） ——

const DESCRIBE_PICK_PLAN =
  'Big-day picker workbench ("大事择日工作台"): find candidate dates for an important event (搬家/结婚/开业/签约/出行/装修...) '
  + 'with transparent rules: filters out days where the almanac says 忌/不宜 (and by default days not marked 宜 for the event), '
  + 'filters out days whose day branch 六冲 clashes with any participant zodiac (auto-loads self + relatives from the saved my_almanac profile when useProfile=true), '
  + 'optional weekendOnly / preferWeekend / timeWindow (morning 07:00-12:00, afternoon 12:00-18:00) / excludeDates, '
  + 'then scores each remaining day with a published rule set (宜 +30; 黄道 +10 / 黑道 -5; 建除口诀 成开+10 除定执+6 危+3 建满平收闭破-3; '
  + '吉时≥2 +8 / 1 +4 excluding hours clashing participants; preferWeekend +8; 六合/三合 with participants +4 each up to +8) '
  + 'and returns lucky hour windows. Every excluded count and every score factor is reported — no black-box weights. '
  + 'Use almanac_pick_day for a quick simple list; use this tool when the user wants a plan that avoids clashing with family/partners, '
  + 'prefers weekends or time windows, or wants lucky hours. Never claim a date is guaranteed good/bad; let the user decide. '
  + 'Do NOT create calendar events automatically — ask the user to pick a candidate, then call calendar_event. '
  + 'Zodiac uses the BaZi LiChun year-pillar boundary. Pure local computation, no network.'

const PICK_PLAN_FACTOR_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    label: { type: 'string', required: true },
    points: { type: 'integer', required: true },
  },
} as const

const PICK_PLAN_HOUR_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    start: { type: 'string', required: true },
    name: { type: 'string', required: true },
    ganZhi: { type: 'string', required: true },
    label: { type: 'string', required: true },
  },
} as const

const PICK_PLAN_CANDIDATE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    date: { type: 'string', required: true },
    weekday: { type: 'string', required: true },
    lunarText: { type: 'string', required: true },
    dayGanZhi: { type: 'string', required: true },
    zhiXing: { type: 'string', required: true },
    tianShen: { type: 'string', required: true },
    tianShenType: { type: 'string', required: true },
    chongZodiac: { type: 'string', required: true },
    verdict: { type: 'string', required: true, enum: ['宜', '未明确'] },
    score: { type: 'integer', required: true },
    factors: { type: 'array', required: true, items: PICK_PLAN_FACTOR_SCHEMA },
    luckyHours: { type: 'array', required: true, items: PICK_PLAN_HOUR_SCHEMA },
    notes: { type: 'array', required: true, items: { type: 'string' } },
  },
} as const

function buildPickPlanTool(toolName: string) {
  return defineTool({
    name: toolName,
    description: DESCRIBE_PICK_PLAN,
    parameters: {
      event: {
        type: 'string',
        required: true,
        description: 'Activity to plan for. Colloquial Chinese (搬家/搬家入宅/结婚/开业/签约/出行/装修...) or a standard almanac term (移徙/入宅/嫁娶/开市/立券/出行/修造...).',
      },
      startDate: { type: 'string', description: 'Scan start, Gregorian "YYYY-MM-DD" (default today).' },
      endDate: { type: 'string', description: 'Scan end (inclusive), "YYYY-MM-DD". Omit to scan `days` days forward from startDate.' },
      days: { type: 'integer', description: 'Days to scan when endDate is omitted, 1-180, default 60.' },
      participants: {
        type: 'array',
        description: 'Extra participants beyond the saved profile (e.g. a friend without a saved relative entry). Each item needs label + zodiac.',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            label: { type: 'string', required: true, description: 'Display label, e.g. 新郎, 新娘, 合伙人.' },
            zodiac: { type: 'string', required: true, enum: [...ZODIAC_LIST], description: 'Zodiac short name (鼠..猪), LiChun year-pillar convention.' },
          },
        },
      },
      useProfile: { type: 'boolean', description: 'Default true: auto-include self and relatives from the saved my_almanac profile as participants.' },
      includeSelf: { type: 'boolean', description: 'With useProfile=true: include self (default true).' },
      relativeIds: {
        type: 'array',
        description: 'With useProfile=true: only include these relative ids (from my_almanac get). Omit = all saved relatives.',
        items: { type: 'string' },
      },
      avoidClash: { type: 'boolean', description: 'Default true: hard-exclude days whose day branch 六冲 clashes with any participant zodiac.' },
      requireYi: { type: 'boolean', description: 'Default true: only keep days the almanac marks 宜 for the event (未明确 excluded; 忌/不宜 always excluded). Set false to allow 未明确 days.' },
      weekendOnly: { type: 'boolean', description: 'Default false: keep 周六/周日 only.' },
      preferWeekend: { type: 'boolean', description: 'Default false: add +8 to weekend candidates (soft preference).' },
      timeWindow: { type: 'string', enum: ['any', 'morning', 'afternoon'], description: 'Lucky-hour window preference: any (default), morning 07:00-12:00, afternoon 12:00-18:00.' },
      excludeDates: {
        type: 'array',
        description: 'Dates to exclude manually, "YYYY-MM-DD" strings.',
        items: { type: 'string' },
      },
      limit: { type: 'integer', description: 'Max candidates to return, 1-12, default 6.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean', required: true },
          message: { type: 'string', required: true },
          event: { type: 'string', required: true },
          matchedEvent: { type: 'boolean', required: true },
          resolvedTerms: { type: 'array', required: true, items: { type: 'string' } },
          availableTerms: { type: 'array', items: { type: 'string' } },
          rangeStart: { type: 'string', required: true },
          rangeEnd: { type: 'string', required: true },
          totalDays: { type: 'integer', required: true },
          participants: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                label: { type: 'string', required: true },
                branch: { type: 'string', required: true },
              },
            },
          },
          options: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              avoidClash: { type: 'boolean', required: true },
              requireYi: { type: 'boolean', required: true },
              weekendOnly: { type: 'boolean', required: true },
              preferWeekend: { type: 'boolean', required: true },
              timeWindow: { type: 'string', required: true, enum: ['any', 'morning', 'afternoon'] },
              limit: { type: 'integer', required: true },
            },
          },
          excluded: {
            type: 'object',
            required: true,
            additionalProperties: false,
            properties: {
              scanned: { type: 'integer', required: true },
              byEventJi: { type: 'integer', required: true },
              notYi: { type: 'integer', required: true },
              byClash: { type: 'integer', required: true },
              byWeekend: { type: 'integer', required: true },
              manualExcluded: { type: 'integer', required: true },
              kept: { type: 'integer', required: true },
            },
          },
          totalCandidates: { type: 'integer', required: true },
          candidates: { type: 'array', required: true, items: PICK_PLAN_CANDIDATE_SCHEMA },
          scoringNotes: { type: 'array', required: true, items: { type: 'string' } },
          notes: { type: 'array', required: true, items: { type: 'string' } },
          disclaimer: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderPickPlan(value) }],
    },
    execute(args) {
      const profile = args.useProfile !== false ? loadProfile() : { relatives: [] }
      const baseParticipants = args.useProfile !== false
        ? participantsFromProfile(profile, { includeSelf: args.includeSelf, relativeIds: args.relativeIds ?? null })
        : []
      const extraParticipants: { label: string; branch: string }[] = []
      for (const p of args.participants ?? []) {
        const branch = branchOfZodiac(p.zodiac)
        if (branch === undefined) {
          throw new Error(`参与者「${p.label}」的生肖「${p.zodiac}」无效，应为 ${ZODIAC_LIST.join('/')} 之一`)
        }
        extraParticipants.push({ label: p.label, branch })
      }
      const participants = [...baseParticipants, ...extraParticipants]
      const result = planPickDays({
        event: args.event,
        ...(args.startDate !== undefined ? { startDate: args.startDate } : {}),
        ...(args.endDate !== undefined ? { endDate: args.endDate } : {}),
        ...(args.days !== undefined ? { days: args.days } : {}),
        participants,
        ...(args.avoidClash !== undefined ? { avoidClash: args.avoidClash } : {}),
        ...(args.requireYi !== undefined ? { requireYi: args.requireYi } : {}),
        ...(args.weekendOnly !== undefined ? { weekendOnly: args.weekendOnly } : {}),
        ...(args.preferWeekend !== undefined ? { preferWeekend: args.preferWeekend } : {}),
        ...(args.timeWindow !== undefined ? { timeWindow: args.timeWindow } : {}),
        ...(args.excludeDates !== undefined ? { excludeDates: args.excludeDates } : {}),
        ...(args.limit !== undefined ? { limit: args.limit } : {}),
      })
      let message: string
      if (!result.matchedEvent) {
        message = `事项「${result.event}」未匹配黄历词条`
      } else if (result.candidates.length === 0) {
        message = `范围内 ${result.totalDays} 天没有满足全部硬条件的候选`
      } else {
        message = `共扫描 ${result.totalDays} 天，进入打分 ${result.totalCandidates} 天，按透明分值列出前 ${result.candidates.length} 天`
      }
      return Promise.resolve({ ok: true as const, message, ...result })
    },
    presentCall: () => ({ card: 'generic', title: CARD_TITLES.pickPlan, kind: 'other' }),
  })
}

// —— apply：注册入口 ——

/**
 * Cordis 插件主体。由 Loader 在组合挂载时调用。
 * @param ctx - 携带 tools 注册表的 Cordis 上下文。
 * @param config - patch 行里的 config（缺省用默认工具名）。
 */

// —— 卦例库只读查询 / 统计工具（0.42.0）：读服务端 almanac-cases.json，不修改卦例库 ——

const DIVINATION_CASES_NOTE =
  '数据来自用户手动存入的本机卦例库（服务端文件 almanac-cases.json，与桌面卦例库弹层同步），只含输入参数与备注/标签/应验状态，不含盘面重排结果。'
  + '应验(hit)/未应(miss) 为用户主观标注；stats 的 byStatus、byKind 与 totalMatched 基于同一筛选集合。'
  + '算「已出结果的应验占比」可用 hit/(hit+miss) 并说明分母排除了待验(pending)，且样本仅反映用户个人记录，不代表客观预测准确率。'

/** 参数里的日期字符串校验：YYYY-MM-DD 且为真实公历日期。 */
function parseYmdFilter(raw: unknown, label: string): string | undefined {
  if (raw === undefined || raw === '') return undefined
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(`${label} 须为 YYYY-MM-DD，如 2026-01-15`)
  const [y, m, d] = raw.split('-').map(Number)
  const probe = new Date(Date.UTC(y!, m! - 1, d!))
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m! - 1 || probe.getUTCDate() !== d) {
    throw new Error(`${label} 不是有效公历日期：${raw}`)
  }
  return raw
}

/** 导出供单测直接构建并注入临时文件路径（正常 apply 不传 file，读 $DSH_HOME/almanac-cases.json）。 */
export function buildDivinationCasesTool(toolName: string, file?: string) {
  const kindEnum = Object.keys(CASE_KIND_LABELS)
  const bucketSchema = {
    type: 'object' as const,
    additionalProperties: false,
    properties: {
      name: { type: 'string' as const, required: true as const },
      count: { type: 'integer' as const, required: true as const },
    },
  }
  return defineTool({
    name: toolName,
    description:
      'Read-only query and statistics over the user\'s locally saved divination cases (卦例库：六爻/梅花/小六壬/紫微/灵签，用户手动存入并标记 待验/应验/未应/作废，写备注与标签)。'
      + ' Use action="list" (default) to fetch entries, or action="stats" for counts by status/kind/direction/tag on the same matched set. '
      + ' Never invent entries: if totalMatched is 0, say no matching cases were found in local storage. Do not draw deterministic fortune conclusions from user-marked hit/miss counts.',
    parameters: {
      action: { type: 'string', enum: ['list', 'stats'], description: 'list = 返回卦例明细（默认）；stats = 只返回统计分布（cases 为空数组，省 token）' },
      kind: { type: 'string', enum: ['liuyao', 'meihua', 'xiaoliuren', 'ziwei', 'lingqian'], description: '按卦类筛选（可选，不限则省略）' },
      status: { type: 'string', enum: ['pending', 'hit', 'miss', 'void', 'all'], description: '按用户标注的应验状态筛选：pending 待验 / hit 应验 / miss 未应 / void 作废 / all 全部（默认 all）' },
      direction: { type: 'string', description: '按询问方向精确筛选（如 "事业"、"财运"、"感情"，可选）' },
      query: { type: 'string', description: '关键词筛选（匹配卦名 / 所问 / 备注 / 方向 / 标签，可选）' },
      tags: { type: 'array', items: { type: 'string' }, description: '标签筛选，多个标签为「同时包含」(AND)' },
      since: { type: 'string', description: '起始日期 YYYY-MM-DD（含当日，按卦例日期筛选，可选）' },
      until: { type: 'string', description: '截止日期 YYYY-MM-DD（含当日，可选）' },
      limit: { type: 'integer', description: 'list 模式返回明细的最大条数（1–480，默认 50）' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string', required: true, enum: ['list', 'stats'] },
        totalMatched: { type: 'integer', required: true },
        returned: { type: 'integer', required: true },
        truncated: { type: 'boolean', required: true },
        stats: {
          type: 'object',
          required: true,
          additionalProperties: false,
          properties: {
            total: { type: 'integer', required: true },
            byStatus: {
              type: 'object', required: true, additionalProperties: false,
              properties: {
                pending: { type: 'integer', required: true },
                hit: { type: 'integer', required: true },
                miss: { type: 'integer', required: true },
                void: { type: 'integer', required: true },
              },
            },
            byKind: {
              type: 'object', required: true, additionalProperties: false,
              properties: Object.fromEntries(kindEnum.map(k => [k, { type: 'integer' as const, required: true as const }])),
            },
            byDirection: { type: 'array', required: true, items: bucketSchema },
            topTags: { type: 'array', required: true, items: bucketSchema },
          },
        },
        cases: {
          type: 'array',
          required: true,
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              id: { type: 'string', required: true },
              at: { type: 'string', required: true },
              kind: { type: 'string', required: true, enum: ['liuyao', 'meihua', 'xiaoliuren', 'ziwei', 'lingqian'] },
              label: { type: 'string', required: true },
              question: { type: 'string', required: true },
              status: { type: 'string', required: true, enum: ['pending', 'hit', 'miss', 'void'] },
              params: { type: 'object', required: true, additionalProperties: true },
              direction: { type: 'string' },
              note: { type: 'string' },
              tags: { type: 'array', items: { type: 'string' } },
              boardId: { type: 'string' },
            },
          },
        },
          note: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text' as const, text: renderDivinationCases(value as unknown as import('./types.js').DivinationCasesToolResult) }],
    },
    execute(args) {
      const actionRaw = args.action
      if (actionRaw !== undefined && actionRaw !== 'list' && actionRaw !== 'stats') {
        throw new Error(`action 须为 list 或 stats，收到 ${String(actionRaw)}`)
      }
      const action = actionRaw === 'stats' ? 'stats' : 'list'
      const kindRaw: string | undefined = args.kind
      if (kindRaw !== undefined && kindRaw !== '' && !kindEnum.includes(kindRaw)) {
        throw new Error(`kind 须为 ${kindEnum.join('/')}，收到 ${kindRaw}`)
      }
      const statusArg: string | undefined = args.status
      const statusRaw = statusArg === undefined || statusArg === '' || statusArg === 'all' ? 'all' : statusArg
      if (statusRaw !== 'all' && !(CASE_STATUSES as readonly string[]).includes(statusRaw)) {
        throw new Error(`status 须为 pending/hit/miss/void/all，收到 ${String(args.status)}`)
      }
      if (args.tags !== undefined && (!Array.isArray(args.tags) || args.tags.some(t => typeof t !== 'string'))) {
        throw new Error('tags 须为字符串数组')
      }
      const since = parseYmdFilter(args.since, 'since')
      const until = parseYmdFilter(args.until, 'until')
      let limit = 50
      if (args.limit !== undefined) {
        if (!Number.isInteger(args.limit) || (args.limit as number) < 1 || (args.limit as number) > 480) {
          throw new Error(`limit 须为 1–480 的整数，收到 ${String(args.limit)}`)
        }
        limit = args.limit as number
      }
      const all = listStoredCases(file)
      const matched = filterCasesDetailed(all, {
        status: statusRaw as CaseStatus | 'all',
        ...(kindRaw !== undefined && kindRaw !== '' ? { kind: kindRaw as CaseKind } : {}),
        ...(typeof args.direction === 'string' && args.direction.trim() !== '' ? { direction: args.direction } : {}),
        ...(typeof args.query === 'string' && args.query !== '' ? { query: args.query } : {}),
        ...(args.tags !== undefined ? { tags: args.tags as string[] } : {}),
        ...(since !== undefined ? { since } : {}),
        ...(until !== undefined ? { until } : {}),
      })
      const stats = caseStatsOf(matched)
      const shown = action === 'list' ? matched.slice(0, limit) : []
      const value: DivinationCasesToolResult = {
        action,
        totalMatched: matched.length,
        returned: shown.length,
        truncated: action === 'list' && matched.length > limit,
        stats,
        cases: shown,
        note: DIVINATION_CASES_NOTE,
      }
      return Promise.resolve(value)
    },
  })
}

export function apply(ctx: Context, config: AlmanacConfig | undefined): void {
  const names = resolveConfig(config)

  const candidates = [
    buildTodayTool(names.today, names.developerView),
    buildPickTool(names.pickDay),
    buildRangeTool(names.range),
    buildBaziTool(names.bazi),
    buildFortuneTool(names.fortune),
    buildXiaoLiuRenTool(names.liuRen),
    buildGuaTool(names.gua),
    buildCalendarTool(names.calendarEvent),
    buildMyAlmanacTool(names.myAlmanac),
    buildPickPlanTool(names.pickPlan),
    buildDivinationCasesTool(names.cases),
  ]

  // 每个工具独立注册：同名让位（warn 后跳过），注册失败降级（error 后继续），
  // 任何一个的失败都不允许让 entry 激活失败——那会拖死所有会话创建。
  for (const tool of candidates) {
    try {
      if (ctx.tools.get(tool.name) !== undefined) {
        ctx.logger.warn(
          `dsh-almanac: tool "${tool.name}" is already registered by another plugin`
          + ' — standing by (set `toolNames` in this bundle row\'s config to coexist)',
        )
        continue
      }
      ctx.tools.register(tool)
    } catch (error) {
      ctx.logger.error(
        `dsh-almanac: failed to register tool "${tool.name}"`
        + ` — ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }

  // 斜杠命令：软探测注册（服务缺失/名字被占用都只降级，不影响工具）。
  registerCommands(ctx)

  // 日历事件 RPC（0.18.0）：等宿主 connection + webServer 服务就绪后再注册（/almanac-calendar）。
  // 两者缺一不可（Connection 的通用 RPC 通道要挂在 WebServer 路由上）；旧宿主缺服务时回调
  // 不触发，也不影响工具注册；注册失败只告警。
  try {
    const inject = (ctx as unknown as { inject?: (deps: string[], callback: (scoped: Context) => void) => unknown }).inject
    if (typeof inject === 'function') {
      inject.call(ctx, ['connection', 'webServer'], (scoped: Context) => {
        try {
          const connection = (scoped as unknown as { get?: (name: string) => unknown }).get?.('connection') as
            | { rpc?: { handle?: (channel: string, handler: (endpoint: string, payload: unknown) => Promise<unknown>) => unknown } }
            | undefined
          if (connection?.rpc?.handle !== undefined) {
            connection.rpc.handle('/almanac-calendar', createCalendarRpcHandler())
            connection.rpc.handle('/almanac-profile', createProfileRpcHandler())
            connection.rpc.handle('/almanac-cases', createCaseRpcHandler())
            // 心情手账与未来信：只开客户端 RPC，不注册任何模型工具（模型默认读不到）
            connection.rpc.handle('/almanac-journal', createJournalRpcHandler())
          }
        } catch (error) {
          ctx.logger.warn(
            `dsh-almanac: calendar RPC unavailable — ${error instanceof Error ? error.message : String(error)}`,
          )
        }
      })
    }
  } catch (error) {
    ctx.logger.warn(
      `dsh-almanac: calendar RPC unavailable — ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  // 后台提醒调度（0.30.0）：跑在宿主 Node 进程里（窗口关闭到托盘后仍存活），
  // 每 20s 检查日程并弹系统通知；彻底退出应用后宿主结束，不提醒（下次打开按 24h 回看补提醒）。
  if (names.backgroundReminders) {
    try {
      const stop = startReminderScheduler({ logger: ctx.logger })
      const onDispose = (ctx as unknown as { on?: (event: string, listener: () => void) => unknown }).on
      if (typeof onDispose === 'function') {
        try {
          onDispose.call(ctx, 'dispose', stop)
        } catch {
          /* 旧宿主无 dispose 事件：定时器 unref，进程退出即释放 */
        }
      }
    } catch (error) {
      ctx.logger.warn(
        `dsh-almanac: background reminder scheduler unavailable — ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }
}
