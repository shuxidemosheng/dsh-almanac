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
import { liuyaoBoardId, meihuaBoardId, xiaoliurenBoardId, ziweiBoardId, lingqianBoardId } from './board-id.js'

export interface EvidenceRow {
  label: string
  value: string
}

export interface EvidenceCard {
  /** 卡片标题，如「六爻 · 盘面速览」 */
  title: string
  /** 速览行：盘面事实（label: value） */
  rows: EvidenceRow[]
  /** 盘面明细（纯文本行，如六爻逐爻明细、紫微十二宫一览、灵签签诗；可无） */
  details?: string[]
  /** 依据：每条事实的规则 / 口径 / 来源 */
  basis: string[]
  /** 可复制纯文本：标题 + 盘面 ID + 速览行 + 明细 + 依据 */
  text: string
  /** 导出文件名基（不含扩展名），如 "liuyao-雷火丰" */
  fileBase: string
  /** 影子盘 ID（2026-12-31）：盘面确定性指纹，如 "zw-0a1b2c3d"（同输入同 ID，可核对同一张盘） */
  boardId: string
}

/** 拼装卡片：text 由 title/boardId/rows/details/basis 生成，保证复制文本与展示内容一致。 */
function assemble(title: string, rows: EvidenceRow[], basis: string[], details: string[] | undefined, fileBase: string, boardId: string): EvidenceCard {
  const parts: string[] = [`【${title}】`, `盘面 ID：${boardId}`, ...rows.map(row => `${row.label}：${row.value}`)]
  if (details !== undefined && details.length > 0) parts.push('详情：', ...details)
  parts.push('依据：', ...basis.map(line => `- ${line}`))
  return {
    title,
    rows,
    ...(details === undefined || details.length === 0 ? {} : { details }),
    basis,
    text: parts.join('\n'),
    fileBase,
    boardId,
  }
}

/** 导出用免责声明（与工具输出口径一致）。 */
export const EVIDENCE_DISCLAIMER = '传统术数 / 民俗内容，仅供娱乐与参考，不构成任何决策依据。'

/**
 * 把证据卡转成 Markdown（导出 .md 用）：
 * `# 标题`、速览列表、`## 详情`、`## 依据`、末尾免责引用。纯函数，便于测试。
 */
