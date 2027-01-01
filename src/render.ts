/**
 * 工具输出的 markdown 渲染（output.render 用）。
 *
 * dsh 的 ContentBlock 没有 markdown 块类型，markdown 就是 { type: 'text' } 块。
 * render 必须是纯函数、不得抛错：宿主在回放旧调用参数时也会调用它，参数形状
 * 不匹配时宁可输出兜底文案也不能抛。
 */
import type { AlmanacDay, BaziChart, FortuneResult, GuaResult, MeihuaResult, LiuyaoResult, PickResult, RangeResult, XiaoLiuRenResult } from './types.js'
import { drawLines } from './gua.js'
import { describeCalendarEvent, type CalendarEvent } from './calendar-core.js'

/** 把免责声明折叠成一行引用块。 */
function disclaimerLine(disclaimer: string): string {
  return `> ${disclaimer}`
}

/** 真太阳时/夏令时校正说明（0.14.0）：有校正时返回一行文本，否则空串（旧数据/未校正）。 */
function solarTimeLine(adjustment: import('./types.js').SolarTimeAdjustment | undefined): string {
  if (adjustment === undefined || !Array.isArray(adjustment.notes) || adjustment.notes.length === 0) return ''
  return `**真太阳时校正**：${adjustment.notes.join('；')}`
}

/**
 * 客户端"复制摘要"用的紧凑纯文本（0.5.0）。
 *
 * 与 renderAlmanac 的区别：这里给的是人粘到聊天/笔记里的 4 行摘要，不带完整
 * 免责声明和纳音/彭祖/星宿这类细项。纯函数、不抛错，字段缺失时按空串降级。
 */
export function digestOf(value: AlmanacDay): string {
  const lines: string[] = []
  lines.push(`${value.date} ${value.weekday} · ${value.lunarText}`)
  lines.push(`干支 ${value.ganzhi.year}年 ${value.ganzhi.month}月 ${value.ganzhi.day}日 · 生肖 ${value.shengXiao}`)
  lines.push(`宜：${value.yi.join('、')}`)
  lines.push(`忌：${value.ji.join('、')}`)
  const extras: string[] = [`冲${value.chongSha.zodiac}煞${value.chongSha.sha}`]
  if (value.jieQi !== '') extras.push(value.jieQi)
  // 三伏 / 数九（0.38.0，可选；旧回放数据无此字段）：只在期内出现，与节气同属"今天处在什么时段"。
  if (typeof value.fu === 'string') extras.push(value.fu)
  if (typeof value.shuJiu === 'string') extras.push(value.shuJiu)
  extras.push(`下一节气 ${value.nextJieQi.name} ${value.nextJieQi.date}`)
  if (value.holiday !== undefined && typeof value.holiday === 'object') {
    const holiday = value.holiday
    if (holiday.status === '休') {
      const progress = holiday.dayIndex !== undefined && holiday.totalDays !== undefined
        ? ` 第${holiday.dayIndex}/${holiday.totalDays}天`
        : ''
      extras.push(`${holiday.label}假期${progress}`)
    } else {
      extras.push(`${holiday.label}调休上班`)
    }
  }
  lines.push(extras.join(' · '))
  return lines.join('\n')
}

