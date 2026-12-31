/**
 * 斜杠命令：/huangli /bazi /zeji /lingqian。
 *
 * 关键事实（宿主 packages/interaction/commands 文档）："Parse and execute a
 * known command **without sending it to the model**"——handler 的返回文本直接
 * 进会话展示，模型看不到。所以这里直接调用本插件的计算函数 + render 函数，
 * 零模型 token、零工具调用往返，比让模型转述更快更稳。
 *
 * 注册纪律（照抄 dsh-skill-doctor/src/commands.ts 的成熟模式）：
 * - 软探测 ctx.get('commands', false)，服务缺失时静默跳过（老版本宿主无此服务
 *   也不影响这些工具）；不写进 inject，避免缺服务拖死整个插件加载；
 * - 每条命令独立 try/catch，名字被占用只 warn 那一条；
 * - 命令名必须匹配 /^[a-z][a-z0-9_-]*$/——中文命令名宿主不收，用拼音。
 */
import type { Context } from '@deepseek-ai/cordis'
import { buildAlmanac, buildBazi, pickDays, ZODIAC_LIST, guaPillarsOf, castClockOf } from './lunar-core.js'
import { buildXiaoLiuRen } from './xiao-liu-ren.js'
import { buildMeihua, type MeihuaNumberInput } from './meihua.js'
import { buildLiuyao } from './liuyao.js'
import { fortuneDraw } from './fortune.js'
import { renderAlmanac, renderBazi, renderFortune, renderPick, renderXiaoLiuRen, renderGua } from './render.js'

/** 命令注册表的最小形状；只用到 register。 */
interface CommandRegistry {
  register?: (definition: unknown) => unknown
}

/** handler 收到的最小调用形状；只用到 rawInput。 */
interface CommandInvocationLike {
  rawInput?: unknown
}

// —— 参数解析（导出供单测）——

/** /bazi 参数解析结果；date 为空表示没有可识别的出生日期。 */
export interface ParsedBaziArgs {
  year?: number
  month?: number
  day?: number
  hour?: number
  minute?: number
  calendar?: 'solar' | 'lunar'
  gender?: 'male' | 'female'
  /** 附带流年（0.6.0）：需要性别，否则 buildBazi 会在 notes 里说明。 */
  liuNian?: boolean
  /** 附带流月（0.42.0）：不需要性别。 */
  liuYue?: boolean
}

/**
 * 解析 /bazi 的自由文本。识别：公历日期（1998-08-23 / 1998/8/23 / 1998年8月23日）、
 * 时刻（14:30 / 14点 / 14点半 / 14时30分）、性别（男/女）、农历关键词（农历/lunar）、
 * 流年开关（流年/liunian）。
 * 农历日期不接受"年月日"以外的斜杠式（会与公历歧义），农历闰月写法如 "1998年闰7月2日"。
 */
export function parseBaziArgs(raw: string): ParsedBaziArgs {
  const text = raw.trim()
  const args: ParsedBaziArgs = {}
  if (text.length === 0) return args

  // 历法关键词。
  if (/农历|阴历|lunar/i.test(text)) args.calendar = 'lunar'

  // 性别。
  if (/男|male/i.test(text)) args.gender = 'male'
  else if (/女|female/i.test(text)) args.gender = 'female'

  // 流年开关（0.6.0）。
  if (/流年|liunian/i.test(text)) args.liuNian = true
  // 流月开关（0.42.0，不需要性别）。
  if (/流月|liuyue/i.test(text)) args.liuYue = true

  // 日期：ISO / 斜杠 / 中文年月日；"年"后可带"闰"字（农历闰月，月份转负数）。
  const dateMatch = text.match(
    /(\d{4})[-/年](闰?)(\d{1,2})[-/月](\d{1,2})日?/,
  )
  if (dateMatch !== null) {
    args.year = Number(dateMatch[1])
    const monthNumber = Number(dateMatch[3])
    args.month = dateMatch[2] === '闰' ? -monthNumber : monthNumber
    args.day = Number(dateMatch[4])
  }

  // 时刻：HH:MM / H点[半] / H时M分 / H点半。
  const timeMatch = text.match(/(\d{1,2}):(\d{2})|(\d{1,2})点(?:半|(\d{1,2})分)?|(\d{1,2})时(\d{1,2})分?/)
  if (timeMatch !== null) {
    if (timeMatch[1] !== undefined) {
      args.hour = Number(timeMatch[1])
      args.minute = Number(timeMatch[2])
    } else if (timeMatch[3] !== undefined) {
      args.hour = Number(timeMatch[3])
      args.minute = timeMatch[4] !== undefined ? Number(timeMatch[4]) : (timeMatch[0].includes('半') ? 30 : 0)
    } else {
      args.hour = Number(timeMatch[5])
      args.minute = Number(timeMatch[6] ?? 0)
    }
  }
  return args
}

