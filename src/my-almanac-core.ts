/**
 * 「我的黄历」纯逻辑层（0.32.0）：个人档案校验、本人八字摘要、
 * 某日干支与本人/亲友的关系计算。
 *
 * 设计原则（与 compatibility.ts / ziwei-compare.ts 一致）：
 * 1. 只列可核对的传统关系事实（地支冲/合/刑/害、天干十神、五行分布），
 *    不替用户断“今天吉还是凶”。
 * 2. 生肖（年支）按**八字立春换年**口径，不按春节换年——1 月底/2 月初出生的人
 *    生肖极易被大众算法算错，这里统一用 buildBazi 的年柱，并在文案里写明。
 * 3. 喜用神各流派判定差异极大，插件**不自动断喜用神**；用户若已有认定的喜用五行，
 *    可手动填写 `xiYongWuXing`，本模块只做“今日干支本气是否含该五行”的事实核对。
 *
 * 本文件为纯函数（无文件系统/网络副作用），服务端（RPC 与 my_almanac 工具）与
 * 浏览器客户端（日卡/月历/「与我」页）共用同一套计算。
 */
import lunarPkg from 'lunar-javascript'
import { buildBazi, resolveSolar } from './lunar-core.js'
import { EARTH_BRANCHES, TAI_SUI_NOTES, branchOfGanZhi, branchRelation, taiSuiRelations, type BranchRelation, type TaiSuiRelation } from './ganzhi-utils.js'

const { LunarUtil } = lunarPkg as { LunarUtil: { SHI_SHEN: Record<string, string> } }

/** 五行合法取值。 */
export const WU_XING_LIST = ['木', '火', '土', '金', '水'] as const
export type WuXing = (typeof WU_XING_LIST)[number]

/** 亲友人数上限（避免月历逐格计算与模型上下文膨胀）。 */
export const MAX_RELATIVES = 12

/** 出生日期允许范围：避开 lunar-javascript 1900 年节气底表边界。 */
const BIRTH_MIN = '1920-01-01'
const BIRTH_MAX = '2100-12-31'

/** 十二生肖短名 ↔ 地支下标（与 lunar.getYearShengXiao() 返回短名一致）。 */
const ZODIAC_TO_BRANCH: Readonly<Record<string, string>> = {
  鼠: '子', 牛: '丑', 虎: '寅', 兔: '卯', 龙: '辰', 蛇: '巳',
  马: '午', 羊: '未', 猴: '申', 鸡: '酉', 狗: '戌', 猪: '亥',
}

/**
 * 十神传统象征（中性、不评价吉凶）。
 * 十神由「日主天干」与「另一天干」的生克与阴阳关系决定，直接查 lunar-javascript
 * 的 LunarUtil.SHI_SHEN 表（key = 日主天干 + 目标天干），与 buildBazi 完全同源。
 */
export const TEN_GOD_NOTES: Readonly<Record<string, string>> = {
  比肩: '同辈、自主与并肩协作',
  劫财: '同辈竞争、资源分配与行动力',
  食神: '表达、作品产出与日常滋养',
  伤官: '创意表现、突破常规与表达欲',
  偏财: '流动财务、外部机会与资源',
  正财: '稳定收入、实务经营与责任',
  七杀: '压力挑战、竞争与果断决断',
  正官: '规则、职责、名分与秩序',
  偏印: '偏门思考、独立钻研与灵感',
  正印: '学习文书、庇护支持与贵人',
}

/** 本人在档案里存的原始输入（只存输入，派生结果每次重算）。 */
export interface MySelfInput {
  /** 公历出生日期 YYYY-MM-DD */
  birthDate: string
  /** 出生小时（0-23，钟表时间；可不填，不填则时柱不可靠） */
  birthHour?: number
  /** 用户自填的喜用五行（可选；插件不自动断喜用） */
  xiYongWuXing?: WuXing
}

/** 亲友条目在文件里的存储形状（zodiac 为按立春年柱确定后的生肖，防止手选填错）。 */
export interface MyRelative {
  id: string
  label: string
  birthDate?: string
  zodiac: string
}

/** 档案文件里保存的完整形状。 */
export interface MyProfile {
  self?: MySelfInput
  relatives: MyRelative[]
}

