/**
 * 盘面速览 / 证据卡（2026-12-31）。
 *
 * 把一次占卜/排盘的「盘面事实」与「依据（规则 / 口径 / 来源）」整理成一张可核对、可复制的卡片：
 * - rows：一眼能看的事实（卦名 / 动爻 / 世应 / 体用 / 落宫 / 命宫主星 / 流年等）；
 * - basis：这些事实怎么来的（起卦数值约定、京房八变、纳甲六亲六神规则、梅花取数、小六壬顺数、
 *   紫微农历年与闰月口径、对拍底本、灵签签库与随机方式）。
 * 只复述事实与规则，不判吉凶、不做解读（解读交给「怎么读」与「发给模型解读」）。
 *
 * 纯函数、无 DOM 依赖：客户端面板直接渲染，测试也能直接断言。
 */
import type { FortuneSign, LiuyaoResult, MeihuaResult, XiaoLiuRenResult, SolarTimeAdjustment, ZiweiChart } from './types.js'

export interface EvidenceRow {
  label: string
  value: string
}

export interface EvidenceCard {
  /** 卡片标题，如「六爻 · 盘面速览」 */
  title: string
  /** 速览行：盘面事实（label: value） */
  rows: EvidenceRow[]
  /** 依据：每条事实的规则 / 口径 / 来源 */
  basis: string[]
  /** 可复制纯文本：标题 + 速览行 + 依据 */
  text: string
}

/** 拼装卡片：text 由 title/rows/basis 生成，保证复制文本与展示内容一致。 */
function assemble(title: string, rows: EvidenceRow[], basis: string[]): EvidenceCard {
  const text = [`【${title}】`, ...rows.map(row => `${row.label}：${row.value}`), '依据：', ...basis.map(line => `- ${line}`)].join('\n')
  return { title, rows, basis, text }
}

/** 爻位名（自初爻起，与 src/najia.ts 的 LINE_ORDINALS 同序）。 */
const LINE_ORDINALS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const

/** 真太阳时/夏令时校正的依据行：有校正给 notes + 分钟数，否则说明按钟表时间。 */
function solarTimeBasis(solarTime: SolarTimeAdjustment | undefined, fallback: string): string {
  if (solarTime === undefined) return fallback
  return `真太阳时/夏令时校正：${solarTime.notes.join('；')}（合计 ${solarTime.deltaMinutes} 分钟）。`
}

/** 六爻 · 盘面速览。 */
export function liuyaoEvidenceCard(result: LiuyaoResult): EvidenceCard {
  const moving = result.movingLines.length === 0
    ? '无（静卦）'
    : result.movingLines.map(n => LINE_ORDINALS[n - 1] ?? `第${n}爻`).join('、')
  const rows: EvidenceRow[] = [
    { label: '起卦', value: result.random ? '程序摇卦' : '手报六爻数值' },
    { label: '本卦', value: `${result.original.name}（${result.palace}宫 · ${result.positionName}）` },
    ...(result.changed === undefined
      ? []
      : [{ label: '变卦', value: `${result.changed.name}${result.changedPalace === undefined ? '' : `（${result.changedPalace}宫）`}` }]),
    { label: '动爻', value: moving },
    { label: '世应', value: `世 ${result.shi} · 应 ${result.ying}` },
    { label: '六神起法', value: `日干 ${result.dayGan} 起六神` },
  ]
  const trace = Array.isArray(result.trace) ? result.trace : []
  const basis: string[] = [
    '起卦数值：6 老阴、7 少阳、8 少阴、9 老阳；6/9 为动爻（本卦 → 变卦）。',
    '八宫与世应：京房八变（本宫 → 一世 … → 游魂 → 归魂），世应位置随宫位定。',
    '纳甲：京房纳甲表；六亲按宫五行与爻支五行生克；六神按日干起（子时换日）。',
    trace.length === 0
      ? '推导链：本结果未带推导链（旧回放数据或未启用）。'
      : `推导链：共 ${trace.length} 步（${trace.map(step => step.label).join(' → ')}），可在下方「推导链」逐项核对。`,
    solarTimeBasis(result.solarTime, '未填经度：按钟表时间起卦（未做真太阳时校正）。'),
  ]
  return assemble('六爻 · 盘面速览', rows, basis)
}

