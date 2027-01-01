/**
 * 占卜结果 → 发给模型的解读请求（0.25.0）。
 *
 * 纯函数：把盘面结果整理成一段自包含的提问文本，用户点「发给模型解读」或
 * 输入框旁的「占卜问」时，写入对话输入框并发送；模型据此解读，不再依赖
 * 用户复述盘面。
 *
 * 口径：只给盘面事实与读法框架，明确要求模型"不下吉凶结论、不替用户做决定"，
 * 与 SKILL / reading-guide 的边界一致。
 */
import type { FortuneSign, LiuyaoResult, MeihuaResult, XiaoLiuRenResult, ZiweiChart } from './types.js'
import type { PersonalDayInsight } from './my-almanac-core.js'
import type { PickPlanResult } from './pick-workbench-core.js'
import type { HourRhythm } from './hour-rhythm-core.js'
import { zhouyiReadingText } from './zhouyi.js'

/** 询问方向选项（界面下拉与 prompt 共用一份，不两处维护）。 */
export const DIVINATION_DIRECTIONS = ['综合', '财运', '事业', '感情', '健康', '学业', '出行'] as const
export type DivinationDirection = typeof DIVINATION_DIRECTIONS[number]

/** 问事类占卜的上下文：所问之事（可空）与询问方向（默认综合）。 */
export interface AskContext {
  question?: string
  direction?: string
}

/** 把上下文整理成两行（所问之事 / 询问方向）；未填写时明确说明而不是省略。 */
function contextLines(context?: AskContext): string[] {
  const question = (context?.question ?? '').trim()
  const direction = (context?.direction ?? '').trim() || '综合'
  return [
    question === '' ? '所问之事：未填写（可先按盘面作一般解读）' : `所问之事：${question}`,
    `询问方向：${direction}`,
  ]
}

/** 各 prompt 统一的收尾要求（含上下文时优先围绕所问与方向）。 */
const COMMON_TAIL = '请按传统读法来解读：先说明盘面怎么看（关键位置与关系），再结合传统说法谈理解；'
  + '不同流派如有差异请并列说明。盘面信息不足以回答时请直接说明看不出来，不要编造。'
  + '不要断言吉凶、不要替我做决定，仅供娱乐与参考。'

/** 六爻：本卦/变卦、动爻、世应、六爻纳甲六亲六神。 */
export function liuyaoAskPrompt(result: LiuyaoResult, context?: AskContext, schoolReadingLines?: string[]): string {
  const lines: string[] = []
  lines.push('请帮我解读这一卦（六爻）。')
  lines.push(...contextLines(context))
  lines.push(`起卦方式：${result.random ? '程序摇卦' : '按所报爻值装卦'}`)
  lines.push(`本卦：${result.original.name}（上${result.original.upper}下${result.original.lower}；${result.palace}宫·${result.palaceWuXing}；${result.positionName}）`)
  if (result.changed !== undefined) {
    lines.push(`变卦：${result.changed.name}（上${result.changed.upper}下${result.changed.lower}${result.changedPalace !== undefined ? `；${result.changedPalace}宫` : ''}）`)
  } else {
    lines.push('变卦：无（六爻皆静）')
  }
  lines.push(`动爻：${result.movingLines.length > 0 ? `第 ${result.movingLines.join('、')} 爻` : '无'}`)
  lines.push(`世应：世在第 ${result.shi} 爻，应在第 ${result.ying} 爻；起六神日干：${result.dayGan}`)
  if (result.monthGanZhi !== undefined || result.dayGanZhi !== undefined) {
    lines.push(`月建 / 日辰：${result.monthGanZhi !== undefined ? `月建 ${result.monthGanZhi}` : ''}${result.monthGanZhi !== undefined && result.dayGanZhi !== undefined ? '，' : ''}${result.dayGanZhi !== undefined ? `日辰 ${result.dayGanZhi}（旬空 ${result.xunKong ?? ''}）` : ''}`)
  }
  lines.push('六爻（自下而上：爻位 阴阳 纳甲 五行 六亲 六神 世应 [客观标记]）：')
  for (const line of result.lines) {
    const marks = [
      line.yueState !== undefined ? `月令${line.yueState}` : '',
      line.yuePo === true ? '月破' : '',
      line.xunKong === true ? '旬空' : '',
      line.riChong === true ? '逢日冲' : '',
    ].filter(Boolean).join('、')
    lines.push(`  ${line.position}. ${line.yinYang}${line.moving ? '（动）' : ''} ${line.ganZhi} ${line.wuXing} ${line.liuQin} ${line.liuShen}${line.shiYing !== undefined ? ` ${line.shiYing}` : ''}${marks !== '' ? ` [${marks}]` : ''}`)
  }
  if (result.changedLines !== undefined && result.changedLines.length > 0) {
    lines.push('变卦六爻（自下而上）：')
    result.changedLines.forEach((line, index) => {
      lines.push(`  ${index + 1}. ${line.ganZhi} ${line.wuXing} ${line.liuQin}`)
    })
  }
  const zhouyi = zhouyiReadingText(result.original.name, result.movingLines)
  if (zhouyi !== '') {
    lines.push('周易经文：')
    for (const line of zhouyi.split('\n')) lines.push(`  ${line}`)
  }
  if (result.solarTime !== undefined && result.solarTime.notes.length > 0) {
    lines.push(`真太阳时校正：${result.solarTime.notes.join('；')}`)
  }
  if (schoolReadingLines !== undefined && schoolReadingLines.length > 0) {
    lines.push('')
    lines.push(...schoolReadingLines)
    lines.push('转述以上流派参考时，请说明所属典籍口径，并强调它是传统民俗参考、不是对未来的预测。')
  }
  lines.push(COMMON_TAIL)
  return lines.join('\n')
}