/** 计算出来的本人命盘摘要（派生值，不落盘）。 */
export interface PersonChartBrief {
  zodiac: string
  yearBranch: string
  yearGanZhi: string
  dayGanZhi: string
  dayMaster: string
  dayBranch: string
  dayWuXing: string
  /** 时柱是否按真实出生小时排出（未填 birthHour 时为 false） */
  timeKnown: boolean
}

export type NormalizeProfileResult =
  | { ok: true; value: MyProfile }
  | { ok: false; message: string }

/** 生肖名 → 地支；未知生肖返回 undefined。 */
export function branchOfZodiac(zodiac: string): string | undefined {
  return ZODIAC_TO_BRANCH[zodiac]
}

/** 地支 → 生肖短名（用于把日支翻成“今日冲X”的生肖说法）。 */
export function zodiacOfBranch(branch: string): string {
  const index = EARTH_BRANCHES.indexOf(branch as (typeof EARTH_BRANCHES)[number])
  const names = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']
  return index >= 0 ? names[index]! : ''
}

/** 严格校验公历出生日期（格式 + 真实存在性 + 支持范围）。 */
function validateBirthDate(raw: unknown, label: string): { ok: true; value: string } | { ok: false; message: string } {
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return { ok: false, message: `${label}需为公历日期 YYYY-MM-DD（如 1990-06-15）` }
  }
  if (raw < BIRTH_MIN || raw > BIRTH_MAX) {
    return { ok: false, message: `${label}需在 ${BIRTH_MIN} 至 ${BIRTH_MAX} 之间，当前为 ${raw}` }
  }
  try {
    resolveSolar(raw, label)
  } catch {
    return { ok: false, message: `${label}不是有效的公历日期：${raw}` }
  }
  return { ok: true, value: raw }
}

/** 由公历出生日期推八字年柱生肖（立春换年口径；hour 只影响立春交节当天的临界时刻）。 */
function zodiacFromBirthDate(birthDate: string, hour?: number): string {
  const [year, month, day] = birthDate.split('-').map(Number)
  const chart = buildBazi({ year: year!, month: month!, day: day!, ...(hour !== undefined ? { hour } : {}) })
  return chart.shengXiao
}

/** 本人四柱摘要的小缓存（key = 出生日期 + 小时）：月历一次算 42 格时不重复排盘。 */
const personChartCache = new Map<string, PersonChartBrief>()

/** 用与 buildBazi 一致的八字口径计算本人四柱摘要（yearBranch 与 dayMaster 不受缺时辰影响）。 */
export function computePersonChart(self: MySelfInput): PersonChartBrief {
  const cacheKey = `${self.birthDate}|${self.birthHour ?? ''}`
  const hit = personChartCache.get(cacheKey)
  if (hit !== undefined) return hit
  const [year, month, day] = self.birthDate.split('-').map(Number)
  const chart = buildBazi({
    year: year!,
    month: month!,
    day: day!,
    ...(self.birthHour !== undefined ? { hour: self.birthHour } : {}),
  })
  const yearGanZhi = chart.pillars.year
  const dayGanZhi = chart.pillars.day
  const brief: PersonChartBrief = {
    zodiac: chart.shengXiao,
    yearBranch: branchOfGanZhi(yearGanZhi),
    yearGanZhi,
    dayGanZhi,
    dayMaster: dayGanZhi.slice(0, 1),
    dayBranch: branchOfGanZhi(dayGanZhi),
    dayWuXing: chart.wuXing.day,
    timeKnown: chart.timeKnown,
  }
  if (personChartCache.size >= 64) personChartCache.clear()
  personChartCache.set(cacheKey, brief)
  return brief
}

/**
 * 校验并归一化档案输入（客户端整体保存、服务端 RPC 与 my_almanac 工具共用）。
 *
 * @param input 外部输入（要求对象）
 * @param makeId 可选的新亲友 id 生成器（缺省用随机后缀；测试可注入固定函数）
 */