/** /zeji 参数解析结果；event 为空表示没有事项。 */
export interface ParsedPickArgs {
  event: string
  startDate?: string
  endDate?: string
  zodiac?: string
}

/** 把 YYYY-MM-DD 形态的 token 从文本里摘出来（择日起止日期）。 */
const DATE_TOKEN = /^\d{4}-\d{2}-\d{2}$/
// 生肖 token 正则从 ZODIAC_LIST 派生，避免两处枚举漂移。
const ZODIAC_TOKEN = new RegExp(`^属?(${ZODIAC_LIST.join('|')})$`)

/**
 * 解析 /zeji 参数："搬家"、"搬家 2026-12-01 2026-12-31"、"搬家 属马"。
 * 生肖 token：十二生肖名（"马"）或 "属X" 形态；命中即作为冲煞过滤。
 */
export function parsePickArgs(raw: string): ParsedPickArgs {
  const tokens = raw.trim().split(/\s+/).filter(token => token.length > 0)
  const dates: string[] = []
  let zodiac: string | undefined
  const eventTokens: string[] = []
  for (const token of tokens) {
    if (DATE_TOKEN.test(token)) {
      dates.push(token)
      continue
    }
    const zodiacMatch = token.match(ZODIAC_TOKEN)
    if (zodiacMatch !== null && zodiac === undefined) {
      zodiac = zodiacMatch[1]
      continue
    }
    eventTokens.push(token)
  }
  return {
    event: eventTokens.join(' '),
    ...(dates.length > 0 ? { startDate: dates[0] } : {}),
    ...(dates.length > 1 ? { endDate: dates[1] } : {}),
    ...(zodiac !== undefined ? { zodiac } : {}),
  }
}

// —— 命令定义 ——

interface CommandSpec {
  name: string
  description: string
  hint: string
  run: (rawInput: string) => string
}

/** /liuren 参数解析结果：date 为空 = 今天，hour 为空 = 当前小时。 */
export interface ParsedLiurenArgs {
  date?: string
  hour?: number
}

/**
 * 解析 /liuren 的自由文本。识别公历日期（2026-12-01 / 2026/12/1 / 2026年12月1日）
 * 与时刻（14点 / 14时 / 14:30），两者都可省略。
 */
export function parseLiurenArgs(raw: string): ParsedLiurenArgs {
  const text = raw.trim()
  const args: ParsedLiurenArgs = {}
  if (text.length === 0) return args

  const dateMatch = text.match(/(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})日?/)
  if (dateMatch !== null) {
    const pad = (value: string): string => value.padStart(2, '0')
    args.date = `${dateMatch[1]}-${pad(dateMatch[2])}-${pad(dateMatch[3])}`
  }

  // 时刻：只取小时（小六壬按两小时一个时辰计，分钟不影响落宫）。
  const hourMatch = text.match(/(\d{1,2})\s*[点时]|(\d{1,2}):(\d{2})/)
  if (hourMatch !== null) {
    const hour = Number(hourMatch[1] ?? hourMatch[2])
    if (Number.isInteger(hour) && hour >= 0 && hour <= 23) args.hour = hour
  }
  return args
}

/** 正整数词 → 数值；不是规范十进制正整数（如 "03"、"1.5"、"3a"）返回 undefined。 */
function positiveIntOf(token: string): number | undefined {
  const value = Number(token)
  return Number.isInteger(value) && value >= 1 && String(value) === token ? value : undefined
}