/** almanac_today 的 markdown 渲染。 */
export function renderAlmanac(value: AlmanacDay): string {
  const lines: string[] = []
  lines.push(`## 📅 ${value.date} ${value.weekday} · ${value.lunarText}`)
  lines.push(`干支：${value.ganzhi.year}年 ${value.ganzhi.month}月 ${value.ganzhi.day}日 · 生肖：${value.shengXiao}`)
  const extras: string[] = []
  if (value.jieQi !== '') extras.push(`节气：${value.jieQi}`)
  // 今日物候（0.16.0，可选兼容旧回放数据）：如 "大雪 三候 · 荔挺出"
  if (typeof value.wuHou === 'string' && value.wuHou !== '') extras.push(`物候：${value.wuHou}`)
  // 三伏 / 数九（0.38.0，可选；旧回放数据无此字段）：只在期内出现。
  if (typeof value.fu === 'string') extras.push(value.fu)
  if (typeof value.shuJiu === 'string') extras.push(value.shuJiu)
  extras.push(`下一节气：${value.nextJieQi.name} (${value.nextJieQi.date})`)
  if (value.festivals.length > 0 || value.otherFestivals.length > 0) {
    const festivals = [...value.festivals, ...value.otherFestivals]
    extras.push(`节日：${festivals.join('、')}`)
  }
  // 节日习俗（0.6.0，可选；0.38.0 起主表节日也带习俗）：每个有讲头的节日补一句习俗
  if (value.folkFestivals !== undefined && Array.isArray(value.folkFestivals)) {
    for (const festival of value.folkFestivals) {
      extras.push(`${festival.name}：${festival.custom}`)
    }
  }
  // 法定节假日（0.5.0，可选）：estimated 年份必须显式标注，不能让人误当放假依据。
  if (value.holiday !== undefined && typeof value.holiday === 'object' && value.holiday !== null) {
    const holiday = value.holiday
    const estimated = holiday.source === 'estimated' ? '（预计，公告未发布）' : ''
    if (holiday.status === '休') {
      const progress = holiday.dayIndex !== undefined && holiday.totalDays !== undefined
        ? ` 第${holiday.dayIndex}/${holiday.totalDays}天`
        : ''
      extras.push(`法定：${holiday.label}假期${progress}${estimated}`)
    } else {
      extras.push(`法定：${holiday.label}调休上班${estimated}`)
    }
  }
  lines.push(extras.join(' · '))
  lines.push('')
  lines.push(`**宜**：${value.yi.join('、')}`)
  lines.push(`**忌**：${value.ji.join('、')}`)
  // 吉神宜趋 / 凶神宜忌（0.17.0，可选兼容旧回放数据）
  if (Array.isArray(value.jiShen) && value.jiShen.length > 0) {
    lines.push(`吉神宜趋：${value.jiShen.join('、')}`)
  }
  if (Array.isArray(value.xiongSha) && value.xiongSha.length > 0) {
    lines.push(`凶神宜忌：${value.xiongSha.join('、')}`)
  }
  // 程序员视角（0.5.0，可选字段）：防御式取数组，render 不得因字段形状异常抛错。
  if (value.devHints !== undefined && typeof value.devHints === 'object' && value.devHints !== null) {
    const yiHints = Array.isArray(value.devHints.yi) ? value.devHints.yi : []
    const jiHints = Array.isArray(value.devHints.ji) ? value.devHints.ji : []
    if (yiHints.length > 0 || jiHints.length > 0) {
      lines.push('')
      lines.push('**程序员视角**（娱乐映射，非工程建议）')
      if (yiHints.length > 0) lines.push(`宜：${yiHints.map(item => `${item.term}→${item.hint}`).join('　')}`)
      if (jiHints.length > 0) lines.push(`忌：${jiHints.map(item => `${item.term}→${item.hint}`).join('　')}`)
    }
  }
  // 单事项判定（event 参数命中时）：直接给结论行，时辰复核跟在其后。
  if (value.eventVerdict !== undefined && typeof value.eventVerdict === 'object') {
    const verdict = value.eventVerdict
    lines.push('')
    lines.push(`**事项判定：${verdict.verdict}**（${verdict.event}）— ${verdict.reason}`)
    if (verdict.hourCheck !== undefined && typeof verdict.hourCheck === 'object') {
      const hc = verdict.hourCheck
      lines.push(`　时辰复核：${hc.start} ${hc.name}时 → ${hc.verdict}（${hc.reason}）`)
    }
  }
  lines.push(`冲煞：冲${value.chongSha.zodiac}（${value.chongSha.desc}）煞${value.chongSha.sha}`)
  lines.push(`${value.tianShenType}（${value.tianShen}，${value.tianShenLuck}）· 值${value.zhiXing}日 · 空亡 ${value.xunKong}`)
  lines.push(`喜神 ${value.positions.xi} · 财神 ${value.positions.cai} · 福神 ${value.positions.fu}`)
  lines.push(`纳音：年${value.naYin.year} / 月${value.naYin.month} / 日${value.naYin.day}`)
  lines.push(`彭祖百忌：${value.pengZu.gan}；${value.pengZu.zhi}`)
  lines.push(`日禄 ${value.dayLu} · 胎神占方 ${value.positionTai}`)
  lines.push(`星宿：${value.xiu28.gong}方${value.xiu28.shou} · ${value.xiu28.xiu}${value.xiu28.zheng}${value.xiu28.animal}`)
  // 0.38.0 补全（可选兼容旧回放数据）：六曜 / 月相 / 九星 / 太岁方位 / 贵人方位，均为历法库直出，原文转述。
  if (typeof value.liuYao === 'string' && typeof value.yueXiang === 'string') {
    lines.push(`六曜：${value.liuYao} · 月相：${value.yueXiang}`)
  }
  if (value.nineStar !== undefined && typeof value.nineStar === 'object' && value.nineStar !== null) {
    lines.push(`九星：年${value.nineStar.year} 月${value.nineStar.month} 日${value.nineStar.day}`)
  }
  if (value.taiSui !== undefined && typeof value.taiSui === 'object' && value.taiSui !== null) {
    lines.push(`太岁方位：年${value.taiSui.year} 月${value.taiSui.month} 日${value.taiSui.day}`)
  }
  if (value.guiRen !== undefined && typeof value.guiRen === 'object' && value.guiRen !== null) {
    lines.push(`贵人方位：阳贵${value.guiRen.yang} 阴贵${value.guiRen.yin}`)
  }

  // 吉时栏：天神为吉的时辰合并成一行（times 来自库的 13 时辰数组）。
  if (Array.isArray(value.times) && value.times.length > 0) {
    const luckySlots = value.times.filter(slot => slot.tianShenLuck === '吉')
    lines.push(`吉时：${luckySlots.map(slot => `${slot.name}(${slot.start})`).join(' ') || '无'}`)
    const unluckySlots = value.times.filter(slot => slot.tianShenLuck !== '吉')
    lines.push(`凶时：${unluckySlots.map(slot => `${slot.name}(${slot.start})`).join(' ') || '无'}`)
  }
  // 指定时辰的完整宜忌（hour 参数命中时）。
  if (value.hourDetail !== undefined && typeof value.hourDetail === 'object') {
    const detail = value.hourDetail
    if (typeof detail.ganZhi === 'string') {
      // 该时辰的九星（0.38.0，可选兼容旧回放数据）
      const nineStarPart = typeof detail.nineStar === 'string' ? ` · 九星${detail.nineStar}` : ''
      lines.push('')
      lines.push(
        `**${detail.start} ${detail.name}时（${detail.ganZhi}）**：${detail.tianShenType}（${detail.tianShen}，${detail.tianShenLuck}）${nineStarPart}`,
      )
      lines.push(`宜：${Array.isArray(detail.yi) ? detail.yi.join('、') : ''}`)
      lines.push(`忌：${Array.isArray(detail.ji) ? detail.ji.join('、') : ''}`)
    }
  }
  // 今日一句（0.15.0，可选字段）：防御式判断，旧回放数据无该字段不渲染。
  if (value.quote !== undefined && typeof value.quote === 'object' && value.quote !== null
    && typeof value.quote.text === 'string' && value.quote.text !== '') {
    lines.push('')
    lines.push(`今日一句：「${value.quote.text}」—— ${typeof value.quote.source === 'string' ? value.quote.source : ''}`)
  }
  lines.push('')
  lines.push(disclaimerLine(value.disclaimer))
  return lines.join('\n')
}

