/**
 * 梅花易数流派参考层：《梅花易数·体用总诀》口径（0.43.0 候选）。
 *
 * 定位：与六爻参考层一样，是**独立于客观排盘层**的「传统流派解读」：
 * `MeihuaResult` 的本/互/变卦、体用与五行关系仍是客观结构；本模块按《梅花易数》卷二
 * 〈体用总诀〉（原文据维基文库，公有领域，繁转简并校正转录本「干」为「乾」）套用其规则：
 * - 体用生克吉凶句（「体克用，诸事吉；用克体，诸事凶；体生用，有耗失之患；用生体，有进益之喜；体用比和，则百事顺遂」）；
 * - 体卦卦气盛衰（按起卦月建节气月：春震巽盛、坤艮衰；夏离盛、乾兑衰；秋乾兑盛、震巽衰；冬坎盛、离衰；四季月坤艮盛、坎衰）；
 * - 他卦（用卦、体互、用互、变卦）对体的生克与体党/用党计数（「体党多而体势盛，用党多则体势衰」）；
 * - 「互乃中间之应，变乃末后之期」「用吉变凶者，先吉后凶；用凶变吉者，先凶后吉」。
 *
 * 说明：体互/用互的划分按通行做法——动爻在下卦则下卦为用、上卦为体，下互为用互、上互为体互，动爻在上卦则反之；
 * 「体党/用党」按总诀举例（「卦体是金，而互变皆金，则是体之党多」）计他卦中与体/用同五行者个数。
 * 倾向句一律带「传统读法/民俗参考」限定，不作预测。
 */
import lunarPkg from 'lunar-javascript'
import { TRIGRAMS } from './gua.js'
import type { MeihuaResult } from './types.js'

const { Solar } = lunarPkg as { Solar: any }

export const MEIHUA_READING_SCHOOL = '《梅花易数·体用总诀》口径'
export const MEIHUA_READING_SOURCE = '原文据维基文库《梅花易数》卷二〈体用总诀〉（公有领域；繁转简，转录本「干」字按「乾」读）'
export const MEIHUA_READING_DISCLAIMER = '以上是按《梅花易数·体用总诀》的规则对本次卦象的套用结果，属传统民俗解读，不是对事实或未来的预测，也不构成决策依据。'

const SHENG: Readonly<Record<string, string>> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const KE: Readonly<Record<string, string>> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

type Season = '春' | '夏' | '秋' | '冬' | '四季月'
/** 月建地支 → 季节：寅卯春、巳午夏、申酉秋、亥子冬、辰戌丑未四季月（与八字月建同按节气月）。 */
const SEASON_BY_ZHI: Readonly<Record<string, Season>> = {
  寅: '春', 卯: '春', 巳: '夏', 午: '夏', 申: '秋', 酉: '秋', 亥: '冬', 子: '冬',
  辰: '四季月', 戌: '四季月', 丑: '四季月', 未: '四季月',
}
/** 体用总诀原文盛衰表：应体之卦气宜盛不宜衰。 */
const TI_SHENG: Readonly<Record<Season, readonly string[]>> = {
  春: ['震', '巽'], 夏: ['离'], 秋: ['乾', '兑'], 冬: ['坎'], 四季月: ['坤', '艮'],
}
const TI_SHUAI: Readonly<Record<Season, readonly string[]>> = {
  春: ['坤', '艮'], 夏: ['乾', '兑'], 秋: ['震', '巽'], 冬: ['离'], 四季月: ['坎'],
}

/** 他卦（用卦/体互/用互/变卦）与体卦的五行关系。 */
export type RelationToTi = '生体' | '克体' | '比和' | '体生' | '体克'
/** 体卦与用卦之间的关系类型（决定总诀吉凶句）。 */
export type TiYongRelation = '用生体' | '用克体' | '比和' | '体生用' | '体克用'

export interface OtherGua {
  label: '用卦' | '体互' | '用互' | '变卦'
  trigram: string
  wuXing: string
  relation: RelationToTi
}

export interface MeihuaSchoolReading {
  school: string
  monthBranch: string
  season: Season
  tiQi: '盛' | '衰' | '平'
  others: OtherGua[]
  tiDang: number
  yongDang: number
  tendency: 'good' | 'bad' | 'mixed'
  summary: string[]
  details: string[]
  basis: string[]
  disclaimer: string
}

/** 八卦名 → 五行（复用 gua.ts 的 TRIGRAMS 表，不另抄一份）。 */
function trigramWuXing(name: string): string {
  const found = TRIGRAMS.find(item => item.name === name)
  if (found === undefined) throw new Error(`unknown trigram: ${name}`)
  return found.wuXing
}