/**
 * 解析梅花报数起卦的命令参数（0.38.0）：形如「报数 3 5」「数 12 7」，末尾可带「加时」
 * （动爻加起卦时刻的时辰数）。首词不是"报数 / 数"返回 null，交给时间起卦的解析；
 * 是报数但两个数不合法时抛错，由命令层转成提示——不能悄悄退回时间起卦。
 */
export function parseMeihuaCastArgs(raw: string): MeihuaNumberInput | null {
  const tokens = raw.trim().split(/[\s,，]+/).filter(Boolean)
  if (tokens.length === 0 || (tokens[0] !== '报数' && tokens[0] !== '数')) return null
  const rest = tokens.slice(1)
  const addHour = rest.includes('加时') || rest.includes('加时辰')
  const nums = rest.filter(token => token !== '加时' && token !== '加时辰').map(positiveIntOf)
  if (nums.length !== 2 || nums[0] === undefined || nums[1] === undefined) {
    throw new Error('报数起卦需要两个正整数，如：/gua 报数 3 5（末尾加「加时」则动爻加时辰数）')
  }
  return { upper: nums[0], lower: nums[1], ...(addHour ? { addHour: true } : {}) }
}

function buildCommands(): CommandSpec[] {
  return [
    {
      name: 'huangli',
      description: '查黄历：今天的宜忌、吉时、冲煞（可带日期，如 /huangli 2026-12-01）',
      hint: '可选日期 YYYY-MM-DD',
      run(rawInput) {
        const date = rawInput.trim() === '' ? undefined : rawInput.trim()
        return renderAlmanac(buildAlmanac(date))
      },
    },
    {
      name: 'bazi',
      description: '排八字：/bazi 1998-08-23 14:30 男（支持 1998年8月23日14点半、农历关键词；末尾加"流年"附十年流年、加"流月"附当年十二流月）',
      hint: '出生日期 [时间] [男/女] [农历] [流年] [流月]',
      run(rawInput) {
        // 解构后窄化：可选字段收窄成 number 再传给 buildBazi。
        const { year, month, day, hour, minute, calendar, gender, liuNian, liuYue } = parseBaziArgs(rawInput)
        if (year === undefined || month === undefined || day === undefined) {
          return [
            '用法：/bazi 出生日期 [时间] [男/女] [农历] [流年] [流月]',
            '例：/bazi 1998-08-23 14:30 男',
            '例：/bazi 1998年8月23日14点半 男',
            '例：/bazi 农历 1998年7月2日 14点 女',
            '例：/bazi 1998-08-23 14:30 男 流年（附未来十年流年干支）',
            '例：/bazi 1998-08-23 14:30 流月（附当年立春起十二流月，无需性别）',
            '没有时辰也能排（时柱按占位计算并标注不可靠），但建议带时间。',
          ].join('\n')
        }
        return renderBazi(buildBazi({
          year, month, day, hour, minute, calendar, gender,
          // 流年必须有性别（挂在大运下）；没有性别时 buildBazi 会在 notes 里说明
          ...(liuNian === true ? { liuNian: true, liuNianFrom: new Date().getFullYear(), liuNianCount: 10 } : {}),
          // 流月不需要性别（按流年干支与十二节交节推算）
          ...(liuYue === true ? { liuYue: true } : {}),
        }))
      },
    },
    {
      name: 'zeji',
      description: '择吉日：/zeji 搬家 属马 2026-12-01 2026-12-31（日期可省，省略时从今天向后找前几个好日子）',
      hint: '事项 [生肖] [起始日 结束日]',
      run(rawInput) {
        const args = parsePickArgs(rawInput)
        if (args.event === '') {
          return [
            '用法：/zeji 事项 [生肖] [起始日 结束日]',
            '例：/zeji 搬家（从今天向后找，返回前 5 个好日子）',
            '例：/zeji 搬家 属马（自动剔除冲马日）',
            '例：/zeji 开业 2027-01-01 2027-01-31（显式范围，最长 62 天）',
          ].join('\n')
        }
        return renderPick(pickDays({
          event: args.event,
          ...(args.startDate !== undefined ? { startDate: args.startDate } : {}),
          ...(args.endDate !== undefined ? { endDate: args.endDate } : {}),
          ...(args.zodiac !== undefined ? { zodiac: args.zodiac } : {}),
        }))
      },
    },
    {
      name: 'lingqian',
      description: '抽观音灵签：/lingqian 事业（所问之事可省）',
      hint: '[所问之事]',
      run(rawInput) {
        const question = rawInput.trim()
        return renderFortune(fortuneDraw('draw', question === '' ? {} : { question }))
      },
    },
    {
      name: 'liuren',
      description: '小六壬起课：/liuren 或 /liuren 2026-12-01 14点（按农历月/日/时三步顺数六神，附推演轨迹）',
      hint: '可选 日期 [小时]',
      run(rawInput) {
        const { date, hour } = parseLiurenArgs(rawInput)
        return renderXiaoLiuRen(buildXiaoLiuRen(date, hour))
      },
    },
    {
      name: 'gua',
      description: '梅花易数起卦：/gua 或 /gua 2026-12-01 14点（时间起卦）；/gua 报数 3 5（报数起卦，末尾加「加时」则动爻加时辰数）',
      hint: '可选 日期 [小时] ｜ 报数 上数 下数 [加时]',
      run(rawInput) {
        // 报数起卦（0.38.0）：首词是"报数/数"就走报数口径
        const cast = parseMeihuaCastArgs(rawInput)
        if (cast !== null) {
          return renderGua({ method: 'meihua', meihua: buildMeihua(undefined, undefined, undefined, cast) })
        }
        // 日期+小时的解析与小六壬同形，直接复用
        const { date, hour } = parseLiurenArgs(rawInput)
        return renderGua({ method: 'meihua', meihua: buildMeihua(date, hour) })
      },
    },
    {
      name: 'liuyao',
      description: '六爻摇卦：/liuyao（程序摇）或 /liuyao 9 7 8 6 7 8（自初爻起，6 老阴 7 少阳 8 少阴 9 老阳）',
      hint: '[六爻数值，空格分隔]',
      run(rawInput) {
        const text = rawInput.trim()
        const values = text === '' ? undefined : text.split(/[\s,，]+/).map(Number)
        // 0.42.0 修复：原先未传 dayGan 会退回默认「甲」起六神；现与工具/面板一致按当前时刻日干起六神并附月建/日辰层
        const p = guaPillarsOf()
        const adjustment = castClockOf(undefined, undefined).adjustment
        return renderGua({ method: 'liuyao', liuyao: buildLiuyao(values, p.dayGan, adjustment, { monthGanZhi: p.monthGanZhi, dayGanZhi: p.dayGanZhi }) })
      },
    },
  ]
}