/** bazi_chart 的 markdown 渲染。 */
export function renderBazi(value: BaziChart): string {
  const lines: string[] = []
  lines.push(`## 🎴 八字排盘 · ${value.solarText}`)
  lines.push(`农历 ${value.lunarText} · ${value.calendar === 'lunar' ? '农历输入' : '公历输入'} · 生肖 ${value.shengXiao}`)
  lines.push('')
  lines.push('| 柱 | 干支 | 五行 | 十神(干) | 纳音 |')
  lines.push('|---|---|---|---|---|')
  lines.push(`| 年柱 | ${value.pillars.year} | ${value.wuXing.year} | ${value.shiShenGan.year} | ${value.naYin.year} |`)
  lines.push(`| 月柱 | ${value.pillars.month} | ${value.wuXing.month} | ${value.shiShenGan.month} | ${value.naYin.month} |`)
  lines.push(`| 日柱 | ${value.pillars.day} | ${value.wuXing.day} | 日主 | ${value.naYin.day} |`)
  lines.push(`| 时柱 | ${value.pillars.time} | ${value.wuXing.time} | ${value.shiShenGan.time} | ${value.naYin.time} |`)
  lines.push('')
  const counts = value.wuXingCounts
  const bar = (n: number): string => '●'.repeat(n) + '○'.repeat(Math.max(0, 5 - n))
  lines.push(
    `五行：木 ${bar(counts.木)} ${counts.木} · 火 ${bar(counts.火)} ${counts.火} · 土 ${bar(counts.土)} ${counts.土}`
    + ` · 金 ${bar(counts.金)} ${counts.金} · 水 ${bar(counts.水)} ${counts.水}`,
  )
  lines.push(`胎元 ${value.taiYuan} · 命宫 ${value.mingGong} · 身宫 ${value.shenGong} · 子时流派 ${value.sect}`)
  // 旬空（0.38.0，可选兼容旧回放数据）：每柱所在旬的两个空亡地支，只列客观结果。
  if (value.xunKong !== undefined && typeof value.xunKong === 'object' && value.xunKong !== null) {
    lines.push(`旬空：年${value.xunKong.year} 月${value.xunKong.month} 日${value.xunKong.day} 时${value.xunKong.time}`)
  }

  if (value.yun !== undefined) {
    lines.push('')
    const dir = value.yun.forward ? '顺行' : '逆行'
    lines.push(
      `**大运（${dir}，${value.yun.startSolar} 起运，出生后 ${value.yun.startYearOffset} 年 ${value.yun.startMonthOffset} 月 ${value.yun.startDayOffset} 天）**`,
    )
    const rows = value.yun.dayun.map((dy) => {
      const label = dy.ganZhi === '' ? '（起运前）' : dy.ganZhi
      return `${label}：${dy.startAge}–${dy.endAge} 岁 (${dy.startYear}–${dy.endYear})`
    })
    lines.push(rows.join(' · '))
  }

  // 流年（0.6.0，可选）：只列客观干支与所属大运，不带任何吉凶措辞。
  if (value.liuNian !== undefined && Array.isArray(value.liuNian) && value.liuNian.length > 0) {
    lines.push('')
    lines.push('**流年**')
    const yearRows = value.liuNian.map((item) => {
      const daYun = item.daYunGanZhi === '' ? '起运前' : `大运${item.daYunGanZhi}`
      return `${item.year}(${item.age}岁) ${item.ganZhi}·${daYun}`
    })
    lines.push(yearRows.join('　'))
  }

  // 流月（0.42.0，可选）：只列客观干支/五行/十神与精确交节区间，不带吉凶措辞。
  if (value.liuYue !== undefined && Array.isArray(value.liuYue.items) && value.liuYue.items.length > 0) {
    lines.push('')
    lines.push(`**流月**（${value.liuYue.year} ${value.liuYue.ganZhi} 流年，立春至次年立春前按节换月；每段左闭右开，到下一节交节时刻止）`)
    for (const item of value.liuYue.items) {
      lines.push(`- ${item.jie}起 ${item.branch}月 **${item.ganZhi}**（${item.wuXing}，十神 ${item.shiShen}，虚岁 ${item.age}）：${item.startSolar} ～ ${item.endSolar}`)
    }
  }

  // 称骨（0.6.0，可选）：分项摊开，方便用户拿历书逐项核对。
  if (value.boneWeight !== undefined && typeof value.boneWeight === 'object') {
    const bone = value.boneWeight
    lines.push('')
    lines.push('**称骨**')
    lines.push(bone.items.map(item => `${item.label}${item.key} ${item.text}`).join('　'))
    lines.push(`合计 **${bone.totalText}**`)
    lines.push(`> ${bone.note}`)
  }

  // 合婚（0.6.0，可选）：只报关系与分布，不给"合不合"的结论。
  if (value.compatibility !== undefined && typeof value.compatibility === 'object') {
    const compat = value.compatibility
    lines.push('')
    lines.push(`**合婚**（对方 年柱 ${compat.partnerPillars.year} · 日柱 ${compat.partnerPillars.day}）`)
    const describePair = (label: string, pair: { self: string; partner: string; relation?: string; note: string }): string =>
      `${label}：${pair.self} × ${pair.partner}${pair.relation === undefined ? '' : `「${pair.relation}」`} —— ${pair.note}`
    lines.push(describePair('年支（生肖位）', compat.yearBranches))
    lines.push(describePair('日支（配偶宫）', compat.dayBranches))
    lines.push(compat.wuXingNote)
    for (const note of compat.notes ?? []) lines.push(`> ${note}`)
  }

  // 紫微（0.6.0，可选）：十二宫星曜一览，一宫一行。
  if (value.ziwei !== undefined && typeof value.ziwei === 'object') {
    const ziwei = value.ziwei
    lines.push('')
    lines.push(`**紫微**（${ziwei.wuXingJu} · 命宫 ${ziwei.mingGanZhi} · 身宫 ${ziwei.shenGong} · 命主 ${ziwei.mingZhu} · 身主 ${ziwei.shenZhu}${ziwei.laiYinGong === undefined ? '' : ` · 来因宫 ${ziwei.laiYinGong}`}）`)
    for (const palace of ziwei.palaces) {
      const stars = palace.stars.length === 0
        ? '—'
        : palace.stars.map(star => `${star.name}${star.brightness === undefined ? '' : `(${star.brightness})`}${star.hua === undefined ? '' : `(${star.hua})`}`).join(' ')
      const gods = [
        palace.daxian === undefined ? '' : `大限${palace.daxian}岁`,
        palace.changSheng === undefined ? '' : `长生${palace.changSheng}`,
        palace.boShi === undefined ? '' : `博士${palace.boShi}`,
        palace.jiangQian === undefined ? '' : `将前${palace.jiangQian}`,
        palace.suiQian === undefined ? '' : `岁前${palace.suiQian}`,
      ].filter(item => item !== '').join(' ')
      lines.push(`${palace.name}(${palace.branch}) ${stars}${gods === '' ? '' : ` ｜ ${gods}`}`)
      const selfHua = palace.selfHua === undefined ? '' : `自化${palace.selfHua.join('/')}`
      const feiHua = palace.feiHua === undefined ? '' : palace.feiHua.map(item => `飞${item.hua}→${item.target}(${item.star})`).join(' ')
      if (selfHua !== '' || feiHua !== '') {
        lines.push(`  ${[selfHua, feiHua].filter(item => item !== '').join(' ｜ ')}`)
      }
    }
    if (ziwei.liuNian !== undefined) {
      const hua = ziwei.liuNian.siHua
      const xiaoXian = ziwei.xiaoXian === undefined ? '' : `；小限 ${ziwei.xiaoXian.age} 岁在 ${ziwei.xiaoXian.branch}`
      lines.push(`流年 ${ziwei.liuNian.year} ${ziwei.liuNian.ganZhi}（虚岁 ${ziwei.liuNian.age}）：流年命宫 ${ziwei.liuNian.mingGong}，流年四化 ${hua.lu}禄/${hua.quan}权/${hua.ke}科/${hua.ji}忌${xiaoXian}`)
    }
    lines.push(`> ${ziwei.notes.join(' ')}`)
  }

  if (value.notes !== undefined && value.notes.length > 0) {
    lines.push('')
    for (const note of value.notes) lines.push(`> Note: ${note}`)
    lines.push('> Ask for missing info first, then call again for an accurate chart.')
  }
  // 排盘句柄（0.14.0，可选）：旧回放数据没有 handle 时不渲染
  if (value.handle !== undefined && value.handle !== '') {
    lines.push('')
    lines.push(`> 排盘句柄 \`${value.handle}\`：追问同一人时传 handle 即可沿用本次生辰，不必重报（仅本进程有效）。`)
  }
  lines.push('')
  lines.push(disclaimerLine(value.disclaimer))
  return lines.join('\n')
}