/** 他卦五行相对体卦五行的关系。 */
function relationToTi(otherWx: string, tiWx: string): RelationToTi {
  if (otherWx === tiWx) return '比和'
  if (SHENG[otherWx] === tiWx) return '生体'
  if (KE[otherWx] === tiWx) return '克体'
  if (SHENG[tiWx] === otherWx) return '体生'
  return '体克'
}

/** 体用关系类型（与 relationToTi 对称，但以「用对体」命名）。 */
function tiYongRelation(tiWx: string, yongWx: string): TiYongRelation {
  if (tiWx === yongWx) return '比和'
  if (SHENG[yongWx] === tiWx) return '用生体'
  if (KE[yongWx] === tiWx) return '用克体'
  if (SHENG[tiWx] === yongWx) return '体生用'
  return '体克用'
}

const TI_YONG_PHRASE: Readonly<Record<TiYongRelation, string>> = {
  用生体: '用生体，有进益之喜',
  用克体: '用克体，诸事凶',
  比和: '体用比和，则百事顺遂',
  体生用: '体生用，有耗失之患',
  体克用: '体克用，诸事吉',
}

/** 由起卦时刻（result.solarText + result.hour）取月建地支（按节气交节精确换月，与六爻月建同口径）。 */
export function meihuaMonthBranchOf(result: Pick<MeihuaResult, 'solarText' | 'hour'>): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(result.solarText)
  if (m === null) return '子'
  const lunar = Solar.fromYmdHms(Number(m[1]), Number(m[2]), Number(m[3]), result.hour, 0, 0).getLunar()
  return lunar.getMonthInGanZhiExact().slice(1, 2) as string
}

/**
 * 生成梅花流派参考（永远有值：月建可由 solarText + hour 还原）。
 *
 * @param result buildMeihua 的结果（时间起卦与报数起卦均可）
 */