/** 梅花易数 · 盘面速览。 */
export function meihuaEvidenceCard(result: MeihuaResult): EvidenceCard {
  const cast = result.castNumbers
  const modeText = result.mode === 'number'
    ? `报数起卦（上 ${cast === undefined ? '?' : String(cast.upper)}、下 ${cast === undefined ? '?' : String(cast.lower)}${cast !== undefined && cast.hourAdded > 0 ? `，动爻加时辰数 ${cast.hourAdded}` : ''}）`
    : '时间起卦'
  const rows: EvidenceRow[] = [
    { label: '起卦方式', value: modeText },
    { label: '起卦时间', value: `${result.solarText}（农历 ${result.lunarText} · ${result.shiChen}）` },
    { label: '本卦', value: `${result.original.name}（${result.original.upper}上${result.original.lower}下）` },
    { label: '互卦', value: result.mutual.name },
    { label: '变卦', value: result.changed.name },
    { label: '动爻', value: `第 ${result.movingLine} 爻` },
    { label: '体用', value: `体 ${result.ti}（${result.tiWuXing}）· 用 ${result.yong}（${result.yongWuXing}）· ${result.relation}` },
  ]
  const basis: string[] = [
    '时间起卦：年支序 + 农历月 + 日 = 上卦数，加时辰数 = 下卦数；各除 8 取余定上下卦（余 0 作 8），总数除 6 取余定动爻（余 0 作 6）。',
    '报数起卦：所报两数各除 8 定上下卦（余 0 作 8），合计算动爻（余 0 作 6）；「动爻加时辰数」为流派之别，默认不加。',
    '互卦取本卦二三四爻为下互、三四五爻为上互；变卦为动爻阴阳翻转。',
    '体用：动爻所在为用卦、另一为体卦；体用关系按五行生克（比和 / 生 / 克）给出。',
    solarTimeBasis(result.solarTime, '未填经度：按钟表时间起卦（未做真太阳时校正）。'),
  ]
  return assemble('梅花易数 · 盘面速览', rows, basis)
}

/** 小六壬 · 盘面速览。 */
export function xiaoliurenEvidenceCard(result: XiaoLiuRenResult): EvidenceCard {
  const steps = result.steps
    .map(step => `${step.label}：${step.from} → ${step.to}（第 ${step.position} 宫）`)
    .join('；')
  const rows: EvidenceRow[] = [
    { label: '起课时间', value: `${result.solarText}（农历 ${result.lunarText} · ${result.shiChen}）` },
    { label: '三步落宫', value: steps },
    { label: '落宫', value: `${result.result.name}（${result.result.wuXing} · ${result.result.direction}）` },
    { label: '主旨', value: result.result.summary },
  ]
  const basis: string[] = [
    '三步顺数六神：大安 → 留连 → 速喜 → 赤口 → 小吉 → 空亡；每步从上一落宫起数（月 → 日 → 时），轨迹可手算复核。',
    '闰月按本月计。',
    solarTimeBasis(result.solarTime, '未填经度：按钟表时间起课（未做真太阳时校正）。'),
  ]
  return assemble('小六壬 · 盘面速览', rows, basis)
}

/** 紫微盘面速览的输入上下文（面板上有、ZiweiChart 里没有的展示信息）。 */
export interface ZiweiEvidenceContext {
  /** 公历出生日期 YYYY-MM-DD */
  date?: string
  /** 出生小时（字符串或数字，原样展示） */
  hour?: string | number
  /** male / female */
  gender?: string
  /** split / current / next */
  leapRule?: string
}