/** almanac_range 的 markdown 渲染（0.6.0）。 */
export function renderRange(value: RangeResult): string {
  const lines: string[] = []
  lines.push(`## 🗓 区间黄历 ${value.startDate} ~ ${value.endDate}（${value.days} 天）`)
  lines.push('')
  for (const day of value.items) {
    const head: string[] = [`**${day.date.slice(5)}** ${day.weekday}`, `${day.lunarText}·${day.dayGanZhi}日`]
    head.push(`${day.tianShenType}（${day.tianShenLuck}）`)
    head.push(`冲${day.chongSha.zodiac}煞${day.chongSha.sha}`)
    if (day.holiday !== undefined && typeof day.holiday === 'object') {
      if (day.holiday.status === '休') {
        const progress = day.holiday.dayIndex !== undefined && day.holiday.totalDays !== undefined
          ? ` 第${day.holiday.dayIndex}/${day.holiday.totalDays}天`
          : ''
        head.push(`${day.holiday.label}假期${progress}`)
      } else {
        head.push(`${day.holiday.label}调休上班`)
      }
    }
    lines.push(`- ${head.join(' · ')}`)
    lines.push(`  宜：${day.yi.join('、')}`)
    lines.push(`  忌：${day.ji.join('、')}`)
  }
  lines.push('')
  lines.push(disclaimerLine(value.disclaimer))
  return lines.join('\n')
}

/** 小六壬的 markdown 渲染（0.6.0）。 */
export function renderXiaoLiuRen(value: XiaoLiuRenResult): string {
  const lines: string[] = []
  lines.push(`## 🧮 小六壬 · ${value.solarText} ${String(value.hour).padStart(2, '0')}:00`)
  lines.push('')
  lines.push(`农历 ${value.lunarText} · ${value.shiChen}`)
  lines.push('')
  lines.push('**推演**')
  value.steps.forEach((step, index) => {
    lines.push(`${index + 1}. ${step.label}：${step.detail} → 第 ${step.position} 位「${step.to}」`)
  })
  lines.push('')
  lines.push(`**落宫：${value.result.name}**（${value.result.wuXing} · ${value.result.direction} · ${value.result.color}）`)
  lines.push('')
  lines.push(value.result.summary)
  lines.push('')
  lines.push(`> ${value.result.verse}`)
  const xlrSolarTime = solarTimeLine(value.solarTime)
  if (xlrSolarTime !== '') {
    lines.push('')
    lines.push(xlrSolarTime)
  }
  lines.push('')
  lines.push(disclaimerLine(value.disclaimer))
  return lines.join('\n')
}

/** 把 "101001" 还原成爻数组，供画卦用。 */
function parseLineText(text: string): number[] {
  return text.split('').map(char => Number(char))
}

