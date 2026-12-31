/**
 * 六爻·摇卦与装卦（0.7.0）。
 *
 * 三枚铜钱掷六次，自初爻至上爻。数值约定（通行记法）：
 *   9 老阳（三背）、8 少阴（二背一字）、7 少阳（一背二字）、6 老阴（三字）。
 * 老阳老阴为动爻，动则变。
 *
 * 0.7.0 起为完整装卦：八宫归属、纳甲、六亲、世应、六神，均由 `najia.ts` 计算。
 * 变卦同样装卦，六亲以变卦自身的卦宫为准（这是六爻通例，不是本卦宫）。
 *
 * **仍不做的**：断卦（用神取舍、吉凶断语、应期，以及「逢日冲」属于暗动还是日破、月破是否真破等判断）。
 * 月建/日辰层只给**固定规则的客观标注**（月令旺相休囚死查表、六冲定月破/日冲、旬空表），全部可手算复核。
 *
 * 0.14.0 起附 `trace` 推导链：八宫 → 世应 → 纳甲 → 六亲 → 六神（→ 变卦），
 * 与小六壬的 steps 同构，每一步都能手算复核。
 */
import { applyMovingLines, makeHexagram, toBrief, trigramByLines } from './gua.js'
import { LINE_ORDINALS, palaceOf, sixGods, zhuangGua, zhuangGuaTrace } from './najia.js'
import type { LiuyaoLine, LiuyaoResult, LiuyaoStep, SolarTimeAdjustment } from './types.js'

/** 起卦月建 / 日辰干支（可选，提供后输出旬空、月破、逢日冲、月令旺相休囚死客观标记）。 */
export interface LiuyaoPillars {
  /** 月建干支（如 "庚子"）：按十二「节」精确到交节时刻换月 */
  monthGanZhi?: string
  /** 日辰干支（如 "戊寅"）：23 点晚子时换日，其天干须与 dayGan 参数一致 */
  dayGanZhi?: string
}

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const
/** 六十甲子表：阳干配阳支、阴干配阴支，j = 0（甲子）… 59（癸亥）。 */
const JIAZI: readonly string[] = Array.from({ length: 60 }, (_, i) => `${STEMS[i % 10]}${BRANCHES[i % 12]}`)

/** 地支 → 本气五行（子水、丑土、寅木、卯木、辰土、巳火、午火、未土、申金、酉金、戌土、亥水）。 */
const ZHI_WU_XING: Readonly<Record<string, string>> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}
/** 五行相生：key 生 value（木生火、火生土、土生金、金生水、水生木）。 */
const WU_SHENG: Readonly<Record<string, string>> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
/** 五行相克：key 克 value（木克土、土克水、水克火、火克金、金克木）。 */
const WU_KE: Readonly<Record<string, string>> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

/**
 * 由日柱干支求旬空二支（如 "甲戌" → ["申", "酉"]）。
 *
 * 原理：十天干配十二地支，每旬以甲日起头共十天，天干用完一轮，地支还剩两位配不上，
 * 这两位就是「旬空」。六十甲子序号 j 中，天干索引 j % 10 恰好等于旬内偏移（甲日 0、乙日 1…），
 * 所以旬首序号 j0 = j - (j % 10)，旬首地支序 = j0 % 12（甲子 0→子、甲戌 10%12→戌、甲申 20%12→申…）；
 * 该旬从旬首地支顺数用掉偏移 0..9 共 10 位，剩下偏移 10、11 的两位即旬空。
 */
export function xunKongBranchesOf(dayGanZhi: string): [string, string] {
  const j = JIAZI.indexOf(dayGanZhi)
  if (j < 0) throw new Error(`dayGanZhi must be a valid 60-jiazi pair (e.g. "甲子"), got "${dayGanZhi}"`)
  const startZhi = (j - (j % 10)) % 12
  return [BRANCHES[(startZhi + 10) % 12], BRANCHES[(startZhi + 11) % 12]]
}

/** 六冲判定：两个地支序相差 6（mod 12）即六冲（子午、丑未、寅申、卯酉、辰戌、巳亥）。 */
function isSixChong(branchA: string, branchB: string): boolean {
  const a = (BRANCHES as readonly string[]).indexOf(branchA)
  const b = (BRANCHES as readonly string[]).indexOf(branchB)
  return a >= 0 && b >= 0 && (a + 6) % 12 === b
}

/**
 * 月令旺相休囚死：以月支本气五行为「令」，按生克关系查表——
 * 当令者旺（与令同气）、令生者相（令所生）、生令者休（生令者泄气）、
 * 克令者囚（爻克令）、令克者死（令克爻）。
 * 四季土月（辰戌丑未）按月支本气「土当令」计，未细分月内余气天数等流派细则。
 */