export function meihuaSchoolReading(result: MeihuaResult): MeihuaSchoolReading {
  const monthBranch = meihuaMonthBranchOf(result)
  const season = SEASON_BY_ZHI[monthBranch] ?? '四季月'
  const tiName = result.ti
  const tiWx = result.tiWuXing
  const yongWx = result.yongWuXing
  const movingInLower = result.movingLine <= 3

  // 体互/用互：动爻在下卦 → 下卦为用、上卦为体；下互（2,3,4 爻）为用互，上互（3,4,5 爻）为体互。动爻在上卦反之。
  const tiHu = movingInLower ? result.mutual.upper : result.mutual.lower
  const yongHu = movingInLower ? result.mutual.lower : result.mutual.upper
  // 变卦由动爻所在之卦（用卦）变出：动爻在下卦 → 变卦下卦为用卦所变；在上卦 → 变卦上卦为所变。
  const changedTrigram = movingInLower ? result.changed.lower : result.changed.upper

  const otherSpecs: { label: OtherGua['label']; trigram: string }[] = [
    { label: '用卦', trigram: result.yong },
    { label: '体互', trigram: tiHu },
    { label: '用互', trigram: yongHu },
    { label: '变卦', trigram: changedTrigram },
  ]
  const others: OtherGua[] = otherSpecs.map(spec => {
    const wx = trigramWuXing(spec.trigram)
    return { label: spec.label, trigram: spec.trigram, wuXing: wx, relation: relationToTi(wx, tiWx) }
  })

  const tiQi: '盛' | '衰' | '平' = TI_SHENG[season].includes(tiName) ? '盛' : TI_SHUAI[season].includes(tiName) ? '衰' : '平'
  const tiDang = others.filter(item => item.wuXing === tiWx).length
  const yongDang = others.filter(item => item.wuXing === yongWx).length
  const base = tiYongRelation(tiWx, yongWx)
  const changedRel = others[3]!.relation

  // 倾向评分（透明加权，属本插件实现取舍，非古籍定分）：
  // 用生体/比和 +2、体克用 +1、体生用 -1、用克体 -2；体卦卦气盛 +1 / 衰 -1；体党多用党 +1 / 反之 -1；变卦生体或比和 +1、克体 -1。
  let score = base === '用生体' || base === '比和' ? 2 : base === '体克用' ? 1 : base === '体生用' ? -1 : -2
  if (tiQi === '盛') score += 1
  else if (tiQi === '衰') score -= 1
  if (tiDang > yongDang) score += 1
  else if (tiDang < yongDang) score -= 1
  if (changedRel === '生体' || changedRel === '比和') score += 1
  else if (changedRel === '克体') score -= 1
  const tendency: MeihuaSchoolReading['tendency'] = score >= 2 ? 'good' : score <= -2 ? 'bad' : 'mixed'

  const summary: string[] = [
    `体用关系：${base}（体 ${tiName}·${tiWx}，用 ${result.yong}·${yongWx}）。按体用总诀：「${TI_YONG_PHRASE[base]}」。`,
    `体卦卦气：${tiName}属${tiWx}，起卦月建 ${monthBranch} 月（${season}），按总诀盛衰表为「${tiQi}」${tiQi === '盛' ? '（体盛则吉）' : tiQi === '衰' ? '（体衰则凶）' : '（不盛不衰，以生克为主）'}。`,
    `他卦对体：${others.map(item => `${item.label}${item.trigram}（${item.wuXing}）${item.relation}`).join('；')}。`,
    `体党 ${tiDang} · 用党 ${yongDang}（体用总诀：「体党多而体势盛，用党多则体势衰」）。`,
    `互乃中间之应，变乃末后之期：变卦所变之卦 ${changedTrigram}（${trigramWuXing(changedTrigram)}）对体为「${changedRel}」${changedRel === '生体' || changedRel === '比和' ? '，末后之期对体有利（「用凶变吉者，先凶后吉」）' : changedRel === '克体' ? '，末后之期对体不利（「用吉变凶者，先吉后凶」）' : '，末后之期对体有耗（体生）或可制（体克），需合看中间互卦'}。`,
    `传统读法倾向：${tendency === 'good' ? '体用生克与卦气整体偏有利（民俗参考，非预测）' : tendency === 'bad' ? '体用生克与卦气整体偏不利（民俗参考，非预测）' : '吉凶参半，需结合互卦与变卦细看（民俗参考，非预测）'}。`,
  ]

  const details: string[] = [
    `起卦时刻：${result.solarText} ${String(result.hour).padStart(2, '0')} 时；月建 ${monthBranch} 月（${season}）`,
    `体卦 ${tiName}（${tiWx}）；用卦 ${result.yong}（${yongWx}）；动爻第 ${result.movingLine} 爻（在${movingInLower ? '下卦' : '上卦'}，故${movingInLower ? '上卦为体、下卦为用' : '下卦为体、上卦为用'}）`,
    `互卦 ${result.mutual.name}：体互 ${tiHu}（${trigramWuXing(tiHu)}）${relationToTi(trigramWuXing(tiHu), tiWx)}；用互 ${yongHu}（${trigramWuXing(yongHu)}）${relationToTi(trigramWuXing(yongHu), tiWx)}`,
    `变卦 ${result.changed.name}：用卦所变为 ${changedTrigram}（${trigramWuXing(changedTrigram)}），对体 ${changedRel}`,
    `倾向评分为本插件按总诀句意设的透明加权（${score >= 0 ? `+${score}` : score}），不是古籍定分`,
  ]

  return {
    school: MEIHUA_READING_SCHOOL,
    monthBranch,
    season,
    tiQi,
    others,
    tiDang,
    yongDang,
    tendency,
    summary,
    details,
    basis: [
      '体用总诀：「体卦为主，用卦为事，互卦为事之中间，刻应变卦为事之终。」',
      '体用总诀：「体克用，诸事吉；用克体，诸事凶；体生用，有耗失之患；用生体，有进益之喜；体用比和，则百事顺遂。」',
      '体用总诀：「应体之卦气宜盛不宜衰。盛者如春震、巽，秋乾、兑，夏离，冬坎，四季之月坤、艮是也；衰者，春坤、艮，秋震、巽，夏乾兑，冬离，四季之月坎是也。」',
      '体用总诀：「宜受他卦之生，不宜他卦之克。他卦者，谓用互变也。」',
      '体用总诀：「体党多而体势盛，用党多则体势衰。」',
      '体用总诀：「互乃中间之应，变乃末后之期。故用吉变凶者，先吉后凶；用凶变吉者，先凶后吉。」',
      MEIHUA_READING_SOURCE,
    ],
    disclaimer: MEIHUA_READING_DISCLAIMER,
  }
}

/** 把梅花流派参考整理成给模型 / 文本渲染用的行。 */
export function meihuaReadingLines(reading: MeihuaSchoolReading): string[] {
  const out: string[] = [`【流派参考 · ${reading.school}｜民俗解读，非预测】`]
  out.push(...reading.summary.map(text => `- ${text}`))
  out.push(...reading.details.map(text => `· ${text}`))
  out.push(`依据：${reading.basis.join(' ')}`)
  out.push(reading.disclaimer)
  return out
}