/** 梅花易数的 markdown 渲染（0.6.0；0.38.0 起兼容报数起卦）。 */
export function renderMeihua(value: MeihuaResult): string {
  const lines: string[] = []
  // 起卦方式（0.38.0）：旧回放数据无 mode 字段，按时间起卦处理
  const cast = value.mode === 'number' ? value.castNumbers : undefined
  lines.push(`## ☯ 梅花易数${cast !== undefined ? '（报数起卦）' : ''} · ${value.solarText} ${String(value.hour).padStart(2, '0')}:00`)
  lines.push('')
  lines.push(`农历 ${value.lunarText} · ${value.shiChen}`)
  lines.push('')
  lines.push('**起卦**')
  if (cast !== undefined) {
    const upperRem = cast.upper % 8
    const lowerRem = cast.lower % 8
    lines.push(`所报两数：上卦数 ${cast.upper}，下卦数 ${cast.lower}`)
    lines.push(`${cast.upper} ÷ 8 余 ${upperRem}${upperRem === 0 ? '（余 0 作 8）' : ''} → 上卦 ${value.original.upper}　${cast.lower} ÷ 8 余 ${lowerRem}${lowerRem === 0 ? '（余 0 作 8）' : ''} → 下卦 ${value.original.lower}`)
    lines.push(`${cast.upper} + ${cast.lower}${cast.hourAdded > 0 ? ` + 时辰 ${cast.hourAdded}` : ''} = ${value.numbers.totalSum} → 动爻 ${value.movingLine}${cast.hourAdded > 0 ? '（动爻已加时辰数）' : '（动爻未加时辰数）'}`)
  } else {
    lines.push(`年支 ${value.yearBranch}(${value.numbers.year}) + 月 ${value.numbers.month} + 日 ${value.numbers.day} = ${value.numbers.upperSum} → 上卦 ${value.upperNum}`)
    lines.push(`再加时 ${value.numbers.hour} = ${value.numbers.totalSum} → 下卦 ${value.lowerNum}，动爻 ${value.movingLine}`)
  }
  lines.push('')
  lines.push('```')
  lines.push(...drawLines(parseLineText(value.original.lines), value.movingLine))
  lines.push('```')
  lines.push('')
  lines.push(`**本卦**：${value.original.name} ${value.original.symbol}（上${value.original.upper}下${value.original.lower}）`)
  lines.push(`**互卦**：${value.mutual.name} ${value.mutual.symbol}`)
  lines.push(`**变卦**：${value.changed.name} ${value.changed.symbol}`)
  lines.push(`**体用**：体 ${value.ti}（${value.tiWuXing}） · 用 ${value.yong}（${value.yongWuXing}） —— ${value.relation}`)
  const meihuaSolarTime = solarTimeLine(value.solarTime)
  if (meihuaSolarTime !== '') {
    lines.push('')
    lines.push(meihuaSolarTime)
  }
  lines.push('')
  lines.push(disclaimerLine(value.note))
  return lines.join('\n')
}

/** 六爻排盘的 markdown 渲染（0.7.0：含纳甲、六亲、六神、世应）。 */
export function renderLiuyao(value: LiuyaoResult): string {
  const lines: string[] = []
  lines.push(`## ☯ 六爻${value.random ? '（程序摇卦）' : '（按所报爻值）'}`)
  lines.push('')
  lines.push(`**${value.original.name}** ${value.original.symbol} · ${value.palace}宫（${value.palaceWuXing}）· ${value.positionName} · 世${value.shi} 应${value.ying} · ${value.dayGan}日`)
  if (value.monthGanZhi !== undefined || value.dayGanZhi !== undefined) {
    const bits: string[] = []
    if (value.monthGanZhi !== undefined) bits.push(`月建 ${value.monthGanZhi}`)
    if (value.dayGanZhi !== undefined) bits.push(`日辰 ${value.dayGanZhi}${value.xunKong !== undefined ? `（旬空 ${value.xunKong}）` : ''}`)
    lines.push(bits.join(' · '))
  }
  lines.push('')
  lines.push('| 爻 | 卦象 | 六亲 | 纳甲 | 六神 |  |')
  lines.push('|---|---|---|---|---|---|')
  // 传统盘面自上而下（上爻在首行）
  const ORDINAL = ['', '初', '二', '三', '四', '五', '上']
  for (const line of [...value.lines].reverse()) {
    // 爻名：初、上两爻先说位次（初九、上六），二至五爻先说阴阳（九二、六三）
    const numeral = line.yinYang === '阳' ? '九' : '六'
    const name = line.position === 1 || line.position === 6
      ? `${ORDINAL[line.position]}${numeral}`
      : `${numeral}${ORDINAL[line.position]}`
    const bar = line.yinYang === '阳' ? '▅▅▅▅▅' : '▅▅　▅▅'
    const tags = [
      line.moving ? '○ 动' : '',
      line.shiYing ?? '',
      line.yueState ?? '',
      line.yuePo === true ? '月破' : '',
      line.xunKong === true ? '旬空' : '',
      line.riChong === true ? '日冲' : '',
    ].filter(Boolean).join(' ')
    lines.push(`| ${name} | ${bar} | ${line.liuQin} | ${line.ganZhi}${line.wuXing} | ${line.liuShen} | ${tags} |`)
  }
  lines.push('')
  if (value.movingLines.length > 0 && value.changed !== undefined) {
    lines.push(`**动爻**：第 ${value.movingLines.join('、')} 爻`)
    lines.push(`**变卦**：${value.changed.name} ${value.changed.symbol}（${value.changedPalace ?? '?'}宫）`)
  } else {
    lines.push('**六爻皆静**：无动爻，不变卦')
  }
  // 推导链（0.14.0）：可选字段，旧回放数据没有 trace 时不渲染
  if (Array.isArray(value.trace) && value.trace.length > 0) {
    lines.push('')
    lines.push('**推导**')
    value.trace.forEach((step, index) => {
      lines.push(`${index + 1}. **${step.label}**：${step.detail}`)
    })
  }
  const liuyaoSolarTime = solarTimeLine(value.solarTime)
  if (liuyaoSolarTime !== '') {
    lines.push('')
    lines.push(liuyaoSolarTime)
  }
  lines.push('')
  lines.push(disclaimerLine(value.note))
  return lines.join('\n')
}

