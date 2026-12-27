/**
 * 紫微斗数排盘（0.6.0）。
 *
 * 实现范围（刻意收窄，理由见下）：
 *   定命宫/身宫、五行局、十二宫、十四主星（含庙旺利陷）、四化，
 *   以及左辅右弼、文昌文曲、天魁天钺、禄存、擎羊、陀罗、火星、铃星、地空、地劫、天马。
 *
 * 庙旺利陷（0.40.0）：只标十四主星；表取自 iztro 2.7.1（MIT）STARS_INFO 亮度表（全书派口径），
 * 按地支子起每星 12 字（庙/旺/得/利/平/不/陷）。辅煞星各派差异大，不标。
 *
 * **未实现**：大限流年、格局判断。这些不是"来不及"，是"没有可靠底本就不给"——
 * 一个看起来完整但错了几颗星的盘，比一个明确标注缺项的盘更糟。
 *
 * 排盘规则采用通行本（安命宫"寅起正月顺数、子时逆数"；紫微定位用"局数除日取商余、
 * 余偶顺行余奇逆行"的公式法，已与水二局/木三局的传统表逐项核对一致）。
 */
import type { ZiweiChart, ZiweiFeiHua, ZiweiLiuNian, ZiweiPalace, ZiweiStar, ZiweiXiaoXian } from './types.js'

/** 十二宫名（从命宫起，逆时针排）。 */
const PALACES = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母'] as const

/** 十二地支（下标 0 = 子）。 */
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

/** 十天干。 */
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const

/** 纳音五行 → 五行局（局数）。 */
const JU_BY_ELEMENT: Readonly<Record<string, number>> = {
  水: 2, 木: 3, 金: 4, 土: 5, 火: 6,
}

/** 局数 → 局名。 */
const JU_NAMES: Readonly<Record<number, string>> = {
  2: '水二局', 3: '木三局', 4: '金四局', 5: '土五局', 6: '火六局',
}

/** 五虎遁：年干 → 寅宫天干。 */
const YIN_STEM_BY_YEAR: Readonly<Record<string, string>> = {
  甲: '丙', 己: '丙',
  乙: '戊', 庚: '戊',
  丙: '庚', 辛: '庚',
  丁: '壬', 壬: '壬',
  戊: '甲', 癸: '甲',
}

/** 天魁、天钺（按年干）。 */
const KUI_YUE: Readonly<Record<string, readonly [string, string]>> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  辛: ['午', '寅'],
  壬: ['卯', '巳'], 癸: ['卯', '巳'],
}

/** 禄存（按年干）。 */
const LU_CUN: Readonly<Record<string, string>> = {
  甲: '寅', 乙: '卯', 丙: '巳', 戊: '巳',
  丁: '午', 己: '午', 庚: '申', 辛: '酉',
  壬: '亥', 癸: '子',
}

/**
 * 火星、铃星起宫（按年支三合局，起子时后顺数到生时）。
 *
 * 诀：申子辰人寅戌扬，寅午戌人丑卯方，巳酉丑人卯戌位，亥卯未人酉戌房。
 * 值 = [火星起宫, 铃星起宫]。
 */
const HUO_LING_START: Readonly<Record<string, readonly [string, string]>> = {
  申: ['寅', '戌'], 子: ['寅', '戌'], 辰: ['寅', '戌'],
  寅: ['丑', '卯'], 午: ['丑', '卯'], 戌: ['丑', '卯'],
  巳: ['卯', '戌'], 酉: ['卯', '戌'], 丑: ['卯', '戌'],
  亥: ['酉', '戌'], 卯: ['酉', '戌'], 未: ['酉', '戌'],
}

/** 天马：取年支三合局的驿马位（寅午戌马在申，申子辰马在寅，巳酉丑马在亥，亥卯未马在巳）。 */
const TIAN_MA: Readonly<Record<string, string>> = {
  寅: '申', 午: '申', 戌: '申',
  申: '寅', 子: '寅', 辰: '寅',
  巳: '亥', 酉: '亥', 丑: '亥',
  亥: '巳', 卯: '巳', 未: '巳',
}

