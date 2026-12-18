/**
 * 六爻装卦（0.7.0）：八宫归属、纳甲、六亲、世应、六神。
 *
 * 与 `liuyao.ts` 的分工：那里只管"摇出六爻、定本卦变卦"，这里管"给卦装上干支与六亲"。
 * 拆开是因为装卦的规则表自成一套，摇卦逻辑改动时不必碰它。
 *
 * 验证口径（重要）：本文件的所有规则都以 `bopo/najia`（MIT，47★，Python）为对照，
 * 64 卦 × 6 爻 = 384 条纳甲与 384 条六亲逐项比对零差异后才落地。
 * 该库社区规模不大（远不及紫微用的 iztro 4460★），可信度来自"与另一个独立实现
 * 64 卦全量一致"，而不是使用量——这一点在 HANDOFF 里也如实标注。
 *
 * 约定：爻序自下而上（下标 0 = 初爻），与《周易》画卦顺序一致。
 */
import { makeHexagram, trigramByLines } from './gua.js'
import type { LiuyaoStep } from './types.js'

/** 八卦的三爻（自下而上），1 阳 0 阴。 */
const TRIGRAM_LINES: Readonly<Record<string, string>> = {
  乾: '111', 兑: '110', 离: '101', 震: '100',
  巽: '011', 坎: '010', 艮: '001', 坤: '000',
}

/** 八卦的五行。 */
const TRIGRAM_WUXING: Readonly<Record<string, string>> = {
  乾: '金', 兑: '金', 离: '火', 震: '木',
  巽: '木', 坎: '水', 艮: '土', 坤: '土',
}

/** 八纯卦的卦码（下卦三爻 + 上卦三爻，自下而上）。 */
const PURE_MARKS: Readonly<Record<string, string>> = {
  乾: '111111', 坎: '010010', 艮: '001001', 震: '100100',
  巽: '011011', 离: '101101', 坤: '000000', 兑: '110110',
}

/** 京房八宫顺序：乾坎艮震巽离坤兑。 */
const PALACE_ORDER = ['乾', '坎', '艮', '震', '巽', '离', '坤', '兑'] as const

/**
 * 纳甲：每卦内三爻、外三爻各配一组干支。
 *
 * 口诀「乾纳甲壬、坤纳乙癸、震纳庚、巽纳辛、坎纳戊、离纳己、艮纳丙、兑纳丁」，
 * 其中乾之内卦用甲、外卦用壬，坤之内卦用乙、外卦用癸，其余六卦内外同干。
 */
const NAJIA: Readonly<Record<string, { inner: readonly string[]; outer: readonly string[] }>> = {
  乾: { inner: ['甲子', '甲寅', '甲辰'], outer: ['壬午', '壬申', '壬戌'] },
  坤: { inner: ['乙未', '乙巳', '乙卯'], outer: ['癸丑', '癸亥', '癸酉'] },
  震: { inner: ['庚子', '庚寅', '庚辰'], outer: ['庚午', '庚申', '庚戌'] },
  巽: { inner: ['辛丑', '辛亥', '辛酉'], outer: ['辛未', '辛巳', '辛卯'] },
  坎: { inner: ['戊寅', '戊辰', '戊午'], outer: ['戊申', '戊戌', '戊子'] },
  离: { inner: ['己卯', '己丑', '己亥'], outer: ['己酉', '己未', '己巳'] },
  艮: { inner: ['丙辰', '丙午', '丙申'], outer: ['丙戌', '丙子', '丙寅'] },
  兑: { inner: ['丁巳', '丁卯', '丁丑'], outer: ['丁亥', '丁酉', '丁未'] },
}

/** 地支五行。 */
const BRANCH_WUXING: Readonly<Record<string, string>> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}

/** 六神，按顺序自初爻向上排。 */
const SIX_GODS = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'] as const

/** 日干 → 初爻所起六神。 */
const GOD_START: Readonly<Record<string, string>> = {
  甲: '青龙', 乙: '青龙',
  丙: '朱雀', 丁: '朱雀',
  戊: '勾陈',
  己: '螣蛇',
  庚: '白虎', 辛: '白虎',
  壬: '玄武', 癸: '玄武',
}

/** 宫位名（京房八变）。 */
const POSITION_NAMES = ['本宫卦', '一世卦', '二世卦', '三世卦', '四世卦', '五世卦', '游魂卦', '归魂卦'] as const

/** 爻位名（初爻…上爻），下标 0-5。 */
export const LINE_ORDINALS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const

/** 某卦在八宫中的位置信息。 */
export interface PalaceInfo {
  /** 所属宫，如 "坎" */
  palace: string
  /** 宫名五行，如 "水" */
  palaceWuXing: string
  /** 0-7：本宫/一世…/游魂/归魂 */
  position: number
  /** 位置名，如 "一世卦" */
  positionName: string
  /** 世爻 1-6 */
  shi: number
  /** 应爻 1-6 */
  ying: number
}