/** gua_divine 的统一入口：按 method 分发。 */
export function renderGua(value: GuaResult): string {
  const base = value.meihua !== undefined
    ? renderMeihua(value.meihua)
    : value.liuyao !== undefined
      ? renderLiuyao(value.liuyao)
      : '（未返回卦象）'
  if (value.schoolReading === undefined) return base
  const r = value.schoolReading
  const lines: string[] = [base, '', `### 流派参考 · ${r.school}（民俗解读，非预测）`]
  for (const item of r.summary) lines.push(`- ${item}`)
  if (r.candidates.length > 0) lines.push(`- 应期候选（传统规则，非预测）：${r.candidates.join('；')}`)
  for (const item of r.details) lines.push(`- ${item}`)
  lines.push('', `依据：${r.basis.join(' ')}`, `> ${r.disclaimer}`)
  return lines.join('\n')
}

/** almanac_pick_day 的 markdown 渲染。 */
export function renderPick(value: PickResult): string {
  const lines: string[] = []
  lines.push(`## 🗓 择吉日：${value.event}`)
  const terms = value.resolvedTerms.length > 0 ? value.resolvedTerms.join(' / ') : '（未识别）'
  const modeLabel = value.mode === 'forward' ? '自今日向后扫描' : '范围'
  lines.push(`词条：${terms} · ${modeLabel} ${value.rangeStart} ~ ${value.rangeEnd}（${value.totalDays} 天）`)
  lines.push('')
  if (value.days.length === 0) {
    if (value.resolvedTerms.length === 0) {
      lines.push('未能识别事项，可从下方词条中挑选后重试。')
    } else if (value.weekendOnly === true) {
      lines.push(`扫描范围内没有落在周六/日的"宜 ${terms}"日子（非周末的命中已跳过 ${value.excludedByWeekend ?? 0} 天），建议放开 weekendOnly 或换时间段。`)
    } else {
      lines.push(`范围内没有"宜 ${terms}"的日子，建议放宽日期范围或换近义词。`)
    }
    if (value.availableTerms !== undefined) {
      lines.push('')
      lines.push(`可选词条：${value.availableTerms.join('、')}`)
    }
  } else {
    lines.push(`命中 ${value.matched} 天：`)
    for (const day of value.days) {
      const chong = typeof day.chongZodiac === 'string' && day.chongZodiac !== '' ? ` 冲${day.chongZodiac}` : ''
      const weekday = typeof day.weekday === 'string' && day.weekday !== '' ? ` ${day.weekday}` : ''
      lines.push(
        `- **${day.date}**${weekday}（${day.lunarText}，${day.dayGanZhi}日${chong}）${day.tianShenType}·${day.tianShen} · 值${day.zhiXing}日 — 宜${day.yi.join('、')}`,
      )
    }
  }
  if (value.notes !== undefined && value.notes.length > 0) {
    lines.push('')
    for (const note of value.notes) lines.push(`> ${note}`)
  }
  lines.push('')
  lines.push(disclaimerLine(value.disclaimer))
  return lines.join('\n')
}

/** fortune_draw 的 markdown 渲染。 */
export function renderFortune(value: FortuneResult): string {
  if (value.mode === 'daily') {
    const lines: string[] = []
    lines.push(`## 🔮 ${value.date} 每日运势${value.zodiac !== undefined ? ` · 属${value.zodiac}` : ''}`)
    lines.push(`${value.stars} ${value.score}/5 · ${value.rating}`)
    lines.push('')
    lines.push(value.summary)
    lines.push('')
    for (const advice of value.advice) lines.push(`- ${advice}`)
    // 今日一句（0.15.0，可选字段）：旧回放数据无该字段不渲染。
    if (value.quote !== undefined && typeof value.quote === 'object' && value.quote !== null
      && typeof value.quote.text === 'string' && value.quote.text !== '') {
      lines.push('')
      lines.push(`今日一句：「${value.quote.text}」—— ${typeof value.quote.source === 'string' ? value.quote.source : ''}`)
    }
    lines.push('')
    lines.push(disclaimerLine(value.disclaimer))
    return lines.join('\n')
  }

  const sign = value.sign
  const lines: string[] = []
  const levelPart = sign.level === '' ? '' : `（${sign.level}）`
  lines.push(`## 🎋 观音灵签 · 第${sign.number}签${levelPart}`)
  if (value.question !== undefined) {
    lines.push(`所问：${value.question}`)
  }
  lines.push(`签题：**${sign.title}**`)
  lines.push('')
  for (const poemLine of sign.poem) lines.push(`> ${poemLine}`)
  lines.push('')
  if (sign.xiang !== '') lines.push(`**象辞**：${sign.xiang}`)
  if (sign.gloss !== '') lines.push(`**浅释**：${sign.gloss}`)
  if (sign.items.length > 0) {
    lines.push('')
    lines.push(`分项断语：${sign.items.map(item => `${item.key}－${item.value}`).join('　')}`)
  }
  lines.push('')
  lines.push(disclaimerLine(`第${sign.number}签·${sign.title}。${value.disclaimer}`))
  return lines.join('\n')
}

// —— 日程工具渲染（0.19.0） ——