function monthSeasonState(lineWuXing: string, yueBranch: string): '旺' | '相' | '休' | '囚' | '死' {
  const yueWuXing = ZHI_WU_XING[yueBranch]
  if (lineWuXing === yueWuXing) return '旺'
  if (WU_SHENG[yueWuXing] === lineWuXing) return '相'
  if (WU_SHENG[lineWuXing] === yueWuXing) return '休'
  if (WU_KE[lineWuXing] === yueWuXing) return '囚'
  return '死'
}

/** 数值 → 传统名称。 */
const LINE_NAMES: Readonly<Record<number, string>> = {
  9: '老阳（三背）',
  8: '少阴（二背一字）',
  7: '少阳（一背二字）',
  6: '老阴（三字）',
}

const LIUYAO_NOTE = '六爻按通行本装卦：八宫、纳甲、六亲、世应、六神俱备；六亲以本卦宫为准，变卦以其自身宫为准。月建/日辰层（月令旺相休囚死、月破、旬空、逢日冲）为固定查表与六冲的客观标注：四季土月按土当令本气计、不细分余气天数，逢日冲不判暗动或日破。断卦层面（用神取舍、吉凶断语、应期）不做，只给盘面。程序摇卦的随机性弱于亲手摇卦，仅供娱乐与推演练习。'

/**
 * 掷一爻：三枚铜钱，背面数决定老/少。
 * 三背 = 9（老阳），二背 = 8（少阴），一背 = 7（少阳），零背 = 6（老阴）。
 */
function tossLine(): number {
  let backs = 0
  for (let coin = 0; coin < 3; coin += 1) {
    if (Math.random() < 0.5) backs += 1
  }
  if (backs === 3) return 9
  if (backs === 2) return 8
  if (backs === 1) return 7
  return 6
}

/**
 * 起卦并装卦。
 *
 * @param values 六爻数值（6-9），自初爻至上爻；省略则由程序摇卦
 * @param dayGan 日干，用于起六神（甲乙青龙、丙丁朱雀、戊勾陈、己螣蛇、庚辛白虎、壬癸玄武）
 * @param solarTime 真太阳时/夏令时校正摘要（0.14.0）：调用方按校正后的日辰取 dayGan 时一并传入，仅用于展示
 * @param pillars 可选月建/日辰干支（0.42.0）：提供月建干支时标 `yueState`/`yuePo`；提供日辰干支时标 `riChong`/`xunKong`
 *   （其天干须等于 `dayGan`，否则抛错防止日辰与六神不一致）。不传则不挂新字段，完全兼容旧调用。
 */