/** 一爻的装卦结果。 */
export interface LineDetail {
  /** 纳甲干支，如 "丁巳" */
  ganZhi: string
  /** 地支五行 */
  wuXing: string
  /** 六亲：父母/兄弟/子孙/妻财/官鬼 */
  liuQin: string
}

/** 翻转卦码的第 index 位（0 = 初爻）。 */
function flip(mark: string, index: number): string {
  const chars = [...mark]
  chars[index] = chars[index] === '1' ? '0' : '1'
  return chars.join('')
}

/** 由下三爻、上三爻取八卦名。 */
function trigramOf(lines: string): string {
  const found = Object.entries(TRIGRAM_LINES).find(([, value]) => value === lines)
  if (found === undefined) throw new Error(`unknown trigram: ${lines}`)
  return found[0]
}

/**
 * 生成六十四卦的宫位表。
 *
 * 京房八变：从八纯卦起，逐爻变（初→五）得一世至五世；五世再变四爻为游魂；
 * 游魂变回内三爻为归魂。世应位置随位置数固定（本宫世六、一世世初、…游魂世四、归魂世三），
 * 应爻恒在世爻对宫（相差三位）。
 */
function buildPalaceTable(): Map<string, PalaceInfo> {
  const table = new Map<string, PalaceInfo>()

  for (const palace of PALACE_ORDER) {
    const pure = PURE_MARKS[palace]
    const marks: string[] = [pure]
    let current = pure
    // 一世到五世：依次变初、二、三、四、五爻
    for (let line = 0; line < 5; line += 1) {
      current = flip(current, line)
      marks.push(current)
    }
    // 游魂：五世再变四爻（下标 3）
    current = flip(current, 3)
    marks.push(current)
    // 归魂：游魂把内三爻（0、1、2）变回原样
    current = flip(flip(flip(current, 0), 1), 2)
    marks.push(current)

    marks.forEach((mark, position) => {
      if (table.has(mark)) throw new Error(`duplicate hexagram in palace table: ${mark}`)
      // 世爻：本宫在六，一世至五世在其位，游魂在四，归魂在三
      const shi = position === 0 ? 6 : position <= 5 ? position : position === 6 ? 4 : 3
      // 应在世的对宫（相隔三位）
      const ying = ((shi + 2) % 6) + 1
      table.set(mark, {
        palace,
        palaceWuXing: TRIGRAM_WUXING[palace],
        position,
        positionName: POSITION_NAMES[position],
        shi,
        ying,
      })
    })
  }

  return table
}

/** 六十四卦宫位表（惰性构建：模块加载时不建，避免表出错时整个插件起不来）。 */
let palaceTableCache: Map<string, PalaceInfo> | undefined

function palaceTable(): Map<string, PalaceInfo> {
  palaceTableCache ??= buildPalaceTable()
  return palaceTableCache
}

/** 卦码 → 宫位信息。 */
export function palaceOf(mark: string): PalaceInfo {
  const found = palaceTable().get(mark)
  if (found === undefined) throw new Error(`unknown hexagram mark: ${mark}`)
  return found
}

/** 五行生克 → 六亲及一句推导说明（以卦宫五行为"我"）。 */
function liuQinDerivation(palaceWuXing: string, lineWuXing: string): { liuQin: string; rule: string } {
  if (palaceWuXing === lineWuXing) {
    return { liuQin: '兄弟', rule: `与宫五行「${palaceWuXing}」比和（同我者兄弟）` }
  }
  // 生我者父母、我生者子孙、克我者官鬼、我克者妻财
  const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
  const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }
  if (SHENG[lineWuXing] === palaceWuXing) {
    return { liuQin: '父母', rule: `${lineWuXing}生宫五行「${palaceWuXing}」（生我者父母）` }   // 他生我
  }
  if (SHENG[palaceWuXing] === lineWuXing) {
    return { liuQin: '子孙', rule: `宫五行「${palaceWuXing}」生${lineWuXing}（我生者子孙）` }   // 我生他
  }
  if (KE[lineWuXing] === palaceWuXing) {
    return { liuQin: '官鬼', rule: `${lineWuXing}克宫五行「${palaceWuXing}」（克我者官鬼）` }   // 他克我
  }
  if (KE[palaceWuXing] === lineWuXing) {
    return { liuQin: '妻财', rule: `宫五行「${palaceWuXing}」克${lineWuXing}（我克者妻财）` }   // 我克他
  }
  throw new Error(`cannot derive liuQin: ${palaceWuXing} vs ${lineWuXing}`)
}

/** 五行关系 → 六亲名。 */
function liuQinOf(palaceWuXing: string, lineWuXing: string): string {
  return liuQinDerivation(palaceWuXing, lineWuXing).liuQin
}