/** calendar_event 工具返回值的结构（render 用，纯函数不抛错）。 */
export interface CalendarToolOutputLike {
  action: string
  ok: boolean
  message: string
  event?: CalendarEvent
  events?: CalendarEvent[]
}

export function renderCalendarEvent(value: CalendarToolOutputLike): string {
  const lines: string[] = [value.message]
  if (value.event !== undefined) {
    lines.push(`日程：${describeCalendarEvent(value.event)}（id: ${value.event.id}）`)
  }
  if (Array.isArray(value.events)) {
    if (value.events.length === 0) {
      lines.push('（当前没有日程）')
    } else {
      for (const event of value.events) {
        lines.push(`- [${event.id}] ${describeCalendarEvent(event)}`)
      }
    }
  }
  return lines.join('\n')
}

// —— my_almanac（我的黄历，0.32.0）渲染：与 index.ts 的 output.schema 对应，容错不抛错 ——

interface InsightLike {
  date: string
  dayGanZhi: string
  dayWuXing?: { gan: string; zhi: string }
  self?: {
    zodiac: string
    dayMaster: string
    tenGod: string
    tenGodNote: string
    yearRelation?: { text: string }
    dayBranchRelation?: { text: string }
    xiYongNote?: string
    /** 犯太岁（0.38.0，可选：range 不带、旧回放数据没有） */
    taiSui?: { yearGanZhi: string; isFan: boolean; relations?: string[] }
  }
  relatives?: {
    label: string
    zodiac: string
    isChong: boolean
    note?: string
    relation?: string
    taiSui?: { yearGanZhi: string; isFan: boolean; relations?: string[] }
  }[]
  summaryLines?: string[]
  notes?: string[]
}

function renderOneInsight(item: InsightLike): string[] {
  const lines: string[] = [`- ${item.date}（日干支 ${item.dayGanZhi}）`]
  if (item.self !== undefined) {
    lines.push(`  · 本人（日主 ${item.self.dayMaster}，肖${item.self.zodiac}）：今日天干十神为「${item.self.tenGod}」（传统对应：${item.self.tenGodNote}）`)
    if (item.self.yearRelation !== undefined) lines.push(`    ${item.self.yearRelation.text}`)
    if (item.self.dayBranchRelation !== undefined) lines.push(`    ${item.self.dayBranchRelation.text}`)
    if (item.self.xiYongNote !== undefined) lines.push(`    ${item.self.xiYongNote}`)
    if (item.self.taiSui !== undefined) {
      const ts = item.self.taiSui
      lines.push(ts.isFan
        ? `    流年 ${ts.yearGanZhi}：本人${(ts.relations ?? []).join('、')}`
        : `    流年 ${ts.yearGanZhi}：本人不犯太岁`)
    }
  }
  const relatives = Array.isArray(item.relatives) ? item.relatives : []
  if (relatives.length > 0) {
    const chong = relatives.filter(r => r.isChong).map(r => `${r.label}（肖${r.zodiac}）`)
    lines.push(chong.length > 0
      ? `  · 亲友避冲：今日冲 ${chong.join('、')}${relatives.length > chong.length ? `；其余亲友：${relatives.filter(r => !r.isChong).map(r => `${r.label}${r.relation !== undefined ? r.relation : '无冲合'}`).join('、')}` : ''}`
      : `  · 亲友：${relatives.map(r => `${r.label}（${r.relation ?? '无冲合'}）`).join('、')}`)
    if (relatives.some(r => r.taiSui !== undefined)) {
      const fans = relatives.filter(r => r.taiSui?.isFan === true)
      lines.push(fans.length > 0
        ? `  · 流年犯太岁：${fans.map(r => `${r.label}（${(r.taiSui?.relations ?? []).join('、')}）`).join('、')}`
        : '  · 流年犯太岁：亲友均不犯')
    }
  }
  return lines
}

export function renderMyAlmanac(value: {
  message: string
  ok?: boolean
  profile?: { self?: { birthDate: string; birthHour?: number; xiYongWuXing?: string }; relatives?: { id: string; label: string; birthDate?: string; zodiac: string }[] }
  selfChart?: { zodiac: string; dayMaster: string; yearGanZhi: string; dayGanZhi: string }
  day?: InsightLike
  days?: InsightLike[]
  notes?: string[]
  disclaimer?: string
}): string {
  const lines: string[] = [typeof value?.message === 'string' ? value.message : '我的黄历结果']
  if (value.profile !== undefined) {
    const p = value.profile
    if (p.self !== undefined) {
      lines.push(`本人：公历 ${p.self.birthDate}${p.self.birthHour !== undefined ? ` ${String(p.self.birthHour).padStart(2, '0')}:00` : '（时辰未知）'}${p.self.xiYongWuXing !== undefined ? `，自填喜用五行：${p.self.xiYongWuXing}` : ''}`)
    } else {
      lines.push('本人：未填写出生日期')
    }
    const rels = Array.isArray(p.relatives) ? p.relatives : []
    lines.push(rels.length > 0
      ? `亲友（${rels.length} 人）：${rels.map(r => `${r.label}（肖${r.zodiac}，id=${r.id}）`).join('、')}`
      : '亲友：未添加')
  }
  if (value.selfChart !== undefined) {
    lines.push(`本人八字摘要：年柱 ${value.selfChart.yearGanZhi}（肖${value.selfChart.zodiac}）、日柱 ${value.selfChart.dayGanZhi}（日主 ${value.selfChart.dayMaster}）`)
  }
  if (value.day !== undefined && value.day !== null) {
    lines.push(...renderOneInsight(value.day))
  }
  if (Array.isArray(value.days)) {
    for (const item of value.days) lines.push(...renderOneInsight(item))
  }
  if (Array.isArray(value.notes)) for (const n of value.notes) lines.push(`说明：${n}`)
  if (typeof value.disclaimer === 'string' && value.disclaimer !== '') lines.push(disclaimerLine(value.disclaimer))
  return lines.join('\n')
}