export function buildLiuyao(values?: readonly number[], dayGan = '甲', solarTime?: SolarTimeAdjustment, pillars?: LiuyaoPillars): LiuyaoResult {
  const random = values === undefined
  const raw: number[] = random ? Array.from({ length: 6 }, () => tossLine()) : [...values]

  if (raw.length !== 6) {
    throw new Error(`liuyao needs exactly 6 line values, got ${raw.length}`)
  }
  for (const value of raw) {
    if (![6, 7, 8, 9].includes(value)) {
      throw new Error(`each line value must be 6/7/8/9, got ${String(value)}`)
    }
  }

  // 卦码：老阳(9)/少阳(7) 为阳(1)，老阴(6)/少阴(8) 为阴(0)，自下而上。
  const yinYangLines = raw.map(value => (value === 7 || value === 9 ? 1 : 0))
  const mark = yinYangLines.join('')

  const info = palaceOf(mark)
  const details = zhuangGua(mark)
  const gods = sixGods(dayGan)

  // 校验月建/日辰干支（若提供）：日辰天干必须与起六神的 dayGan 一致，避免「干支一张皮、日干另一张皮」。
  const yueGanZhi = pillars?.monthGanZhi
  const riGanZhi = pillars?.dayGanZhi
  if (yueGanZhi !== undefined && JIAZI.indexOf(yueGanZhi) < 0) {
    throw new Error(`monthGanZhi must be a valid 60-jiazi pair (e.g. "庚子"), got "${yueGanZhi}"`)
  }
  const xunKongPair: [string, string] | null = riGanZhi !== undefined ? xunKongBranchesOf(riGanZhi) : null
  if (riGanZhi !== undefined && riGanZhi.slice(0, 1) !== dayGan) {
    throw new Error(`dayGanZhi (${riGanZhi}) 的天干须与起六神 dayGan (${dayGan}) 一致`)
  }
  const yueZhi = yueGanZhi === undefined ? undefined : yueGanZhi.slice(1, 2)
  const riZhi = riGanZhi === undefined ? undefined : riGanZhi.slice(1, 2)

  const lines: LiuyaoLine[] = raw.map((value, index) => {
    const position = index + 1
    const detail = details[index]
    const lineZhi = detail.ganZhi.slice(1, 2)
    const shiYing = position === info.shi ? '世' as const : position === info.ying ? '应' as const : undefined
    return {
      position,
      value,
      yinYang: value === 7 || value === 9 ? '阳' : '阴',
      moving: value === 6 || value === 9,
      description: LINE_NAMES[value],
      ganZhi: detail.ganZhi,
      wuXing: detail.wuXing,
      liuQin: detail.liuQin,
      liuShen: gods[index],
      ...(shiYing === undefined ? {} : { shiYing }),
      ...(yueZhi === undefined ? {} : { yueState: monthSeasonState(detail.wuXing, yueZhi), yuePo: isSixChong(lineZhi, yueZhi) }),
      ...(riZhi === undefined ? {} : { riChong: isSixChong(lineZhi, riZhi), xunKong: xunKongPair !== null && xunKongPair.includes(lineZhi) }),
    }
  })

  const original = makeHexagram(
    trigramByLines(yinYangLines.slice(3, 6)),
    trigramByLines(yinYangLines.slice(0, 3)),
    yinYangLines,
  )

  const movingLines = lines.filter(line => line.moving).map(line => line.position)
  const trace: LiuyaoStep[] = zhuangGuaTrace(mark, dayGan)

  // 变卦：动爻取反后重新装卦，六亲按变卦自身的宫算。
  let changedPart: Pick<LiuyaoResult, 'changed' | 'changedPalace' | 'changedLines'> = {}
  if (movingLines.length > 0) {
    const changedHex = applyMovingLines(original, movingLines)
    const changedMark = changedHex.lines.join('')
    const changedInfo = palaceOf(changedMark)
    changedPart = {
      changed: toBrief(changedHex),
      changedPalace: changedInfo.palace,
      changedLines: zhuangGua(changedMark).map(detail => ({
        ganZhi: detail.ganZhi,
        wuXing: detail.wuXing,
        liuQin: detail.liuQin,
      })),
    }
    const movingNames = movingLines.map(position => LINE_ORDINALS[position - 1]).join('、')
    trace.push({
      label: '变卦',
      detail: `动爻 ${movingNames} 阴阳取反 → 变卦「${changedHex.name}」，属${changedInfo.palace}宫（${changedInfo.palaceWuXing}）；变卦六亲改以变卦自身宫「${changedInfo.palaceWuXing}」为我重排。`,
    })
  }

  // 月建/日辰客观层推导说明（0.42.0）：列出规则与命中的爻位，全部可手算核对，不下吉凶结论。
  if (yueZhi !== undefined || riZhi !== undefined) {
    const posList = (pred: (line: LiuyaoLine) => boolean): string => {
      const hits = lines.filter(pred).map(line => LINE_ORDINALS[line.position - 1] ?? `${line.position}爻`)
      return hits.length === 0 ? '无' : hits.join('、')
    }
    const parts: string[] = []
    if (yueGanZhi !== undefined && yueZhi !== undefined) {
      parts.push(`月建 ${yueGanZhi}（月支 ${yueZhi}，属${ZHI_WU_XING[yueZhi]}）：月令旺相休囚死按「当令者旺、令生者相、生令者休、克令者囚、令克者死」逐爻查表（四季月按土当令计）`)
      parts.push(`月破（爻支与月支六冲）：${posList(line => line.yuePo === true)}`)
    }
    if (riGanZhi !== undefined && riZhi !== undefined && xunKongPair !== null) {
      parts.push(`日辰 ${riGanZhi}（日支 ${riZhi}）：旬空 ${xunKongPair.join('')}，旬空爻 ${posList(line => line.xunKong === true)}；逢日冲（爻支与日支六冲，不判暗动/日破）${posList(line => line.riChong === true)}`)
    }
    trace.push({ label: '月建日辰', detail: `${parts.join('；')}。` })
  }

  return {
    lines,
    original: toBrief(original),
    ...changedPart,
    movingLines,
    random,
    palace: info.palace,
    palaceWuXing: info.palaceWuXing,
    positionName: info.positionName,
    shi: info.shi,
    ying: info.ying,
    dayGan,
    ...(yueGanZhi === undefined ? {} : { monthGanZhi: yueGanZhi }),
    ...(riGanZhi === undefined ? {} : { dayGanZhi: riGanZhi, xunKong: xunKongPair === null ? '' : xunKongPair.join('') }),
    trace,
    ...(solarTime === undefined ? {} : { solarTime }),
    note: LIUYAO_NOTE,
  }
}
