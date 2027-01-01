/**
 * 六爻流派参考层：《增删卜易》口径（0.43.0 候选）。
 *
 * 定位：这是**独立于客观排盘层**的「传统流派解读」。`LiuyaoResult` 里的纳甲、六亲、世应、月建日辰、
 * 旺相休囚死、月破、旬空等字段仍是客观查表结果，不含吉凶；本模块按一部明确的主流典籍
 * 《增删卜易》（野鹤老人著、李文辉增删）把「取用神、看旺衰生克、暗动日破、应期候选」这套读法
 * 套用到本次卦象上，并把**每条规则的原文出处**一起输出，方便用户拿书核对。
 *
 * 纪律：
 * 1. 规则只来自已核对的原文（维基文库《增刪卜易》转录本，繁转简）；转录本自述未经精校，输出里如实标注。
 * 2. 只描述「按该书规则，这一爻/这一用神属于什么、书里怎么说」，倾向句一律写成「传统读法多视为…」，
 *    不写成对现实的断言或预测；末尾固定带免责说明。
 * 3. 纯函数、不碰 DOM / 存储 / 网络；返回 null 表示客观字段不足（旧调用没有月建日辰），此时不出参考层。
 */
import lunarPkg from 'lunar-javascript'
import type { LiuyaoLine, LiuyaoResult } from './types.js'

const { Solar } = lunarPkg as { Solar: any }

export const LIUYAO_READING_SCHOOL = '《增删卜易》（野鹤老人著、李文辉增删）口径'
export const LIUYAO_READING_SOURCE = '原文据维基文库《增刪卜易》转录本（繁转简；转录本自述未经精校，引用请以纸本为准）'
export const LIUYAO_READING_DISCLAIMER = '以上是按《增删卜易》的规则对本次卦象的套用结果，属传统民俗解读，不是对事实或未来的预测，也不构成决策依据；书中同类卦象的应验记载并不一致。'

const ZHI_WU_XING: Readonly<Record<string, string>> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}
/** 五行相生：木生火、火生土、土生金、金生水、水生木。 */
const SHENG: Readonly<Record<string, string>> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
/** 五行相克：木克土、土克水、水克火、火克金、金克木。 */
const KE: Readonly<Record<string, string>> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }
/** 地支六合：子丑、寅亥、卯戌、辰酉、巳申、午未（单测会用 ganzhi-utils.branchRelation 交叉核对）。 */
export const LIU_HE: Readonly<Record<string, string>> = {
  子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午',
}
/** 地支六冲：子午、丑未、寅申、卯酉、辰戌、巳亥（同上交叉核对）。 */
export const LIU_CHONG: Readonly<Record<string, string>> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
}

export type ReadingTendency = 'good' | 'bad' | 'mixed' | 'multi'

/** 一个被选中的用神（按方向可能取一爻，也可能两类并列，如感情未提供性别时妻财、官鬼并列）。 */
export interface YongItem {
  key: string
  label: string
  position: number
  /** 取用说明（含多现取舍规则） */
  rule: string
  /** 原文依据 */
  basis: string
}

/** 对单个用神的旺衰生克评估。 */
export interface YongEval {
  item: YongItem
  /** 旺相 / 休囚 */
  state: string
  moving: boolean
  /** 生用神或扶助用神的来源描述 */
  sheng: string[]
  /** 克用神的来源描述 */
  ke: string[]
  /** 旬空、月破、回头生克等附注 */
  notes: string[]
}

/** 全卦逐爻的流派标记（暗动、日破、冲空则实、旬空是否为空、月破是否为破）。 */
export interface LineMark {
  position: number
  name: string
  basis: string
}

/** 应期候选（传统规则的候选日期，不是预测）。 */
export interface YingQi {
  rule: string
  branch: string
  dates: string[]
  text: string
}

export interface LiuyaoSchoolReading {
  school: string
  direction: string
  /** 被选中的用神（1–2 个） */
  yong: YongItem[]
  /** 以第一个用神为准的元神 / 忌神 / 仇神五行与卦中对应六亲 */
  gods: { key: string; wuXing: string; liuQin: string | null; positions: number[] }[]
  marks: LineMark[]
  evals: YongEval[]
  tendency: ReadingTendency
  /** 常显的传统倾向与要点（每条自带「传统读法」限定语） */
  summary: string[]
  /** 明细：取用、生克来源、特殊规则 */
  details: string[]
  yingQi: YingQi[]
  /** 原文依据（章节 + 引文） */
  basis: string[]
  disclaimer: string
}