// —— almanac_pick_plan（大事择日工作台，0.33.0）渲染：容错不抛错 ——

interface PlanCandidateLike {
  date: string
  weekday: string
  dayGanZhi?: string
  lunarText?: string
  zhiXing?: string
  tianShen?: string
  tianShenType?: string
  score: number
  factors?: { label: string; points: number }[]
  luckyHours?: { label: string }[]
  notes?: string[]
}

export function renderPickPlan(value: {
  ok?: boolean
  message: string
  matchedEvent?: boolean
  event?: string
  resolvedTerms?: string[]
  rangeStart?: string
  rangeEnd?: string
  totalDays?: number
  participants?: { label: string; branch: string }[]
  excluded?: { scanned?: number; byEventJi?: number; notYi?: number; byClash?: number; byWeekend?: number; manualExcluded?: number; kept?: number }
  totalCandidates?: number
  candidates?: PlanCandidateLike[]
  scoringNotes?: string[]
  notes?: string[]
  availableTerms?: string[]
  disclaimer?: string
}): string {
  const lines: string[] = [typeof value?.message === 'string' ? value.message : '择日方案']
  if (Array.isArray(value.participants) && value.participants.length > 0) {
    lines.push(`参与者（避冲）：${value.participants.map(p => `${p.label}（${p.branch}）`).join('、')}`)
  }
  if (value.excluded !== undefined) {
    const e = value.excluded
    lines.push(`扫描 ${e.scanned ?? 0} 天：黄历忌/不宜 ${e.byEventJi ?? 0}、未明确 ${e.notYi ?? 0}、冲生肖 ${e.byClash ?? 0}、非周末 ${e.byWeekend ?? 0}、手动排除 ${e.manualExcluded ?? 0}、进入打分 ${e.kept ?? 0} 天`)
  }
  if (Array.isArray(value.candidates) && value.candidates.length > 0) {
    value.candidates.forEach((c, i) => {
      lines.push(`${i + 1}. ${c.date} ${c.weekday} · ${c.dayGanZhi ?? ''}日 · 建除${c.zhiXing ?? '?'} · ${c.tianShenType ?? ''}（${c.tianShen ?? ''}）· ${c.score} 分`)
      if (Array.isArray(c.factors)) {
        lines.push(`   依据：${c.factors.map(f => `${f.label}（${f.points >= 0 ? '+' : ''}${f.points}）`).join('；')}`)
      }
      if (Array.isArray(c.luckyHours) && c.luckyHours.length > 0) {
        lines.push(`   传统吉时：${c.luckyHours.map(h => h.label).join('、')}`)
      }
      if (Array.isArray(c.notes) && c.notes.length > 0) {
        lines.push(`   注意：${c.notes.join('；')}`)
      }
    })
  }
  if (Array.isArray(value.scoringNotes) && value.scoringNotes.length > 0) {
    lines.push(`打分规则（透明）：${value.scoringNotes.join('；')}`)
  }
  if (Array.isArray(value.notes)) for (const n of value.notes) lines.push(`说明：${n}`)
  if (Array.isArray(value.availableTerms) && value.availableTerms.length > 0) {
    lines.push(`可用事项词条（前 40）：${value.availableTerms.slice(0, 40).join('、')}`)
  }
  if (typeof value.disclaimer === 'string' && value.disclaimer !== '') lines.push(disclaimerLine(value.disclaimer))
  return lines.join('\n')
}

/** 卦例库只读查询/统计工具的可读文本输出（0.42.0）。 */
export function renderDivinationCases(value: import('./types.js').DivinationCasesToolResult): string {
  const lines: string[] = ['## ☯ 卦例库（只读）', '']
  const st = value.stats
  lines.push(
    `命中 **${value.totalMatched}** 条`
    + (value.action === 'list'
      ? ` · 本次返回 ${value.returned} 条${value.truncated ? '（已达条数上限，可调大 limit 或加筛选条件缩小范围）' : ''}`
      : '（统计模式，不展开明细；要明细改 action=list）'),
  )
  lines.push('')
  lines.push(`状态分布（同一批命中）：待验 ${st.byStatus.pending} · 应验 ${st.byStatus.hit} · 未应 ${st.byStatus.miss} · 作废 ${st.byStatus.void}`)
  const kindText = Object.entries(st.byKind).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join('、')
  if (kindText !== '') lines.push(`卦类分布：${kindText}`)
  if (st.byDirection.length > 0) {
    lines.push(`方向分布（前 ${st.byDirection.length}）：${st.byDirection.map(b => `${b.name} ${b.count}`).join('、')}`)
  }
  if (st.topTags.length > 0) {
    lines.push(`高频标签（前 ${st.topTags.length}）：${st.topTags.map(b => `${b.name}(${b.count})`).join('、')}`)
  }
  if (value.cases.length > 0) {
    lines.push('')
    lines.push('明细：')
    const statusLabel: Record<string, string> = { pending: '待验', hit: '应验', miss: '未应', void: '作废' }
    for (const entry of value.cases) {
      const bits = [
        `- [${statusLabel[entry.status] ?? entry.status}] ${entry.label}（${entry.at.slice(0, 10)}）`,
        entry.direction !== undefined && entry.direction !== '' ? `方向：${entry.direction}` : '',
        entry.question !== '' ? `所问：${entry.question}` : '',
        entry.tags !== undefined && entry.tags.length > 0 ? `标签：${entry.tags.join('/')}` : '',
        entry.note !== undefined && entry.note !== '' ? `备注：${entry.note}` : '',
        entry.boardId !== undefined ? `盘面ID：${entry.boardId}` : '',
      ].filter(Boolean)
      lines.push(bits.join(' · '))
    }
  }
  lines.push('')
  lines.push(value.note)
  return lines.join('\n')
}