/**
 * 给一个卦装纳甲与六亲。
 *
 * @param mark 六爻卦码，自下而上，如 "110010"
 * @returns 六爻的纳甲、五行、六亲（自下而上）
 */
export function zhuangGua(mark: string): LineDetail[] {
  if (!/^[01]{6}$/.test(mark)) throw new Error(`mark must be 6 bits, got ${mark}`)
  const info = palaceOf(mark)
  const lower = trigramOf(mark.slice(0, 3))
  const upper = trigramOf(mark.slice(3, 6))
  const inner = NAJIA[lower].inner
  const outer = NAJIA[upper].outer
  const ganZhi = [...inner, ...outer]

  return ganZhi.map(value => {
    const branch = value.slice(1, 2)
    const wuXing = BRANCH_WUXING[branch]
    if (wuXing === undefined) throw new Error(`unknown branch: ${branch}`)
    return {
      ganZhi: value,
      wuXing,
      liuQin: liuQinOf(info.palaceWuXing, wuXing),
    }
  })
}

/**
 * 六神（自初爻向上）。
 *
 * @param dayGan 日干，如 "戊"
 */
export function sixGods(dayGan: string): string[] {
  const start = GOD_START[dayGan]
  if (start === undefined) throw new Error(`unknown day stem: ${dayGan}`)
  const offset = SIX_GODS.indexOf(start as (typeof SIX_GODS)[number])
  return Array.from({ length: 6 }, (_, index) => SIX_GODS[(offset + index) % 6])
}

/** 卦码 → 卦名（如 "110010" → "水泽节"）。 */
function hexNameOf(mark: string): string {
  const toLines = (bits: string): number[] => bits.split('').map(bit => (bit === '1' ? 1 : 0))
  return makeHexagram(trigramByLines(toLines(mark.slice(3, 6))), trigramByLines(toLines(mark.slice(0, 3)))).name
}

/** 京房八变：由本宫卦走到本卦的变爻步骤（position 0-7）。 */
function palacePath(position: number): string {
  if (position === 0) return '六爻不变'
  if (position === 1) return '变初爻'
  if (position <= 5) return `自初爻起逐爻变至${LINE_ORDINALS[position - 1]}`
  if (position === 6) return '变初至五爻后再变四爻（游魂）'
  return '在游魂卦基础上内三爻变回（归魂）'
}

/**
 * 装卦推导链（0.14.0）：把本卦的八宫归属、世应、纳甲、六亲、六神怎么装出来的
 * 摊成可手算复核的步骤（与小六壬的 steps 同构）。变卦那一步由 liuyao.ts 追加
 * ——只有它知道动爻与变卦。
 */
export function zhuangGuaTrace(mark: string, dayGan: string): LiuyaoStep[] {
  const info = palaceOf(mark)
  const details = zhuangGua(mark)
  const gods = sixGods(dayGan)
  const lower = trigramOf(mark.slice(0, 3))
  const upper = trigramOf(mark.slice(3, 6))
  const pureName = hexNameOf(PURE_MARKS[info.palace])
  const name = hexNameOf(mark)

  const palace = info.position === 0
    ? `下${lower}上${upper} → ${name}。属${info.palace}宫（${info.palaceWuXing}），即本宫卦「${pureName}」（六爻不变）。`
    : `下${lower}上${upper} → ${name}。属${info.palace}宫（${info.palaceWuXing}）：由本宫卦「${pureName}」${palacePath(info.position)}而得，为${info.positionName}。`

  const shiYing = `${info.positionName}定世应：世在${LINE_ORDINALS[info.shi - 1]}、应在${LINE_ORDINALS[info.ying - 1]}（世应相隔三位）。`

  const inner = NAJIA[lower].inner
  const outer = NAJIA[upper].outer
  const naJia = `下卦${lower}（内卦）纳${inner[0].slice(0, 1)}：${inner.join('、')}；上卦${upper}（外卦）纳${outer[0].slice(0, 1)}：${outer.join('、')}。`

  const liuQin = `以宫五行「${info.palaceWuXing}」为我：` + details.map((detail, index) => {
    const branch = detail.ganZhi.slice(1, 2)
    const { rule } = liuQinDerivation(info.palaceWuXing, detail.wuXing)
    return `${LINE_ORDINALS[index]} ${detail.ganZhi}（${branch}${detail.wuXing}）${rule} → ${detail.liuQin}`
  }).join('；') + '。'

  const sixGod = `${dayGan}日从初爻起${gods[0]}，自下而上顺排：${gods.join('、')}。`

  return [
    { label: '八宫', detail: palace },
    { label: '世应', detail: shiYing },
    { label: '纳甲', detail: naJia },
    { label: '六亲', detail: liuQin },
    { label: '六神', detail: sixGod },
  ]
}