export function normalizeProfile(
  input: unknown,
  makeId: () => string = () => Math.random().toString(36).slice(2, 10),
): NormalizeProfileResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, message: '档案需为对象（{ self?, relatives? }）' }
  }
  const record = input as Record<string, unknown>
  const result: MyProfile = { relatives: [] }

  // —— 本人 self：允许传 null/undefined 表示清除本人档案 ——
  if (record.self !== undefined && record.self !== null) {
    const s = record.self
    if (typeof s !== 'object' || Array.isArray(s)) {
      return { ok: false, message: 'self 需为对象（{ birthDate, birthHour?, xiYongWuXing? }）' }
    }
    const sr = s as Record<string, unknown>
    const birth = validateBirthDate(sr.birthDate, '本人出生日期')
    if (!birth.ok) return birth
    let birthHour: number | undefined
    if (sr.birthHour !== undefined && sr.birthHour !== null && sr.birthHour !== '') {
      const h = Number(sr.birthHour)
      if (!Number.isInteger(h) || h < 0 || h > 23) {
        return { ok: false, message: '出生时辰小时需为 0-23 的整数（不填表示时辰未知）' }
      }
      birthHour = h
    }
    let xiYong: WuXing | undefined
    if (sr.xiYongWuXing !== undefined && sr.xiYongWuXing !== null && sr.xiYongWuXing !== '') {
      if (typeof sr.xiYongWuXing !== 'string' || !(WU_XING_LIST as readonly string[]).includes(sr.xiYongWuXing)) {
        return { ok: false, message: `喜用五行需为 ${WU_XING_LIST.join('/')} 之一` }
      }
      xiYong = sr.xiYongWuXing as WuXing
    }
    result.self = {
      birthDate: birth.value,
      ...(birthHour !== undefined ? { birthHour } : {}),
      ...(xiYong !== undefined ? { xiYongWuXing: xiYong } : {}),
    }
  }

  // —— 亲友列表 ——
  const rawList = record.relatives === undefined ? [] : record.relatives
  if (!Array.isArray(rawList)) {
    return { ok: false, message: 'relatives 需为数组' }
  }
  if (rawList.length > MAX_RELATIVES) {
    return { ok: false, message: `亲友最多保存 ${MAX_RELATIVES} 人（当前 ${rawList.length} 人）` }
  }
  const usedIds = new Set<string>()
  for (let i = 0; i < rawList.length; i += 1) {
    const item = rawList[i]
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return { ok: false, message: `第 ${i + 1} 位亲友需为对象` }
    }
    const r = item as Record<string, unknown>
    const label = typeof r.label === 'string' ? r.label.trim() : ''
    if (label === '' || label.length > 20) {
      return { ok: false, message: `第 ${i + 1} 位亲友的称呼需为 1-20 个字（如「妈妈」「合伙人」）` }
    }
    let birthDate: string | undefined
    let zodiac: string | undefined
    if (r.birthDate !== undefined && r.birthDate !== null && r.birthDate !== '') {
      const bd = validateBirthDate(r.birthDate, `「${label}」出生日期`)
      if (!bd.ok) return bd
      birthDate = bd.value
      // 给了出生日期就以立春年柱推生肖为准（手填 zodiac 与推算不一致时不采用手填）
      zodiac = zodiacFromBirthDate(birthDate)
    } else {
      const z = typeof r.zodiac === 'string' ? r.zodiac.trim() : ''
      if (branchOfZodiac(z) === undefined) {
        return { ok: false, message: `「${label}」未填出生日期时，需选择生肖（${Object.keys(ZODIAC_TO_BRANCH).join('/')}）` }
      }
      zodiac = z
    }
    let id = typeof r.id === 'string' && r.id.trim() !== '' ? r.id.trim().slice(0, 40) : makeId()
    while (usedIds.has(id)) id = `${id}-${i}`
    usedIds.add(id)
    result.relatives.push({
      id,
      label,
      ...(birthDate !== undefined ? { birthDate } : {}),
      zodiac: zodiac!,
    })
  }
  return { ok: true, value: result }
}

// —— 某日与个人的关系计算 ——

/** 一条地支关系说明（tone 只供 UI 配色分组，不代表吉凶判断）。 */
export interface RelationItem {
  /** 关系对象，如「本人年支（午/马）」「妈妈（卯/兔）」 */
  subject: string
  /** 对方地支 */
  branch: string
  /** 与今日日支的关系（无冲无合为 undefined） */
  relation?: BranchRelation
  tone: 'harmony' | 'clash' | 'neutral'
  text: string
}