/**
 * 十四主星庙旺利陷（0.40.0）。
 *
 * 每个字符串 12 字，按 BRANCHES 顺序（子丑寅卯辰巳午未申酉戌亥）：庙 / 旺 / 得 / 利 / 平 / 不 / 陷。
 * 底本：iztro 2.7.1（MIT）data.STARS_INFO 的 brightness 表（原文按寅起，此处已转为子起）；
 * 只标十四主星——辅煞星各派差异大（iztro 自身也只给部分辅星亮度），不标。
 */
const BRIGHTNESS: Readonly<Record<string, string>> = {
  紫微: '平庙旺旺得旺庙庙旺旺得旺',
  天机: '庙陷得旺利平庙陷得旺利平',
  太阳: '陷不旺庙旺旺旺得得平不陷',
  武曲: '旺庙得利庙平旺庙得利庙平',
  天同: '旺不利平平庙陷不旺平平庙',
  廉贞: '平利庙平利陷平利庙平利陷',
  天府: '庙庙庙得庙得旺庙得旺庙得',
  太阴: '庙庙旺陷陷陷不不利旺旺庙',
  贪狼: '旺庙平利庙陷旺庙平利庙陷',
  巨门: '旺不庙庙陷旺旺不庙庙陷旺',
  天相: '庙庙庙陷得得庙得庙陷得得',
  天梁: '庙旺庙庙庙陷庙旺陷得庙陷',
  七杀: '旺庙庙旺庙平旺庙庙旺庙平',
  破军: '庙旺得陷旺平庙旺得陷旺平',
}

/**
 * 四层十二神（0.40.0）：长生、博士、将前、岁前。
 *
 * 各表按「起宫顺序顺行排列」12 名，宫位落神 = 表[(宫下标 - 起宫下标) * 方向 mod 12]，
 * 方向：阳男阴女顺行（+1）、阴男阳女逆行（-1）——只影响长生、博士；将前、岁前一律顺行。
 * 起宫（已与 iztro 2.7.1 逐宫对拍）：
 *   长生：水二局 / 土五局在申，木三局在亥，金四局在巳，火六局在寅；
 *   博士：禄存所在宫（年干定）；
 *   将前：年支三合——寅午戌在午、申子辰在子、巳酉丑在酉、亥卯未在卯；
 *   岁前：年支（岁建起）。
 * 长生、博士需要性别定顺逆；未提供性别时这两层不输出。
 */
const CHANG_SHENG_12 = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'] as const
const BO_SHI_12 = ['博士', '力士', '青龙', '小耗', '将军', '奏书', '飞廉', '喜神', '病符', '大耗', '伏兵', '官府'] as const
const JIANG_QIAN_12 = ['将星', '攀鞍', '岁驿', '息神', '华盖', '劫煞', '灾煞', '天煞', '指背', '咸池', '月煞', '亡神'] as const
const SUI_QIAN_12 = ['岁建', '晦气', '丧门', '贯索', '官符', '小耗', '大耗', '龙德', '白虎', '天德', '吊客', '病符'] as const

/** 长生十二神起宫（按五行局）：水二 / 土五在申（下标 8），木三在亥（11），金四在巳（5），火六在寅（2）。 */
const CHANG_SHENG_START: Readonly<Record<number, number>> = { 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 }

/** 将前十二神起宫（按年支三合局）：寅午戌在午（6）、申子辰在子（0）、巳酉丑在酉（9）、亥卯未在卯（3）。 */
const JIANG_QIAN_START: Readonly<Record<string, number>> = {
  寅: 6, 午: 6, 戌: 6,
  申: 0, 子: 0, 辰: 0,
  巳: 9, 酉: 9, 丑: 9,
  亥: 3, 卯: 3, 未: 3,
}

/**
 * 小限起宫（1 岁所在宫，按年支三合局）：寅午戌起辰（4）、申子辰起戌（10）、
 * 巳酉丑起未（7）、亥卯未起丑（1）；男顺女逆（按性别，与年干阴阳无关——已与 iztro 对拍）。
 */
const XIAO_XIAN_START: Readonly<Record<string, number>> = {
  寅: 4, 午: 4, 戌: 4,
  申: 10, 子: 10, 辰: 10,
  巳: 7, 酉: 7, 丑: 7,
  亥: 1, 卯: 1, 未: 1,
}