/** 紫微斗数 · 盘面速览。 */
export function ziweiEvidenceCard(chart: ZiweiChart, context?: ZiweiEvidenceContext): EvidenceCard {
  const ming = chart.palaces.find(palace => palace.name === '命宫')
  const mingStars = (ming?.stars ?? [])
    .filter(star => star.type === '主星')
    .map(star => `${star.name}${star.brightness === undefined ? '' : `(${star.brightness})`}`)
    .join('、')
  const shen = chart.palaces.find(palace => palace.branch === chart.shenGong)
  const huaLines: string[] = []
  for (const palace of chart.palaces) {
    for (const star of palace.stars) {
      if (star.hua !== undefined && star.hua !== '') huaLines.push(`${star.name}化${star.hua}（${palace.name}）`)
    }
  }
  const selfCount = chart.palaces.reduce((sum, palace) => sum + (palace.selfHua === undefined ? 0 : palace.selfHua.length), 0)
  const feiCount = chart.palaces.reduce((sum, palace) => sum + (palace.feiHua === undefined ? 0 : palace.feiHua.length), 0)
  const genderText = context?.gender === undefined ? '' : ` · ${context.gender === 'female' ? '女' : '男'}`
  const birthText = context?.date === undefined
    ? undefined
    : `${context.date}${context.hour === undefined ? '' : ` ${String(context.hour)} 时`}${genderText}`
  const rows: EvidenceRow[] = [
    ...(birthText === undefined ? [] : [{ label: '出生', value: birthText }]),
    { label: '命宫', value: `${chart.mingGong}（${chart.mingGanZhi}）· ${mingStars === '' ? '无主星' : mingStars}` },
    { label: '身宫', value: `${chart.shenGong}${shen === undefined ? '' : `（${shen.name}）`}` },
    { label: '五行局', value: chart.wuXingJu },
    { label: '命主 / 身主', value: `${chart.mingZhu} / ${chart.shenZhu}` },
    ...(huaLines.length === 0 ? [] : [{ label: '生年四化', value: huaLines.join('；') }]),
    ...(chart.laiYinGong === undefined ? [] : [{ label: '来因宫', value: chart.laiYinGong }]),
    ...(chart.liuNian === undefined
      ? []
      : [{
          label: '流年',
          value: `${chart.liuNian.year} ${chart.liuNian.ganZhi}（虚岁 ${chart.liuNian.age}）· 流年命宫 ${chart.liuNian.mingGong} · 四化 ${chart.liuNian.siHua.lu}禄/${chart.liuNian.siHua.quan}权/${chart.liuNian.siHua.ke}科/${chart.liuNian.siHua.ji}忌`,
        }]),
    ...(chart.xiaoXian === undefined ? [] : [{ label: '小限', value: `${chart.xiaoXian.age} 岁在 ${chart.xiaoXian.branch}` }]),
    ...(selfCount + feiCount === 0 ? [] : [{ label: '自化 / 飞化', value: `自化 ${selfCount} 处 · 飞化 ${feiCount} 条` }]),
  ]
  const leapText = context?.leapRule === 'current'
    ? '全按本月'
    : context?.leapRule === 'next'
      ? '全按下月'
      : '折中法（初一至十五按本月、十六至三十按下月）'
  const basis: string[] = [
    '紫微以农历年干支起（正月初一换年），与八字的立春换年不同。',
    `闰月口径：${leapText}。`,
    '星曜、庙旺（仅主星）、四化、四层十二神、大限、流年、小限已与 iztro 2.7.1 逐盘对拍（0.40.0）；辅煞不标庙旺。',
    '大限：局数起运、每宫 10 年、阳男阴女顺 / 阴男阳女逆；流年命宫 = 流年地支所在宫；小限：年支三合起 1 岁宫、男顺女逆；自化/飞化按宫干四化，来因宫 = 宫干与生年干相同的宫。',
  ]
  return assemble('紫微斗数 · 盘面速览', rows, basis)
}

/** 观音灵签 · 签面速览。 */
export function lingqianEvidenceCard(sign: FortuneSign, question?: string, direction?: string): EvidenceCard {
  const rows: EvidenceRow[] = [
    { label: '签号', value: `第 ${sign.number} 签${sign.level === '' ? '' : ` · ${sign.level}`}` },
    { label: '签题', value: sign.title },
    ...(question === undefined || question.trim() === '' ? [] : [{ label: '所问', value: question.trim() }]),
    ...(direction === undefined || direction === '' ? [] : [{ label: '询问方向', value: direction }]),
  ]
  const basis: string[] = [
    '观音灵签 100 签离线签库（data/guanyin-100.json；来源见 assets/CREDITS.md）。',
    '抽签为程序随机，每次结果不同；签文为传统文本，不判吉凶。',
  ]
  return assemble('观音灵签 · 签面速览', rows, basis)
}