/** 梅花易数：本互变三卦、体用、动爻、起卦数。 */
export function meihuaAskPrompt(result: MeihuaResult, context?: AskContext, schoolReadingLines?: string[]): string {
  const lines: string[] = []
  lines.push('请帮我解读这一次梅花易数起卦。')
  lines.push(...contextLines(context))
  lines.push(`起卦时间：${result.solarText} ${result.hour} 时（${result.lunarText} ${result.shiChen}）`)
  // 报数起卦（0.38.0）：说明两个数与动爻是否加时辰；旧回放数据无 mode 字段按时间起卦
  const cast = result.mode === 'number' ? result.castNumbers : undefined
  if (cast !== undefined) {
    lines.push(`起卦方式：报数起卦——上卦数 ${cast.upper}，下卦数 ${cast.lower}，动爻${cast.hourAdded > 0 ? `加时辰数 ${cast.hourAdded}` : '未加时辰数'}`)
  } else {
    lines.push(`起卦数：年支${result.yearBranch}=${result.numbers.year}，月=${result.numbers.month}，日=${result.numbers.day}，时=${result.numbers.hour}；上卦和 ${result.numbers.upperSum}，总数 ${result.numbers.totalSum}`)
  }
  lines.push(`本卦：${result.original.name}（上${result.original.upper}下${result.original.lower}）`)
  lines.push(`互卦：${result.mutual.name}（上${result.mutual.upper}下${result.mutual.lower}）`)
  lines.push(`变卦：${result.changed.name}（上${result.changed.upper}下${result.changed.lower}）`)
  lines.push(`动爻：第 ${result.movingLine} 爻`)
  lines.push(`体用：体卦 ${result.ti}（${result.tiWuXing}），用卦 ${result.yong}（${result.yongWuXing}），体用关系：${result.relation}`)
  const zhouyi = zhouyiReadingText(result.original.name, [result.movingLine])
  if (zhouyi !== '') {
    lines.push('周易经文：')
    for (const line of zhouyi.split('\n')) lines.push(`  ${line}`)
  }
  if (result.solarTime !== undefined && result.solarTime.notes.length > 0) {
    lines.push(`真太阳时校正：${result.solarTime.notes.join('；')}`)
  }
  if (schoolReadingLines !== undefined && schoolReadingLines.length > 0) {
    lines.push('')
    lines.push(...schoolReadingLines)
    lines.push('转述以上流派参考时，请说明所属典籍口径，并强调它是传统民俗参考、不是对未来的预测。')
  }
  lines.push(COMMON_TAIL)
  return lines.join('\n')
}