/**
 * 命主（按命宫地支）。
 * 子贪狼、丑亥巨门、寅戌禄存、卯酉文曲、辰申廉贞、巳未武曲、午破军。
 */
const MING_ZHU: Readonly<Record<string, string>> = {
  子: '贪狼', 丑: '巨门', 寅: '禄存', 卯: '文曲',
  辰: '廉贞', 巳: '武曲', 午: '破军', 未: '武曲',
  申: '廉贞', 酉: '文曲', 戌: '禄存', 亥: '巨门',
}

/**
 * 身主（按年支）。
 * 子午火星、丑未天相、寅申天梁、卯酉天同、辰戌文昌、巳亥天机。
 */
const SHEN_ZHU: Readonly<Record<string, string>> = {
  子: '火星', 午: '火星', 丑: '天相', 未: '天相',
  寅: '天梁', 申: '天梁', 卯: '天同', 酉: '天同',
  辰: '文昌', 戌: '文昌', 巳: '天机', 亥: '天机',
}

/** 四化（按年干）：[化禄, 化权, 化科, 化忌]。 */
const SI_HUA: Readonly<Record<string, readonly [string, string, string, string]>> = {
  甲: ['廉贞', '破军', '武曲', '太阳'],
  乙: ['天机', '天梁', '紫微', '太阴'],
  丙: ['天同', '天机', '文昌', '廉贞'],
  丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '右弼', '天机'],
  己: ['武曲', '贪狼', '天梁', '文曲'],
  庚: ['太阳', '武曲', '太阴', '天同'],
  辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '左辅', '武曲'],
  癸: ['破军', '巨门', '太阴', '贪狼'],
}

/** 紫微星系（相对紫微的位移，负为逆）。 */
const ZIWEI_SERIES: readonly (readonly [string, number])[] = [
  ['天机', -1], ['太阳', -3], ['武曲', -4], ['天同', -5], ['廉贞', -8],
]

/** 天府星系（相对天府的位移，正为顺）。 */
const TIANFU_SERIES: readonly (readonly [string, number])[] = [
  ['太阴', 1], ['贪狼', 2], ['巨门', 3], ['天相', 4], ['天梁', 5], ['七杀', 6], ['破军', 10],
]

/** 环回十二宫。 */
function ring(index: number): number {
  return ((index % 12) + 12) % 12
}

/**
 * 紫微星所在宫位。
 *
 * 公式：商 = ⌈日/局数⌉，余 = 商×局数 − 日；
 * 余为偶则自寅宫顺行（商+余）位，余为奇则逆行（商−余）位。
 * 已与水二局（1丑 2寅 3寅 4卯 5卯 6辰…）、木三局（1辰 2丑 3寅 4巳…）传统表核对一致。
 */
function ziweiIndex(ju: number, day: number): number {
  const quotient = Math.ceil(day / ju)
  const remainder = quotient * ju - day
  const offset = remainder % 2 === 0 ? quotient + remainder : quotient - remainder
  // 以寅宫为第 1 位起算
  return ring(2 + offset - 1)
}

/** 六十甲子纳音五行：每两个干支共用一组，共 30 组。 */
const NAYIN_GROUPS = [
  '金', '火', '木', '土', '金', '火', '水', '土', '金', '木',
  '水', '土', '火', '木', '水', '金', '火', '木', '土', '金',
  '火', '水', '土', '金', '木', '水', '土', '火', '木', '水',
] as const

/** 干支在六十甲子中的序号（0-59）。 */
function ganZhiIndex(ganZhi: string): number {
  const stem = STEMS.indexOf(ganZhi.slice(0, 1) as (typeof STEMS)[number])
  const branch = BRANCHES.indexOf(ganZhi.slice(1, 2) as (typeof BRANCHES)[number])
  for (let index = 0; index < 60; index += 1) {
    if (index % 10 === stem && index % 12 === branch) return index
  }
  throw new Error(`invalid GanZhi: ${ganZhi}`)
}

/** 由干支取纳音五行。 */
function elementOfGanZhi(ganZhi: string): string {
  const group = Math.floor(ganZhiIndex(ganZhi) / 2)
  return NAYIN_GROUPS[group]
}