function toneOfRelation(relation: BranchRelation | undefined): RelationItem['tone'] {
  if (relation === '六合' || relation === '三合') return 'harmony'
  if (relation !== undefined) return 'clash'
  return 'neutral'
}

function relationText(subject: string, branch: string, relation: BranchRelation | undefined): string {
  if (relation === undefined) return `${subject}（${branch}）：与今日日支无特殊冲合`
  if (relation === '六冲') return `${subject}（${branch}）：今日日支与之六冲`
  return `${subject}（${branch}）：与今日日支为${relation}`
}

export interface PersonalDayInsight {
  date: string
  dayGanZhi: string
  /** 今日天干、地支各自的五行，如 { gan: '水', zhi: '金' } */
  dayWuXing: { gan: string; zhi: string }
  self?: {
    zodiac: string
    dayMaster: string
    dayMasterWuXing: string
    tenGod: string
    tenGodNote: string
    yearRelation: RelationItem
    dayBranchRelation: RelationItem
    xiYongNote?: string
    /** 犯太岁（0.38.0）：range 查询不带，避免 31 天 × 12 亲友的重复输出 */
    taiSui?: TaiSuiInfo
  }
  relatives: {
    id: string
    label: string
    zodiac: string
    branch: string
    relation?: BranchRelation
    /** 今日日支是否与 TA 生肖六冲 */
    isChong: boolean
    note: string
    taiSui?: TaiSuiInfo
  }[]
  /** 日卡精简摘要（2-4 行短句） */
  summaryLines: string[]
  notes: string[]
}

/**
 * 犯太岁（0.38.0）：本命年支与「该日所在流年」地支（太岁）的关系。
 * 流年干支取 lunar-javascript 的年柱口径（立春换年），与本人生肖口径同源。
 * 只列传统说法（值/冲/刑/害/破），不判断吉凶；「安太岁」是民俗，不是建议。
 */
export interface TaiSuiInfo {
  /** 该日所在流年干支，如 "丙午" */
  yearGanZhi: string
  /** 流年地支（太岁所在支） */
  yearBranch: string
  /** 太岁生肖，如 "马" */
  taiSuiZodiac: string
  /** 本命年支（本人年柱地支 / 亲友生肖） */
  branch: string
  /** 命中的犯太岁类型；空数组 = 不犯 */
  relations: TaiSuiRelation[]
  isFan: boolean
  note: string
}

/** 算某个年支在某流年的犯太岁关系。 */
export function taiSuiOf(branch: string, yearGanZhi: string): TaiSuiInfo {
  const yearBranch = branchOfGanZhi(yearGanZhi)
  const relations = taiSuiRelations(branch, yearBranch)
  const who = `年支${branch}（${zodiacOfBranch(branch)}）对流年${yearGanZhi}（${zodiacOfBranch(yearBranch)}）`
  return {
    yearGanZhi,
    yearBranch,
    taiSuiZodiac: zodiacOfBranch(yearBranch),
    branch,
    relations,
    isFan: relations.length > 0,
    note: relations.length === 0
      ? `${who}：无值/冲/刑/害/破关系，不犯太岁`
      : `${who}：${relations.join('、')}（${relations.map(item => TAI_SUI_NOTES[item]).join('；')}）`,
  }
}

/** personalDayInsight 的可选行为开关。 */
export interface PersonalDayInsightOptions {
  /**
   * 是否附带犯太岁信息（默认 true）。range 查询传 false：
   * 太岁是整年不变的事实，逐日 × 逐亲友重复会让输出膨胀。
   */
  taiSui?: boolean
}

/** 天干 → 五行（甲乙木、丙丁火、戊己土、庚辛金、壬癸水）。 */
const STEM_WU_XING: Readonly<Record<string, string>> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}
/** 地支 → 五行（本气）。 */
const BRANCH_WU_XING: Readonly<Record<string, string>> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}