/** 命令名清单（供测试与文档）。 */
export const COMMAND_NAMES = ['huangli', 'bazi', 'zeji', 'lingqian', 'liuren', 'gua', 'liuyao'] as const

/**
 * 尽力注册斜杠命令。由主入口 apply 里调用。
 * @param ctx - 插件上下文。
 */
export function registerCommands(ctx: Context): void {
  const lookup = (ctx as unknown as { get?: (name: string, strict?: boolean) => unknown }).get
  let registry: CommandRegistry | undefined
  try {
    registry = typeof lookup === 'function'
      ? lookup.call(ctx, 'commands', false) as CommandRegistry | undefined
      : undefined
  } catch {
    registry = undefined
  }
  if (registry === undefined || typeof registry.register !== 'function') {
    // 不当错误：老版本宿主可能没有命令服务，插件其余部分照常工作。
    ctx.logger.info('dsh-almanac: command service not available — slash commands skipped')
    return
  }

  for (const spec of buildCommands()) {
    try {
      registry.register({
        name: spec.name,
        description: spec.description,
        input: { hint: spec.hint },
        handler: async (invocation: CommandInvocationLike) => {
          const input = typeof invocation.rawInput === 'string' ? invocation.rawInput : ''
          try {
            return { kind: 'success', text: spec.run(input) }
          } catch (error) {
            return { kind: 'error', text: `/${spec.name} 执行失败：${error instanceof Error ? error.message : String(error)}` }
          }
        },
      })
    } catch (error) {
      // 名字被占用等：跳过这一条，不影响其他命令与工具。
      ctx.logger.warn(`dsh-almanac: cannot register /${spec.name} — ${error instanceof Error ? error.message : String(error)}`)
    }
  }
}