/** 小六壬：落宫、断语、三步推演轨迹。 */
export function xiaoliurenAskPrompt(result: XiaoLiuRenResult, context?: AskContext): string {
  const lines: string[] = []
  lines.push('请帮我解读这一次小六壬起课。')
  lines.push(...contextLines(context))
  lines.push(`起课时间：${result.solarText} ${result.lunarText} ${result.shiChen}（${result.hour} 时）`)
  lines.push(`落宫：${result.result.name}（${result.result.wuXing} · ${result.result.direction} · ${result.result.color}）`)
  lines.push(`主旨：${result.result.summary}`)
  lines.push(`断语：${result.result.verse}`)
  lines.push('推演轨迹（可手算复核）：')
  for (const step of result.steps) {
    lines.push(`  ${step.label}：${step.detail} → ${step.to}（第 ${step.position} 宫）`)
  }
  if (result.solarTime !== undefined && result.solarTime.notes.length > 0) {
    lines.push(`真太阳时校正：${result.solarTime.notes.join('；')}`)
  }
  lines.push(COMMON_TAIL)
  return lines.join('\n')
}

/** 紫微斗数：命身宫/五行局/十二宫星曜与四化。 */
export function ziweiAskPrompt(chart: ZiweiChart): string {
  const lines: string[] = []
  lines.push('请帮我解读这张紫微斗数命盘。')
  lines.push(`命宫：${chart.mingGong}（${chart.mingGanZhi}）；身宫：${chart.shenGong}；五行局：${chart.wuXingJu}；命主：${chart.mingZhu}；身主：${chart.shenZhu}`)
  lines.push('十二宫（宫名（地支·宫干支）：星曜）：')
  for (const palace of chart.palaces) {
    const stars = palace.stars.length === 0
      ? '（空宫）'
      : palace.stars.map(star => `${star.name}${star.brightness === undefined ? '' : `（${star.brightness}）`}${star.hua !== undefined && star.hua !== '' ? `化${star.hua}` : ''}`).join('、')
    const gods = [
      palace.daxian === undefined ? '' : `大限${palace.daxian}岁`,
      palace.changSheng === undefined ? '' : `长生${palace.changSheng}`,
      palace.boShi === undefined ? '' : `博士${palace.boShi}`,
      palace.jiangQian === undefined ? '' : `将前${palace.jiangQian}`,
      palace.suiQian === undefined ? '' : `岁前${palace.suiQian}`,
    ].filter(item => item !== '').join(' ')
    lines.push(`  ${palace.name}（${palace.branch}·${palace.ganZhi}）：${stars}${gods === '' ? '' : `；${gods}`}`)
    const selfHua = palace.selfHua === undefined ? '' : `自化${palace.selfHua.join('/')}`
    const feiHua = palace.feiHua === undefined ? '' : palace.feiHua.map(item => `飞${item.hua}→${item.target}（${item.star}）`).join('、')
    if (selfHua !== '' || feiHua !== '') lines.push(`    ${[selfHua, feiHua].filter(item => item !== '').join('；')}`)
  }
  if (chart.laiYinGong !== undefined) lines.push(`来因宫：${chart.laiYinGong}`)
  if (chart.liuNian !== undefined) {
    const hua = chart.liuNian.siHua
    lines.push(`流年：${chart.liuNian.year} ${chart.liuNian.ganZhi}（虚岁 ${chart.liuNian.age}）；流年命宫 ${chart.liuNian.mingGong}；流年四化 ${hua.lu}禄/${hua.quan}权/${hua.ke}科/${hua.ji}忌${chart.xiaoXian === undefined ? '' : `；小限 ${chart.xiaoXian.age} 岁在 ${chart.xiaoXian.branch}`}`)
  }
  lines.push('注：本盘只排命身宫、十二宫、主星（含庙旺利陷）、四化、四层十二神、大限、流年与小限，不含格局，请不要臆造这些内容。')
  lines.push(COMMON_TAIL)
  return lines.join('\n')
}