/** 日干支字符串（如 "癸酉"）→ { gan, zhi } 五行。 */
export function dayWuXingPair(dayGanZhi: string): { gan: string; zhi: string } {
  const gan = dayGanZhi.slice(0, 1)
  const zhi = branchOfGanZhi(dayGanZhi)
  return { gan: STEM_WU_XING[gan] ?? '', zhi: BRANCH_WU_XING[zhi] ?? '' }
}

/**
 * 计算某日对「我的档案」的个人解读。
 *
 * 性能说明：本人四柱只用缓存的 chart 参数（WeakMap 按 profile 对象引用缓存），
 * 切日期时不会重复排八字，只取当日干支做一次十神与地支关系查表，毫秒级完成。
 */
export function personalDayInsight(
  profile: MyProfile,
  date: string,
  options?: PersonalDayInsightOptions,
): PersonalDayInsight {
  const solar = resolveSolar(date, 'date')
  const lunar = solar.getLunar()
  const dayGanZhi = lunar.getDayInGanZhi() as string
  const dayGan = dayGanZhi.slice(0, 1)
  const dayBranch = branchOfGanZhi(dayGanZhi)
  const ymd = `${solar.getYear()}-${String(solar.getMonth()).padStart(2, '0')}-${String(solar.getDay()).padStart(2, '0')}`
  // 犯太岁（0.38.0）：流年干支按年柱口径（立春换年）；range 查询关掉。
  const includeTaiSui = options?.taiSui !== false
  const yearGanZhi = includeTaiSui ? (lunar.getYearInGanZhi() as string) : ''

  const notes: string[] = [
    '关系均按八字立春口径与传统地支/十神规则列出，只描述传统说法，不判断吉凶。',
  ]
  const summaryLines: string[] = []
  const out: PersonalDayInsight = {
    date: ymd,
    dayGanZhi,
    dayWuXing: dayWuXingPair(dayGanZhi),
    relatives: [],
    summaryLines,
    notes,
  }

  if (profile.self !== undefined) {
    const chart = computePersonChart(profile.self)
    const tenGod = LunarUtil.SHI_SHEN[`${chart.dayMaster}${dayGan}`] ?? ''
    const yearRel = branchRelation(dayBranch, chart.yearBranch)
    const dayRel = branchRelation(dayBranch, chart.dayBranch)
    const yearItem: RelationItem = {
      subject: `本人年支（${chart.yearBranch}·肖${chart.zodiac}）`,
      branch: chart.yearBranch,
      ...(yearRel !== undefined ? { relation: yearRel } : {}),
      tone: toneOfRelation(yearRel),
      text: relationText(`本人年支（${chart.yearBranch}·肖${chart.zodiac}）`, chart.yearBranch, yearRel),
    }
    const dayItem: RelationItem = {
      subject: `本人日支（${chart.dayBranch}）`,
      branch: chart.dayBranch,
      ...(dayRel !== undefined ? { relation: dayRel } : {}),
      tone: toneOfRelation(dayRel),
      text: relationText(`本人日支（${chart.dayBranch}）`, chart.dayBranch, dayRel),
    }

    let xiYongNote: string | undefined
    if (profile.self.xiYongWuXing !== undefined) {
      const pair = out.dayWuXing
      const present = pair.gan === profile.self.xiYongWuXing || pair.zhi === profile.self.xiYongWuXing
      xiYongNote = present
        ? `今日干支本气五行（${pair.gan}、${pair.zhi}）含你自填的喜用五行「${profile.self.xiYongWuXing}」`
        : `今日干支本气五行（${pair.gan}、${pair.zhi}）未出现你自填的喜用五行「${profile.self.xiYongWuXing}」（未计藏干与旺衰）`
    }

    out.self = {
      zodiac: chart.zodiac,
      dayMaster: chart.dayMaster,
      dayMasterWuXing: chart.dayWuXing.slice(0, 1),
      tenGod,
      tenGodNote: TEN_GOD_NOTES[tenGod] ?? '',
      yearRelation: yearItem,
      dayBranchRelation: dayItem,
      ...(xiYongNote !== undefined ? { xiYongNote } : {}),
      ...(includeTaiSui ? { taiSui: taiSuiOf(chart.yearBranch, yearGanZhi) } : {}),
    }

    // 日卡第一行：十神 + 本人年支主关系
    const yearShort = yearRel !== undefined ? `与你生肖（${chart.zodiac}）${yearRel}` : `与你生肖（${chart.zodiac}）无特殊冲合`
    summaryLines.push(`${tenGod !== '' ? `今日为「${tenGod}」日（${out.self.tenGodNote.split('、')[0]}）· ` : ''}${yearShort}`)
    if (dayRel !== undefined) {
      summaryLines.push(`与你日支（${chart.dayBranch}）为${dayRel}${dayRel === '六冲' ? '（传统上重日支逢冲）' : ''}`)
    } else if (xiYongNote !== undefined) {
      summaryLines.push(xiYongNote)
    }
  }

  for (const rel of profile.relatives) {
    const branch = branchOfZodiac(rel.zodiac) ?? ''
    const relation = branchRelation(dayBranch, branch)
    const isChong = relation === '六冲'
    const note = isChong
      ? `今日（${dayBranch}日）冲「${rel.label}」生肖（${rel.zodiac}·${branch}）`
      : relation !== undefined
        ? `今日与「${rel.label}」生肖为${relation}`
        : `今日与「${rel.label}」生肖无特殊冲合`
    out.relatives.push({
      id: rel.id,
      label: rel.label,
      zodiac: rel.zodiac,
      branch,
      ...(relation !== undefined ? { relation } : {}),
      isChong,
      note,
      ...(includeTaiSui && branch !== '' ? { taiSui: taiSuiOf(branch, yearGanZhi) } : {}),
    })
  }

  if (includeTaiSui && (profile.self !== undefined || profile.relatives.length > 0)) {
    notes.push('犯太岁按流年地支（立春换年）与本命年支的值/冲/刑/害/破关系列出；自刑按经典定义只认同支（即值太岁），'
      + '部分历书把辰午酉亥互见也记作刑太岁，口径不同。只描述传统说法，不判断吉凶；「安太岁」是民间习俗。')
  }

  const clashed = out.relatives.filter(item => item.isChong)
  if (clashed.length > 0) {
    summaryLines.push(`今日冲亲友：${clashed.map(item => `${item.label}（肖${item.zodiac}）`).join('、')}`)
  } else if (out.relatives.length > 0) {
    summaryLines.push('今日无亲友生肖逢冲')
  }
  if (profile.self === undefined) {
    notes.push('尚未填写本人出生日期：只显示亲友避冲；填本人出生日期后可看今日十神与本人年支/日支关系。')
  } else if (profile.self.birthHour === undefined) {
    notes.push('未填本人出生小时：年柱生肖与日柱不受影响；若生于立春交节当日临界时刻，年柱需另核时刻。')
  }
  if (profile.self?.xiYongWuXing !== undefined) {
    notes.push('喜用五行为你手动填写（喜用神各流派判定不一，插件不自动断定）；未填喜用则只列十神与地支关系。')
  }
  return out
}