/**
 * 各询问方向按《用神章第八》取何爻为用神。
 * - 「综合 / 出行」取世爻属通行取用（《增删卜易》序以世爻为求测人自身，自占病看世爻旺相），标注为通行口径而非直接引文；
 * - 「感情」按性别分别取妻财（男占）或官鬼（女占），未提供性别时两者并列，不合并下结论。
 */
const YONG_RULES: Readonly<Record<string, { targets: { key: string; label: string; basis: string }[]; extra?: string }>> = {
  综合: {
    targets: [{ key: '世爻', label: '世爻（求测人自己）', basis: '通行取用：自占以世爻为主事爻（《增删卜易》序：「世临旬空月破」、自占病「若得世爻旺相或日月动爻生合世爻」）' }],
  },
  财运: {
    targets: [{ key: '妻财', label: '妻财爻', basis: '用神章第八：「占货财、珠宝、仓库一切使用之财物亦以妻财爻为用神」' }],
    extra: '用神章第八：兄弟爻「占财物以此为劫神」——卦中兄弟爻持世或发动时，传统视为求财有阻。',
  },
  事业: {
    targets: [{ key: '官鬼', label: '官鬼爻', basis: '用神章第八：「占功名、官府……皆以官鬼爻为用神」' }],
    extra: '用神章第八：子孙爻「为剥官之神……独占功名者忌之」——卦中子孙爻持世或发动时，传统视为于功名不利。',
  },
  感情: {
    targets: [
      { key: '妻财', label: '妻财爻（男占感情取此）', basis: '用神章第八：「占妻妾……皆以妻财爻为用神」' },
      { key: '官鬼', label: '官鬼爻（女占感情取此）', basis: '用神章第八：「妻占夫皆以官鬼爻为用神」' },
    ],
    extra: '未提供性别，妻财、官鬼两爻并列，按求测人性别取其一；本层不替用户合并下结论。',
  },
  健康: {
    targets: [{ key: '世爻', label: '世爻（自占病看世爻）', basis: '《增删卜易》序：自占病「若得世爻旺相或日月动爻生合世爻，或子孙持世，或子孙动于卦中……立保安康」' }],
    extra: '用神章第八：子孙爻「为解忧之神」，占医药以子孙爻为用神；官鬼爻在占病中传统上用来看病症。',
  },
  学业: {
    targets: [{ key: '父母', label: '父母爻（文书、试卷、书馆）', basis: '用神章第八：「占……章奏、文书及书馆文契也以父母爻为用神」' }],
    extra: '用神章第八：「占功名……皆以官鬼爻为用神」——若问的是名次、功名，传统兼看官鬼爻。',
  },
  出行: {
    targets: [{ key: '世爻', label: '世爻（出行之人）', basis: '通行取用：自占出行以世爻为主事爻' }],
    extra: '用神章第八：「舟车……以父母爻为用神」——传统兼看父母爻（车船行李）。',
  },
}

/** 旺衰排序分：旺 4、相 3、休 2、囚 1、死 0；无月令信息记 -1（不参与「择旺」比较时排最后）。 */
const STATE_RANK: Readonly<Record<string, number>> = { 旺: 4, 相: 3, 休: 2, 囚: 1, 死: 0 }