/** 观音灵签：签号/等级/签题/签诗/浅释/象辞/分项/所问/询问方向。 */
export function lingqianAskPrompt(sign: FortuneSign, question?: string, direction?: string): string {
  const lines: string[] = []
  lines.push('请帮我解读这支观音灵签。')
  lines.push(`所问之事：${typeof question === 'string' && question.trim() !== '' ? question.trim() : '未填写（可先按签文作一般解读）'}`)
  lines.push(`询问方向：${typeof direction === 'string' && direction.trim() !== '' ? direction.trim() : '综合'}`)
  lines.push(`第 ${sign.number} 签${sign.level !== '' ? ` · ${sign.level}` : ''}　签题：${sign.title}`)
  lines.push('签诗：')
  for (const line of sign.poem) lines.push(`  ${line}`)
  if (sign.gloss !== '') lines.push(`浅释：${sign.gloss}`)
  if (sign.xiang !== '') lines.push(`象曰：${sign.xiang}`)
  if (sign.items.length > 0) {
    lines.push(`分项：${sign.items.map(item => `${item.key}：${item.value}`).join('；')}`)
  }
  if (typeof question === 'string' && question.trim() !== '') lines.push(`所问：${question.trim()}`)
  lines.push(COMMON_TAIL)
  return lines.join('\n')
}

/** 我的黄历（0.32.0）：把某日与本人/亲友的关系事实整理成发给模型的提问文本。 */
export function myAlmanacPrompt(insight: PersonalDayInsight): string {
  const lines: string[] = []
  lines.push('请帮我看看这一天在「我的黄历」传统口径下与我和家人的关系，只讲传统说法与注意点，不断吉凶、不做确定预言。')
  lines.push(`日期：${insight.date}　日干支：${insight.dayGanZhi}（天干${insight.dayWuXing.gan}、地支${insight.dayWuXing.zhi}）`)
  if (insight.self !== undefined) {
    const s = insight.self
    lines.push(`本人：生肖 ${s.zodiac}，日主 ${s.dayMaster}（五行属${s.dayMasterWuXing}）`)
    lines.push(`今日天干对本人日主的十神：${s.tenGod}（传统象征：${s.tenGodNote}）`)
    lines.push(`地支关系：${s.yearRelation.text}；${s.dayBranchRelation.text}`)
    if (s.xiYongNote !== undefined) lines.push(`喜用核对：${s.xiYongNote}`)
    // 犯太岁（0.38.0，可选）：只列传统说法
    if (s.taiSui !== undefined) {
      lines.push(s.taiSui.isFan
        ? `流年太岁：${s.taiSui.yearGanZhi}（${s.taiSui.taiSuiZodiac}年），本人${s.taiSui.relations.join('、')}`
        : `流年太岁：${s.taiSui.yearGanZhi}（${s.taiSui.taiSuiZodiac}年），本人不犯太岁`)
    }
  } else {
    lines.push('本人档案：未填写出生日期')
  }
  if (insight.relatives.length > 0) {
    lines.push(`亲友关系：${insight.relatives.map(r => `${r.label}（肖${r.zodiac}）${r.relation ?? '无特殊冲合'}`).join('；')}`)
    const fans = insight.relatives.filter(r => r.taiSui?.isFan === true)
    if (fans.length > 0) {
      lines.push(`流年犯太岁：${fans.map(r => `${r.label}（${(r.taiSui?.relations ?? []).join('、')}）`).join('；')}`)
    }
  }
  lines.push('补充说明：生肖按立春换年柱口径；若解释喜用神请说明流派差异，不要把十神或六冲直接翻译成“必凶/必吉”；犯太岁只列地支关系，「安太岁」是民俗，不要说成必有灾祸。')
  lines.push(COMMON_TAIL)
  return lines.join('\n')
}