/**
 * 月历格子用的轻量标记：只看本人是否逢六冲/六合/三合（避免月历格塞长文字）。
 * 返回 '冲我' | '合我' | null；未填本人出生日期返回 null。
 */
export function monthPersonalMark(profile: MyProfile, date: string, cachedDayBranch?: string): '冲我' | '合我' | null {
  if (profile.self === undefined) return null
  try {
    const chart = computePersonChart(profile.self)
    const dayBranch = cachedDayBranch ?? (resolveSolar(date, 'date').getLunar().getDayZhi() as string)
    const relation = branchRelation(dayBranch, chart.yearBranch)
    if (relation === '六冲') return '冲我'
    if (relation === '六合' || relation === '三合') return '合我'
    return null
  } catch {
    return null
  }
}

/**
 * 给定一组候选日期与参与者（含本人与指定亲友/生肖），找出某日冲哪些参与者。
 * 供 0.33.0 大事择日工作台直接复用；本版本先在 range 查询与测试中可用。
 */
export function clashTargetsForDay(
  dayGanZhi: string,
  participants: readonly { label: string; branch: string }[],
): string[] {
  const dayBranch = branchOfGanZhi(dayGanZhi)
  const hits: string[] = []
  for (const p of participants) {
    if (branchRelation(dayBranch, p.branch) === '六冲') hits.push(p.label)
  }
  return hits
}