/** 命宫纳音五行 → 局数。 */
function juOfGanZhi(ganZhi: string): number {
  const ju = JU_BY_ELEMENT[elementOfGanZhi(ganZhi)]
  if (ju === undefined) throw new Error(`unknown NaYin element for ${ganZhi}`)
  return ju
}

/** 闰月口径（0.14.0）：split = 折中法（默认）；current = 全按本月；next = 全按下月。 */
export type ZiweiLeapMonthRule = 'split' | 'current' | 'next'

/** 排盘输入：由调用方（lunar-core）从农历与干支算好后传入，本模块不碰历法。 */
export interface ZiweiInput {
  /**
   * 农历年干支，如 "戊寅"。
   *
   * 注意与八字不同：紫微以**正月初一**换年，八字以立春换年。
   * 春节后立春前的生辰两者年干支不同（如 2017-01-28 农历为丁酉，八字仍属丙申），
   * 传错会导致五虎遁、四化、禄存全部偏移。
   */
  yearGanZhi: string
  /** 农历月 1-12（闰月时传本月数字，是否闰由 isLeapMonth 标明） */
  lunarMonth: number
  /** 农历日 1-30 */
  lunarDay: number
  /** 时辰序号 1-12（子=1） */
  hourOrdinal: number
  /**
   * 农历月是否为闰月。
   *
   * 闰月归属是紫微的流派分歧点。默认采用通行的"折中法"：
   * 闰月**初一至十五按本月**排宫，**十六至三十按下月**排宫。
   * 这与 iztro 的 fixLeap=true 逐盘核对一致（2020 闰四月廿九 → 五月，
   * 2014 闰九月初五 → 九月）。具体用哪种口径由 `leapMonthRule` 决定。
   */
  isLeapMonth?: boolean
  /**
   * 闰月口径（0.14.0，仅在 isLeapMonth 为 true 时生效）：
   * - `split`（默认，折中法）：初一至十五按本月、十六至三十按下月
   * - `current`：整个闰月都按本月
   * - `next`：整个闰月都按下月（闰腊月无下月，仍按十二月）
   */
  leapMonthRule?: ZiweiLeapMonthRule
  /**
   * 性别（0.40.0）：定长生、博士十二神的顺逆——阳男阴女顺行、阴男阳女逆行；
   * 同时定大限顺逆（同规则）与小限方向（男顺女逆）。未提供时这些层不输出。
   */
  gender?: 'male' | 'female'
  /**
   * 流年（0.40.0，可选）：目标公历年的流年干支与虚岁，由调用方算好后传入。
   * 本模块只做查表与落宫：流年命宫 = 流年地支所在宫，流年四化按流年干。
   */
  liuNian?: { year: number; ganZhi: string; age: number }
}

/**
 * 排盘。
 *
 * 宫位顺序：从命宫起，按 PALACES 顺序逆行排布十二宫。
 */