/** 大事择日工作台（0.33.0）：把候选日与透明打分依据整理成发给模型的对比提问文本。 */
export function pickPlanAskPrompt(result: PickPlanResult): string {
  const lines: string[] = []
  lines.push('请帮我对比这几个择日候选日，按传统黄历依据讲清各自适合/需注意的点，给一个偏向建议即可，不要断言“一定吉/一定凶”。')
  lines.push(`事项：${result.event}（黄历词条：${result.resolvedTerms.join(' / ')}）`)
  lines.push(`范围：${result.rangeStart} 至 ${result.rangeEnd}（共 ${result.totalDays} 天，进入打分 ${result.totalCandidates} 天）`)
  if (result.participants.length > 0) {
    lines.push(`参与者：${result.participants.map(p => `${p.label}（${p.branch}）`).join('、')}`)
  }
  lines.push(`硬条件：${result.options.avoidClash ? '避开冲参与者生肖' : '不剔除冲生肖日'}；${result.options.requireYi ? '只要黄历宜该事项' : '允许黄历未明确日'}；${result.options.weekendOnly ? '只要周末' : result.options.preferWeekend ? '偏好周末' : '不限周末'}`)
  lines.push('候选日（按透明分值降序）：')
  result.candidates.slice(0, 3).forEach((c, i) => {
    lines.push(`${i + 1}. ${c.date} ${c.weekday} · ${c.dayGanZhi}日 · 建除${c.zhiXing} · ${c.tianShenType}（${c.tianShen}）· ${c.score} 分`)
    lines.push(`   依据：${c.factors.map(f => `${f.label}（${f.points >= 0 ? '+' : ''}${f.points}）`).join('；')}`)
    if (c.luckyHours.length > 0) lines.push(`   传统吉时：${c.luckyHours.map(h => h.label).join('、')}`)
    if (c.notes.length > 0) lines.push(`   注意：${c.notes.join('；')}`)
  })
  lines.push('说明：分值只是本插件列出的传统依据加权（黄历宜忌、黄道黑道、建除口诀、吉时、周末与生肖冲合），不是概率或保证；生肖按立春口径；请结合我的实际安排给出取舍建议，并提醒哪些只是传统说法。')
  lines.push(COMMON_TAIL)
  return lines.join('\n')
}


/** 今日 12 时辰节律带（0.34.0）：整理成发给模型的「按传统时辰说法帮我安排今天」提问文本。 */
export function hourRhythmPrompt(rhythm: HourRhythm): string {
  const lines: string[] = []
  lines.push('请按传统时辰说法帮我看看这一天 12 个时辰的节奏，结合我当天的日程给一点安排建议（哪些时段适合重要沟通、哪些时段留意），只讲传统说法与注意事项，不断吉凶、不做确定预言。')
  lines.push(`日期：${rhythm.date}`)
  if (rhythm.luckyWindows.length > 0) {
    lines.push(`黄道吉时窗口（按值日天神黄道/黑道合并相邻时辰）：${rhythm.luckyWindows.map(w => w.label).join('；')}`)
  } else {
    lines.push('黄道吉时窗口：今日 12 时辰无黄道吉时（按值日天神）')
  }
  if (rhythm.allDayEvents.length > 0) lines.push(`全天日程：${rhythm.allDayEvents.map(e => e.title).join('、')}`)
  lines.push('12 时辰：')
  for (const cell of rhythm.cells) {
    const slotText = cell.slots.map(s => `${s.start} ${s.ganZhi} ${s.tianShen}（${s.tianShenType}·${s.tianShenLuck}）宜：${s.yi.length > 0 ? s.yi.join('、') : '无'}；忌：${s.ji.length > 0 ? s.ji.join('、') : '无'}`).join(' ｜ ')
    const personal = cell.personal !== undefined && cell.personal.notes.length > 0 ? ` ｜ ${cell.personal.notes.join('；')}` : ''
    const events = cell.events.length > 0 ? ` ｜ 我的日程：${cell.events.map(e => `${e.time} ${e.title}`).join('、')}` : ''
    lines.push(`  ${cell.label}（${cell.range}）${cell.lucky ? '黄道吉时' : '黑道'}${personal}${events}`)
    lines.push(`    ${slotText}`)
  }
  lines.push('说明：时辰吉凶只按黄历值日天神黄道/黑道；冲合按地支六冲/六合/三合，生肖按立春口径；子时含早子（00:00–01:00）与晚子（23:00–24:00）两条。请把日程放进对应时辰里给建议，但不要断言“这个时辰一定凶/一定发大财”。')
  lines.push(COMMON_TAIL)
  return lines.join('\n')
}