/** 取本地今天的 YYYY-MM-DD（不用 toISOString，避免东八区 0–8 点拿到 UTC 的昨天）。 */
function localTodayYmd(): string {
  const d = new Date()
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * 用神多现时的取舍（《用神元神忌神仇神章第九》占例）：
 * 「三重父母爻，当择其旺者而用之……若两爻俱动或都不发动，择其旺者而用之。如一爻动者，择其动者。」
 * 实现顺序：① 候选里恰好一爻发动 → 取动爻；② 否则取月令最旺者（并列时优先不空不破、再优先临月建或日辰、再优先发动、最后取爻位低者）。
 */
function pickAmong(candidates: LiuyaoLine[], monthZhi: string, dayZhi: string): { line: LiuyaoLine; rule: string } | null {
  if (candidates.length === 0) return null
  if (candidates.length === 1) return { line: candidates[0]!, rule: '卦中一位，即以此为用' }
  const moving = candidates.filter(line => line.moving)
  if (moving.length === 1) {
    return {
      line: moving[0]!,
      rule: `用神多现（第 ${candidates.map(l => l.position).join('、')} 爻），一爻发动者取动爻（用神元神忌神仇神章第九）`,
    }
  }
  const better = (a: LiuyaoLine, b: LiuyaoLine): number => {
    const rankA = STATE_RANK[a.yueState ?? ''] ?? -1
    const rankB = STATE_RANK[b.yueState ?? ''] ?? -1
    if (rankA !== rankB) return rankB - rankA
    const brokenA = (a.xunKong === true || a.yuePo === true) ? 1 : 0
    const brokenB = (b.xunKong === true || b.yuePo === true) ? 1 : 0
    if (brokenA !== brokenB) return brokenA - brokenB
    const onA = (a.ganZhi.slice(1) === monthZhi || a.ganZhi.slice(1) === dayZhi) ? 1 : 0
    const onB = (b.ganZhi.slice(1) === monthZhi || b.ganZhi.slice(1) === dayZhi) ? 1 : 0
    if (onA !== onB) return onB - onA
    if (a.moving !== b.moving) return a.moving ? -1 : 1
    return a.position - b.position
  }
  const sorted = [...candidates].sort(better)
  return {
    line: sorted[0]!,
    rule: `用神多现（第 ${candidates.map(l => l.position).join('、')} 爻），俱动或俱静者取其旺者（用神元神忌神仇神章第九）`,
  }
}

/** 从 fromYmd 次日起，在 maxDays 天内找出日支等于 branch 的最近 count 个公历日期（按正午取日支，避免晚子时歧义）。 */
export function nextDatesForBranch(branch: string, fromYmd: string, count = 2, maxDays = 60): string[] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromYmd)
  if (m === null) return []
  const start = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const pad = (n: number): string => String(n).padStart(2, '0')
  const out: string[] = []
  for (let i = 1; i <= maxDays && out.length < count; i += 1) {
    const d = new Date(start + i * 86_400_000)
    const y = d.getUTCFullYear()
    const mo = d.getUTCMonth() + 1
    const da = d.getUTCDate()
    const zhi = Solar.fromYmdHms(y, mo, da, 12, 0, 0).getLunar().getDayZhi() as string
    if (zhi === branch) out.push(`${y}-${pad(mo)}-${pad(da)}`)
  }
  return out
}

/**
 * 生成六爻流派参考。返回 null 表示该结果没有月建/日辰（旧版调用），无法按《增删卜易》评估旺衰。
 *
 * @param result 已装好的六爻盘（需含 monthGanZhi / dayGanZhi 与每爻 yueState / yuePo / riChong / xunKong）
 * @param options direction = 询问方向（决定取何爻为用神）；fromYmd = 应期候选的起算日（缺省本地今天）
 */