export function markdownOf(card: EvidenceCard): string {
  const lines: string[] = [`# ${card.title}`, '']
  lines.push(`- **盘面 ID**：${card.boardId}`)
  for (const row of card.rows) lines.push(`- **${row.label}**：${row.value}`)
  if (card.details !== undefined && card.details.length > 0) {
    lines.push('', '## 详情', '')
    for (const detail of card.details) lines.push(detail)
  }
  lines.push('', '## 依据', '')
  for (const line of card.basis) lines.push(`- ${line}`)
  lines.push('', `> ${EVIDENCE_DISCLAIMER}`)
  return `${lines.join('\n')}\n`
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
    ...(result.monthGanZhi !== undefined || result.dayGanZhi !== undefined
      ? [{
        label: '月建 / 日辰',
        value: [
          result.monthGanZhi !== undefined ? `月建 ${result.monthGanZhi}` : '',
          result.dayGanZhi !== undefined ? `日辰 ${result.dayGanZhi}${result.xunKong !== undefined ? `（旬空 ${result.xunKong}）` : ''}` : '',
        ].filter(Boolean).join(' · '),
      }]
      : []),
  ]
  const trace = Array.isArray(result.trace) ? result.trace : []
  const basis: string[] = [
    '起卦数值：6 老阴、7 少阳、8 少阴、9 老阳；6/9 为动爻（本卦 → 变卦）。',
    '八宫与世应：京房八变（本宫 → 一世 … → 游魂 → 归魂），世应位置随宫位定。',
    '纳甲：京房纳甲表；六亲按宫五行与爻支五行生克；六神按日干起（子时换日）。',
    '月建/日辰层（若列出）：月建按十二节交节时刻换月；月令旺相休囚死按「当令旺、令生相、生令休、克令囚、令克死」（四季月按土当令计，不分余气天数）；月破/日冲为地支六冲，旬空按日柱所在旬；只标客观关系，不断暗动、吉凶或应期。',
    trace.length === 0
      ? '推导链：本结果未带推导链（旧回放数据或未启用）。'
      : `推导链：共 ${trace.length} 步（${trace.map(step => step.label).join(' → ')}），可在下方「推导链」逐项核对。`,
    solarTimeBasis(result.solarTime, '未填经度：按钟表时间起卦（未做真太阳时校正）。'),
  ]
  const details: string[] = [
    '六爻明细（自下而上）：',
    ...result.lines.map(line =>
      `${LINE_ORDINALS[line.position - 1] ?? `第${line.position}爻`} ${line.description}（${line.value}）${line.moving ? ' 动' : ''} · 纳甲 ${line.ganZhi}（${line.wuXing}）· 六亲 ${line.liuQin} · 六神 ${line.liuShen}${line.shiYing === undefined ? '' : ` · ${line.shiYing}`}${line.yueState === undefined ? '' : ` · 月令${line.yueState}`}${line.yuePo === true ? ' · 月破' : ''}${line.xunKong === true ? ' · 旬空' : ''}${line.riChong === true ? ' · 逢日冲' : ''}`,
    ),
  ]
  return assemble('六爻 · 盘面速览', rows, basis, details, `liuyao-${result.original.name}`, liuyaoBoardId(result))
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
  const details: string[] = [
    `本卦 ${result.original.name}（${result.original.symbol}）六爻：${result.original.lines}（自下而上，1 阳 0 阴）`,
    `互卦 ${result.mutual.name}（${result.mutual.symbol}）：${result.mutual.lines}`,
    `变卦 ${result.changed.name}（${result.changed.symbol}）：${result.changed.lines}`,
  ]
  return assemble('梅花易数 · 盘面速览', rows, basis, details, `meihua-${result.original.name}`, meihuaBoardId(result))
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
  const details: string[] = [`落宫断语（通行本）：${result.result.verse}`]
  return assemble('小六壬 · 盘面速览', rows, basis, details, `xiaoliuren-${result.result.name}`, xiaoliurenBoardId(result))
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
  const details: string[] = chart.palaces.map(palace => {
    const stars = palace.stars
      .map(star => `${star.name}${star.brightness === undefined ? '' : `(${star.brightness})`}${star.hua === undefined ? '' : `化${star.hua}`}`)
      .join('、')
    const gods = [
      palace.daxian === undefined ? '' : `大限 ${palace.daxian}`,
      palace.changSheng === undefined ? '' : `长生${palace.changSheng}`,
      palace.boShi === undefined ? '' : `博士${palace.boShi}`,
      palace.jiangQian === undefined ? '' : `将前${palace.jiangQian}`,
      palace.suiQian === undefined ? '' : `岁前${palace.suiQian}`,
    ].filter(item => item !== '').join(' ')
    const hua = [
      palace.selfHua === undefined ? '' : `自化${palace.selfHua.join('/')}`,
      ...(palace.feiHua === undefined ? [] : palace.feiHua.map(item => `飞${item.hua}→${item.target}`)),
    ].filter(item => item !== '').join(' ')
    const starText = stars === '' ? '—' : stars
    return `${palace.name}（${palace.branch}·${palace.ganZhi}）：${starText}${gods === '' ? '' : ` ｜ ${gods}`}${hua === '' ? '' : ` ｜ ${hua}`}`
  })
  return assemble('紫微斗数 · 盘面速览', rows, basis, details, `ziwei-${context?.date ?? chart.mingGanZhi}`, ziweiBoardId(chart))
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
  const details: string[] = [
    `签诗：${sign.poem.join(' ')}`,
    `浅释：${sign.gloss}`,
    `象辞：${sign.xiang}`,
    ...sign.items.map(item => `${item.key}：${item.value}`),
  ]
  return assemble('观音灵签 · 签面速览', rows, basis, details, `lingqian-${sign.number}`, lingqianBoardId(sign))
}