export function buildZiwei(input: ZiweiInput): ZiweiChart {
  const { lunarMonth, lunarDay, hourOrdinal } = input
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new Error(`lunarMonth must be 1-12, got ${String(lunarMonth)}`)
  }
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > 30) {
    throw new Error(`lunarDay must be 1-30, got ${String(lunarDay)}`)
  }
  if (!Number.isInteger(hourOrdinal) || hourOrdinal < 1 || hourOrdinal > 12) {
    throw new Error(`hourOrdinal must be 1-12, got ${String(hourOrdinal)}`)
  }

  // 命宫：寅宫起正月顺数到生月，再自该宫起子时逆数到生时。
  // 闰月口径（0.14.0）：split 折中法（初一至十五按本月、十六至三十按下月，闰腊月无下月仍按十二月）、
  // current 全按本月、next 全按下月。非闰月时口径不生效。
  const leapRule: ZiweiLeapMonthRule = input.leapMonthRule ?? 'split'
  if (leapRule !== 'split' && leapRule !== 'current' && leapRule !== 'next') {
    throw new Error(`leapMonthRule must be split/current/next, got ${String(leapRule)}`)
  }
  const nextMonth = Math.min(lunarMonth + 1, 12)
  const palaceMonth = input.isLeapMonth !== true
    ? lunarMonth
    : leapRule === 'current'
      ? lunarMonth
      : leapRule === 'next'
        ? nextMonth
        : (lunarDay <= 15 ? lunarMonth : nextMonth)
  const monthIndex = ring(2 + palaceMonth - 1)
  const mingIndex = ring(monthIndex - (hourOrdinal - 1))
  // 身宫：同一月位起子时顺数。
  const shenIndex = ring(monthIndex + (hourOrdinal - 1))

  // 命宫天干：五虎遁定寅宫天干，再按距寅的位数顺推。
  const yearStem = input.yearGanZhi.slice(0, 1)
  const yinStem = YIN_STEM_BY_YEAR[yearStem]
  if (yinStem === undefined) throw new Error(`unknown year stem: ${yearStem}`)
  const yinStemIndex = STEMS.indexOf(yinStem as (typeof STEMS)[number])
  const mingStem = STEMS[(yinStemIndex + ring(mingIndex - 2)) % 10]
  const mingGanZhi = `${mingStem}${BRANCHES[mingIndex]}`

  const ju = juOfGanZhi(mingGanZhi)
  const ziwei = ziweiIndex(ju, lunarDay)
  const tianfu = ring(4 - ziwei)

  // 星曜先按宫位收拢，最后一次性铺到十二宫。
  const starMap = new Map<number, ZiweiStar[]>()
  const starIndex = new Map<string, number>()
  const put = (index: number, name: string, type: string, brightness?: string): void => {
    const list = starMap.get(index) ?? []
    list.push({ name, type, ...(brightness === undefined ? {} : { brightness }) })
    starMap.set(index, list)
    starIndex.set(name, index)
  }

  // 主星带庙旺利陷（0.40.0）：按星名查表、以宫位地支下标（子=0）取字；表里没有的星不标。
  const putMajor = (index: number, name: string): void => {
    put(index, name, '主星', BRIGHTNESS[name]?.[index])
  }

  putMajor(ziwei, '紫微')
  for (const [name, delta] of ZIWEI_SERIES) putMajor(ring(ziwei + delta), name)
  putMajor(tianfu, '天府')
  for (const [name, delta] of TIANFU_SERIES) putMajor(ring(tianfu + delta), name)

  // 六吉：左辅右弼按月（与命宫同用调整后的月份，否则闰月盘会自相矛盾），
  // 文昌文曲按生时，天魁天钺按年干。
  put(ring(4 + palaceMonth - 1), '左辅', '吉星')
  put(ring(10 - (palaceMonth - 1)), '右弼', '吉星')
  put(ring(10 - (hourOrdinal - 1)), '文昌', '吉星')
  put(ring(4 + hourOrdinal - 1), '文曲', '吉星')
  const kuiYue = KUI_YUE[yearStem]
  if (kuiYue !== undefined) {
    put(BRANCHES.indexOf(kuiYue[0] as (typeof BRANCHES)[number]), '天魁', '吉星')
    put(BRANCHES.indexOf(kuiYue[1] as (typeof BRANCHES)[number]), '天钺', '吉星')
  }

  // 禄存与羊陀：擎羊在禄前一位，陀罗在禄后一位。
  const luBranch = LU_CUN[yearStem]
  if (luBranch !== undefined) {
    const lu = BRANCHES.indexOf(luBranch as (typeof BRANCHES)[number])
    put(lu, '禄存', '吉星')
    put(ring(lu + 1), '擎羊', '煞星')
    put(ring(lu - 1), '陀罗', '煞星')
  }

  // 火铃（0.6.1）：年支三合局定起宫，起子时后顺数到生时。
  const yearBranch = input.yearGanZhi.slice(1, 2)
  const step = hourOrdinal - 1
  const huoLing = HUO_LING_START[yearBranch]
  if (huoLing !== undefined) {
    put(ring(BRANCHES.indexOf(huoLing[0] as (typeof BRANCHES)[number]) + step), '火星', '煞星')
    put(ring(BRANCHES.indexOf(huoLing[1] as (typeof BRANCHES)[number]) + step), '铃星', '煞星')
  }

  // 空劫（0.6.1）：亥宫起子时，地空逆数、地劫顺数。
  put(ring(11 - step), '地空', '煞星')
  put(ring(11 + step), '地劫', '煞星')

  // 天马（0.6.1）：年支三合局的驿马位。
  const maBranch = TIAN_MA[yearBranch]
  if (maBranch !== undefined) {
    put(BRANCHES.indexOf(maBranch as (typeof BRANCHES)[number]), '天马', '吉星')
  }

  // 四化：按年干落在对应星上（只对已排出的星标注）。
  const siHua = SI_HUA[yearStem]
  if (siHua !== undefined) {
    const labels = ['禄', '权', '科', '忌']
    for (let i = 0; i < 4; i += 1) {
      const target = siHua[i]
      for (const list of starMap.values()) {
        const star = list.find(item => item.name === target)
        if (star !== undefined) star.hua = labels[i]
      }
    }
  }

  // 四层十二神（0.40.0）：方向由「年干阴阳 + 性别」定（阳男阴女顺、阴男阳女逆）；未提供性别时长生长、博士不输出。
  const yangYear = '甲丙戊庚壬'.includes(yearStem)
  const forward = input.gender === undefined
    ? undefined
    : (yangYear && input.gender === 'male') || (!yangYear && input.gender === 'female')
  const direction = forward === undefined ? undefined : forward ? 1 : -1
  const changShengStart = CHANG_SHENG_START[ju]
  const luIndex = luBranch === undefined ? undefined : BRANCHES.indexOf(luBranch as (typeof BRANCHES)[number])
  const jiangQianStart = JIANG_QIAN_START[yearBranch]
  const suiQianStart = BRANCHES.indexOf(yearBranch as (typeof BRANCHES)[number])

  // 铺十二宫：从命宫起逆排。
  const palaces: ZiweiPalace[] = PALACES.map((name, offset) => {
    const index = ring(mingIndex - offset)
    const stars = starMap.get(index) ?? []
    // 主星在前、吉煞在后，便于阅读
    const ordered = [...stars].sort((a, b) => {
      const rank = (star: ZiweiStar): number => (star.type === '主星' ? 0 : star.type === '吉星' ? 1 : 2)
      return rank(a) - rank(b)
    })
    const palace: ZiweiPalace = {
      name,
      branch: BRANCHES[index],
      ganZhi: `${STEMS[(yinStemIndex + ring(index - 2)) % 10]}${BRANCHES[index]}`,
      stars: ordered,
    }
    // 十二神：落神 = 表[(宫下标 - 起宫下标) * 方向 mod 12]（逆行时方向为 -1）
    if (direction !== undefined && changShengStart !== undefined) {
      palace.changSheng = CHANG_SHENG_12[ring((index - changShengStart) * direction)]
    }
    if (direction !== undefined && luIndex !== undefined) {
      palace.boShi = BO_SHI_12[ring((index - luIndex) * direction)]
    }
    if (jiangQianStart !== undefined) palace.jiangQian = JIANG_QIAN_12[ring(index - jiangQianStart)]
    if (suiQianStart >= 0) palace.suiQian = SUI_QIAN_12[ring(index - suiQianStart)]
    // 大限（0.40.0）：局数起运、每宫 10 年，从命宫起按方向顺/逆排；未提供性别时不输出。
    if (direction !== undefined) {
      const k = ring((index - mingIndex) * direction)
      palace.daxian = `${ju + 10 * k}-${ju + 10 * k + 9}`
    }
    return palace
  })

  // 自化飞星（0.40.0）：宫干四化（与生年四化同一张十干四化表）落到本宫星 = 自化，
  // 落到他宫星 = 飞化（记目标宫名与被化的星）；星不在盘上（不应发生）时跳过。
  const indexToPalace = new Map<number, ZiweiPalace>()
  for (const palace of palaces) indexToPalace.set(BRANCHES.indexOf(palace.branch as (typeof BRANCHES)[number]), palace)
  for (const palace of palaces) {
    const palaceStem = palace.ganZhi.slice(0, 1)
    const hua = SI_HUA[palaceStem]
    if (hua === undefined) continue
    const labels = ['禄', '权', '科', '忌']
    const palaceIndex = BRANCHES.indexOf(palace.branch as (typeof BRANCHES)[number])
    const selfHua: string[] = []
    const feiHua: ZiweiFeiHua[] = []
    for (let i = 0; i < 4; i += 1) {
      const star = hua[i]
      const starPalace = starIndex.get(star)
      if (starPalace === undefined) continue
      if (starPalace === palaceIndex) {
        selfHua.push(labels[i])
      } else {
        const target = indexToPalace.get(starPalace)
        if (target !== undefined) feiHua.push({ hua: labels[i], target: target.name, star })
      }
    }
    if (selfHua.length > 0) palace.selfHua = selfHua
    if (feiHua.length > 0) palace.feiHua = feiHua
  }

  // 来因宫（0.40.0）：宫干与生年干相同的宫（每年一位）。
  const laiYinGong = palaces.find(palace => palace.ganZhi.slice(0, 1) === yearStem)?.name

  const leapNote = leapRule === 'current'
    ? '闰月采用「全按本月」口径：整个闰月都按本月排宫。'
    : leapRule === 'next'
      ? '闰月采用「全按下月」口径：整个闰月都按下月排宫（闰腊月无下月，仍按十二月）。'
      : '闰月采用折中法：初一至十五按本月、十六至三十按下月。'

  // 流年（0.40.0）：流年命宫 = 流年地支所在宫；流年四化按流年干（SI_HUA 表）。
  let liuNian: ZiweiLiuNian | undefined
  if (input.liuNian !== undefined) {
    const { year, ganZhi, age } = input.liuNian
    const stem = ganZhi.slice(0, 1)
    const branch = ganZhi.slice(1, 2)
    const hua = SI_HUA[stem]
    if (hua === undefined) throw new Error(`unknown liuNian stem: ${stem}`)
    if (!BRANCHES.includes(branch as (typeof BRANCHES)[number])) throw new Error(`invalid liuNian GanZhi: ${ganZhi}`)
    liuNian = { year, ganZhi, age, mingGong: branch, siHua: { lu: hua[0], quan: hua[1], ke: hua[2], ji: hua[3] } }
  }

  // 小限（0.40.0）：起宫按年支三合、男顺女逆（按性别）；需流年虚岁与性别。
  let xiaoXian: ZiweiXiaoXian | undefined
  if (liuNian !== undefined && input.gender !== undefined) {
    const start = XIAO_XIAN_START[yearBranch]
    if (start !== undefined) {
      const dir = input.gender === 'male' ? 1 : -1
      xiaoXian = { age: liuNian.age, branch: BRANCHES[ring(start + (liuNian.age - 1) * dir)] }
    }
  }

  const notes: string[] = [
    '排盘含十四主星（标庙旺利陷，仅主星）、四化、左辅右弼、文昌文曲、天魁天钺、禄存、擎羊、陀罗、火星、铃星、地空、地劫、天马。',
    `${leapNote}年干支按农历年（正月初一换年），与八字的立春换年不同。`,
    '四层十二神：长生、博士（顺逆由年干阴阳与性别定，未提供性别时不输出这两层）、将前、岁前（不分顺逆）。',
    '大限起运岁 = 局数、每宫 10 年（阳男阴女顺、阴男阳女逆，需性别）；流年命宫按流年地支、流年四化按流年干；小限按年支三合起 1 岁宫、男顺女逆。',
    '自化飞星：宫干四化落本宫星为自化（selfHua），落他宫星为飞化（feiHua）；来因宫为宫干与生年干相同的宫。',
    '格局尚未实现。',
  ]

  return {
    wuXingJu: JU_NAMES[ju],
    ju,
    mingGong: BRANCHES[mingIndex],
    shenGong: BRANCHES[shenIndex],
    mingGanZhi,
    /** 命主（按命宫地支） */
    mingZhu: MING_ZHU[BRANCHES[mingIndex]] ?? '',
    /** 身主（按年支） */
    shenZhu: SHEN_ZHU[yearBranch] ?? '',
    palaces,
    ...(liuNian === undefined ? {} : { liuNian }),
    ...(xiaoXian === undefined ? {} : { xiaoXian }),
    ...(laiYinGong === undefined ? {} : { laiYinGong }),
    notes,
    disclaimer: '紫微斗数为传统术数，排盘按通行本推算；同一生辰在不同流派下星曜可能有出入，结果仅供娱乐参考，不构成任何决策依据。',
  }
}