export function liuyaoSchoolReading(
  result: LiuyaoResult,
  options: { direction?: string; fromYmd?: string } = {},
): LiuyaoSchoolReading | null {
  if (result.monthGanZhi === undefined || result.dayGanZhi === undefined) return null
  const direction = (options.direction ?? '').trim() || '综合'
  const rulePack = YONG_RULES[direction] ?? YONG_RULES['综合']!
  const monthZhi = result.monthGanZhi.slice(1, 2)
  const dayZhi = result.dayGanZhi.slice(1, 2)
  const monthWx = ZHI_WU_XING[monthZhi] ?? ''
  const dayWx = ZHI_WU_XING[dayZhi] ?? ''
  const lines = result.lines
  const fromYmd = options.fromYmd ?? localTodayYmd()
  const lineOf = (position: number): LiuyaoLine | undefined => lines.find(line => line.position === position)

  // 1) 「有力」判定：月令旺相，或得日辰相生（暗动章占例：「虽则春令休囚，得日辰生之」）
  const strong = (line: LiuyaoLine): boolean =>
    line.yueState === '旺' || line.yueState === '相' || SHENG[dayWx] === line.wuXing

  // 2) 第一遍：先算出全卦哪些静爻逢日冲属于「暗动」（后面判旬空是否得动爻生扶时要用到全部暗动爻）
  const anDong = new Set<number>()
  for (const line of lines) {
    if (!line.moving && line.riChong === true && line.xunKong !== true && strong(line)) anDong.add(line.position)
  }

  // 3) 第二遍：逐爻生成流派标记（暗动章第二十二、日辰章第十七、旬空章第二十六）
  const marks: LineMark[] = []
  for (const line of lines) {
    const hasSupport = line.moving || strong(line)
      || lines.some(other => other.position !== line.position
        && (other.moving || anDong.has(other.position))
        && SHENG[other.wuXing] === line.wuXing)
    if (line.xunKong === true && line.riChong === true && !line.moving) {
      marks.push({ position: line.position, name: '冲空则实', basis: '日辰章第十七：「爻遇旬空，日辰冲起而有用，谓之冲空则实」' })
    } else if (line.riChong === true && !line.moving) {
      marks.push(strong(line)
        ? { position: line.position, name: '暗动', basis: '暗动章第二十二：「静爻旺相日辰冲之为暗动」；日辰章第十七：「爻之旺而静者冲之则为暗动，愈得其力」' }
        : { position: line.position, name: '日破', basis: '暗动章第二十二：「静爻休囚日辰冲之为破」；日辰章第十七：「爻之衰而静者冲之则谓日破，愈加无用」' })
    }
    if (line.xunKong === true) {
      marks.push(hasSupport
        ? { position: line.position, name: '旬空（不为空）', basis: '旬空章第二十六：「旺不为空，动不为空，有日建动爻生扶者不为空」' }
        : { position: line.position, name: '旬空（无气）', basis: '旬空章第二十六：旬空而无生扶者传统视为落空，「应乎填实之日」' })
    }
    if (line.yuePo === true) {
      marks.push(line.ganZhi.slice(1) === dayZhi
        ? { position: line.position, name: '月破（逢破不破）', basis: '日辰章第十七：「逢月破而不破」（月破之爻临日辰）' }
        : { position: line.position, name: '月破', basis: '旬空章第二十六占例：「目下月破……已出月矣，出月而不为破」' })
    }
  }

  // 4) 取用神（用神章第八 + 用神元神忌神仇神章第九的多现取舍）
  const yong: YongItem[] = []
  for (const target of rulePack.targets) {
    if (target.key === '世爻') {
      const shi = lines.find(line => line.shiYing === '世')
      if (shi !== undefined) yong.push({ key: '世爻', label: target.label, position: shi.position, rule: '世爻为求测人自己', basis: target.basis })
      continue
    }
    const picked = pickAmong(lines.filter(line => line.liuQin === target.key), monthZhi, dayZhi)
    if (picked !== null) yong.push({ key: target.key, label: target.label, position: picked.line.position, rule: picked.rule, basis: target.basis })
  }

  // 5) 元神 / 忌神 / 仇神（以第一个用神的五行为准；用神元神忌神仇神章第九：「元神，生用神之神即为元神。忌神克用神之爻也。仇神者克元神而生忌神也。」）
  const gods: LiuyaoSchoolReading['gods'] = []
  const liuQinOfWuXing = (wx: string): string | null => lines.find(line => line.wuXing === wx)?.liuQin ?? null
  const first = yong[0] === undefined ? undefined : lineOf(yong[0].position)
  if (first !== undefined) {
    const yuanWx = Object.keys(SHENG).find(wx => SHENG[wx] === first.wuXing)!
    const jiWx = Object.keys(KE).find(wx => KE[wx] === first.wuXing)!
    const chouWx = Object.keys(KE).find(wx => KE[wx] === yuanWx && SHENG[wx] === jiWx)!
    for (const [key, wuXing] of [['元神', yuanWx], ['忌神', jiWx], ['仇神', chouWx]] as const) {
      gods.push({ key, wuXing, liuQin: liuQinOfWuXing(wuXing), positions: lines.filter(line => line.wuXing === wuXing).map(line => line.position) })
    }
  }

  // 6) 逐个用神评估旺衰与生克来源（日辰章第十七、克处逢生章第十三）
  const evals: YongEval[] = yong.map(item => {
    const line = lineOf(item.position)!
    const sheng: string[] = []
    const ke: string[] = []
    const notes: string[] = []
    const branch = line.ganZhi.slice(1)
    if (branch === dayZhi) sheng.push('用神临日辰（日辰章第十七：「日辰为六爻之主宰」）')
    else if (SHENG[dayWx] === line.wuXing) sheng.push(`日辰${dayZhi}（${dayWx}）生用神`)
    else if (KE[dayWx] === line.wuXing) ke.push(`日辰${dayZhi}（${dayWx}）克用神`)
    if (line.yueState === '旺') sheng.push('用神当令（与月建同五行）')
    else if (SHENG[monthWx] === line.wuXing) sheng.push(`月建${monthZhi}（${monthWx}）生用神`)
    else if (KE[monthWx] === line.wuXing) ke.push(`月建${monthZhi}（${monthWx}）克用神`)
    for (const other of lines) {
      if (other.position === line.position) continue
      if (!other.moving && !anDong.has(other.position)) continue
      const how = other.moving ? '发动' : '暗动'
      if (SHENG[other.wuXing] === line.wuXing) sheng.push(`${other.liuQin}爻（第 ${other.position} 爻${how}）生用神`)
      else if (KE[other.wuXing] === line.wuXing) ke.push(`${other.liuQin}爻（第 ${other.position} 爻${how}）克用神`)
    }
    const changed = result.changedLines?.[line.position - 1]
    if (line.moving && changed !== undefined) {
      if (SHENG[changed.wuXing] === line.wuXing) sheng.push('动而化回头生（变爻生用神）')
      else if (KE[changed.wuXing] === line.wuXing) ke.push('动而化回头克（变爻克用神）')
    }
    const kongWuQi = line.xunKong === true && !line.moving && !strong(line) && sheng.length === 0
    if (line.xunKong === true) {
      notes.push(kongWuQi
        ? '用神旬空且无生扶：按旬空章视为落空，传统多待出空、填实之期'
        : '用神旬空，但旺、动或有生扶：按旬空章「不为空」论')
    }
    if (line.yuePo === true) {
      notes.push(branch === dayZhi
        ? '用神月破但临日辰：按日辰章「逢月破而不破」论'
        : '用神月破：出月后不以破论；应期参「月破喜填」')
    }
    return { item, state: line.yueState === '旺' || line.yueState === '相' ? '旺相' : '休囚', moving: line.moving, sheng, ke, notes }
  })

  // 7) 传统倾向（克处逢生章第十三：「大凡用神、元神克少生多为吉。忌神者以克少生多为凶」）
  let tendency: ReadingTendency = 'mixed'
  const summary: string[] = []
  if (evals.length === 0) {
    tendency = 'multi'
    summary.push(`卦中未见${rulePack.targets.map(t => t.label).join('、')}（用神不上卦），本批不展开伏神取用，仅列出卦中标记供参考。`)
  } else if (evals.length > 1) {
    tendency = 'multi'
    for (const e of evals) {
      summary.push(`${e.item.label}（第 ${e.item.position} 爻）：${e.state}、${e.moving ? '发动' : '安静'}；生 ${e.sheng.length} 处、克 ${e.ke.length} 处。`)
    }
    if (rulePack.extra !== undefined) summary.push(rulePack.extra)
  } else {
    const e = evals[0]!
    const kongWuQi = e.notes.some(n => n.includes('落空'))
    const score = e.sheng.length - e.ke.length + (e.state === '旺相' ? 1 : -1) - (kongWuQi ? 1 : 0)
    tendency = score >= 2 ? 'good' : score <= -2 ? 'bad' : 'mixed'
    summary.push(`用神取${e.item.label}（第 ${e.item.position} 爻，${e.state}、${e.moving ? '发动' : '安静'}）；生 ${e.sheng.length} 处、克 ${e.ke.length} 处。`)
    summary.push(tendency === 'good'
      ? '传统读法多视为所问易成、事有转机（克处逢生章：「用神、元神克少生多为吉」）。'
      : tendency === 'bad'
        ? '传统读法多视为所问难成、或需待时（用神克多生少、休囚或落空月破）。'
        : '生克大致相当，传统读法吉凶参半，多看用神能否得日辰、动爻生扶，以及出空、填实之期。')
    if (rulePack.extra !== undefined) summary.push(rulePack.extra)
  }

  // 8) 应期候选（各门类应期总注章；按 旬空 → 月破 → 发动 → 安静 的优先级取一组，属实现取舍）
  const yingQi: YingQi[] = []
  const pushQi = (rule: string, branch: string): void => {
    const dates = nextDatesForBranch(branch, fromYmd)
    yingQi.push({ rule, branch, dates, text: `${rule}：逢${branch}日${dates.length > 0 ? `（${dates.join('、')}）` : '（60 天内未出现）'}` })
  }
  for (const e of evals.slice(0, 1)) {
    const line = lineOf(e.item.position)!
    const branch = line.ganZhi.slice(1)
    const kongWuQi = e.notes.some(n => n.includes('落空'))
    if (kongWuQi) {
      pushQi('旬空最爱填冲·填实', branch)
      pushQi('旬空最爱填冲·冲空', LIU_CHONG[branch] ?? branch)
    } else if (line.yuePo === true && branch !== dayZhi) {
      pushQi('月破喜填·破而逢合', LIU_HE[branch] ?? branch)
      pushQi('月破喜填·填实', branch)
    } else if (line.moving) {
      pushQi('动而逢合逢值·逢合', LIU_HE[branch] ?? branch)
      pushQi('动而逢合逢值·逢值', branch)
    } else {
      pushQi('静而逢值逢冲·逢值', branch)
      pushQi('静而逢值逢冲·逢冲', LIU_CHONG[branch] ?? branch)
    }
  }

  const details: string[] = []
  for (const item of yong) details.push(`取用：${item.label} → 第 ${item.position} 爻（${item.rule}）`)
  for (const god of gods) {
    details.push(`${god.key}：五行属${god.wuXing}${god.liuQin !== null ? `（本卦为${god.liuQin}爻）` : ''}${god.positions.length > 0 ? `，在第 ${god.positions.join('、')} 爻` : '，本卦无此五行之爻'}`)
  }
  for (const e of evals) {
    if (e.sheng.length > 0) details.push(`生用神：${e.sheng.join('；')}`)
    if (e.ke.length > 0) details.push(`克用神：${e.ke.join('；')}`)
    details.push(...e.notes)
  }
  for (const mark of marks) details.push(`第 ${mark.position} 爻：${mark.name}`)

  return {
    school: LIUYAO_READING_SCHOOL,
    direction,
    yong,
    gods,
    marks,
    evals,
    tendency,
    summary,
    details,
    yingQi,
    basis: [
      ...rulePack.targets.map(t => t.basis),
      '用神元神忌神仇神章第九：「元神，生用神之神即为元神。忌神克用神之爻也。仇神者克元神而生忌神也。」',
      '暗动章第二十二：「静爻旺相日辰冲之为暗动，静爻休囚日辰冲之为破。」',
      '旬空章第二十六：「旺不为空，动不为空，有日建动爻生扶者不为空。」',
      '克处逢生章第十三：「大凡用神、元神克少生多为吉。忌神者以克少生多为凶。」',
      '各门类应期总注章：「静而逢值逢冲」「动而逢合逢值」「月破喜填」「旬空最爱填冲」。',
      LIUYAO_READING_SOURCE,
    ],
    disclaimer: LIUYAO_READING_DISCLAIMER,
  }
}

/** 把流派参考整理成给模型 / 文本渲染用的行（每行自带出处或限定语）。 */
export function liuyaoReadingLines(reading: LiuyaoSchoolReading): string[] {
  const out: string[] = [`【流派参考 · ${reading.school}｜民俗解读，非预测】`]
  out.push(`所问方向：${reading.direction}`)
  out.push(...reading.summary.map(text => `- ${text}`))
  if (reading.yingQi.length > 0) out.push(`应期候选（传统规则的候选日期，非预测）：${reading.yingQi.map(q => q.text).join('；')}`)
  out.push(...reading.details.map(text => `· ${text}`))
  out.push(`依据：${reading.basis.join(' ')}`)
  out.push(reading.disclaimer)
  return out
}
