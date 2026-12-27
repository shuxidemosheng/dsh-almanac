/**
 * 占卜盘面「怎么读」文案层（0.24.0）。
 *
 * 纯函数、不依赖 DOM：输入盘面结果，输出分节的读法说明，供占卜面板的
 * 「怎么读」折叠区（默认收起）渲染，单测直接打这里。
 *
 * 口径纪律：
 * - 只讲"传统上怎么看"（体用生克、世应、六亲取用、十二宫、四化象意等），
 *   并列指出流派差异，不下吉凶结论、不给决策建议；
 * - 引用盘面真实数据（卦名、世应爻位、体用关系、命宫地支、四化落星等），
 *   让用户能把说明对回盘面，而不是泛泛而谈；
 * - 末尾固定带边界说明，与 SKILL / README 的"仅供参考、娱乐"口径一致。
 */
import type { LiuyaoResult, MeihuaResult, XiaoLiuRenResult, ZiweiChart } from './types.js'

export interface GuideSection {
  heading: string
  text: string
}

/** 问事类盘面的上下文（0.26.0）：所问之事与询问方向；不传时保持原有读法框架。 */
export interface GuideContext {
  question?: string
  direction?: string
}

const LIUYAO_DIRECTION_HINTS: Readonly<Record<string, string>> = {
  综合: '综合看盘面整体，不单取一处。',
  财运: '传统上问财多先看妻财爻与财相关位置。',
  事业: '传统上问事业多先看官鬼爻与世爻的关系。',
  感情: '传统上问感情按性别与所问对象取妻财或官鬼，并看世应关系。',
  健康: '传统上问健康多先看官鬼爻与世爻（本工具只给位置，不断病）。',
  学业: '传统上问学业、文书多先看父母爻。',
  出行: '传统上问出行多先看世应与迁移相关位置。',
}

/** 有上下文时在最前面加一节「所问与方向」，说明落点与方向提示。 */
function contextSection(kind: 'liuyao' | 'meihua' | 'xiaoliuren', context?: GuideContext): GuideSection | null {
  if (context === undefined) return null
  const question = (context.question ?? '').trim()
  const direction = (context.direction ?? '').trim() || '综合'
  const hint = kind === 'liuyao'
    ? (LIUYAO_DIRECTION_HINTS[direction] ?? '综合看盘面整体，不单取一处。')
    : kind === 'meihua'
      ? '梅花以体用生克与卦象取意为主，方向只定解读落点，不另换用神。'
      : '小六壬看落宫六神与所问之事的对应，方向只定解读落点。'
  return {
    heading: '所问与方向',
    text: `所问之事：${question === '' ? '（未填写）' : question}；询问方向：${direction}。${hint}（以下为通用读法框架，取用与流派有关。）`,
  }
}

/** 六爻：本卦/变卦、动爻、世应、六亲取用、六神。 */
export function liuyaoGuide(result: LiuyaoResult, context?: GuideContext): GuideSection[] {
  const sections: GuideSection[] = []
  const contextIntro = contextSection('liuyao', context)
  if (contextIntro !== null) sections.push(contextIntro)
  sections.push({
    heading: '先看本卦与变卦',
    text: `本卦是 ${result.original.name}（上${result.original.upper}下${result.original.lower}），传统上当作事情的起点或当前状态；`
      + (result.changed !== undefined
        ? `变卦是 ${result.changed.name}，通常看作事情继续发展后的趋向。`
        : '这一卦没有动爻（六爻皆静），传统上多按本卦整体来看，不另立变卦。'),
  })
  sections.push({
    heading: '动爻在哪里',
    text: result.movingLines.length > 0
      ? `动爻在第 ${result.movingLines.join('、')} 爻（自下往上数，初爻为第 1 爻）。传统上动爻是卦里“变动”的位置，动爻变出之卦就是变卦；看动爻的六亲、五行与所问之事的关系，是读卦的常见入口。`
      : '六爻皆静，没有动爻；传统上静卦更看本卦整体与世应的关系。',
  })
  sections.push({
    heading: '世爻与应爻',
    text: `世爻在第 ${result.shi} 爻，传统上代表求测者自己；应爻在第 ${result.ying} 爻，代表对方或所问之事。民间读法常看世、应两爻的五行生克来谈彼此关系（相生、相克、比和等），各派取法不同，这里只给位置与读法，不替你做判断。`,
  })
  sections.push({
    heading: '六亲怎么取用',
    text: `六亲按本卦所属宫（${result.palace}宫，属${result.palaceWuXing}）来定：父母多主文书、长辈、房屋；兄弟主同辈、竞争、花费；子孙主子女、解忧、医药；妻财主财物、收入（传统上男测感情也常取）；官鬼主事业、职位、压力、疾病（传统上女测感情也常取）。读卦时按所问之事选一个“用神”，问不同的事取法不同。`,
  })
  sections.push({
    heading: '六神只是象意',
    text: `六神（青龙、朱雀、勾陈、螣蛇、白虎、玄武）由日干起出，本卦用日干为 ${result.dayGan}。传统上六神只是象意（如青龙主喜庆、朱雀主口舌、勾陈主田土、螣蛇主惊忧、白虎主刚猛、玄武主暗昧），不等于吉凶；看某一爻时把它的六亲、六神、五行放在一起读。`,
  })
  sections.push({
    heading: '边界',
    text: '同一卦问不同事、不同流派读法可以不同；本页只给传统读法框架，不判成败吉凶，也不构成决策依据。',
  })
  return sections
}

/** 梅花易数：本互变三卦、体用生克、动爻。 */
export function meihuaGuide(result: MeihuaResult, context?: GuideContext): GuideSection[] {
  const contextIntro = contextSection('meihua', context)
  return [
    ...(contextIntro !== null ? [contextIntro] : []),
    {
      heading: '三卦各看什么',
      text: `本卦 ${result.original.name} 传统上当作事情的开端或当前状态；互卦 ${result.mutual.name} 看作过程与内情；变卦 ${result.changed.name} 看作演变后的趋向。传统读法会把三者合看，而不是只看本卦。`,
    },
    {
      heading: '体卦与用卦',
      text: `体卦是 ${result.ti}（五行属${result.tiWuXing}），代表自己或主体；用卦是 ${result.yong}（五行属${result.yongWuXing}），代表所问之事或对方。传统规则：动爻所在的卦为用，另一卦为体。`,
    },
    {
      heading: '体用关系怎么读',
      text: `本卦的体用关系为「${result.relation}」。传统上按五行生克理解：比和主同气相求、较为顺遂；体生用主付出、耗费；用生体主助力、进益；体克用主能掌控但费力；用克体主受制、阻力。这里只列传统说法，不同流派解读不一。`,
    },
    {
      heading: '动爻',
      text: `动爻在第 ${result.movingLine} 爻（自下往上数）。传统上动爻是卦中变化的触发点，也会结合动爻所在的上下卦与体用关系，谈事情在哪个环节起变化。`,
    },
    {
      heading: '边界',
      text: '梅花易数重“体用生克”与卦象取意，取意灵活、没有唯一答案；本页只给读法框架，不判吉凶。',
    },
  ]
}

/** 小六壬：六神含义、三步顺数、断语口径。 */
export function xiaoliurenGuide(result: XiaoLiuRenResult, context?: GuideContext): GuideSection[] {
  const contextIntro = contextSection('xiaoliuren', context)
  return [
    ...(contextIntro !== null ? [contextIntro] : []),
    {
      heading: '六神各主什么',
      text: '大安主安稳、留连主拖延、速喜主喜庆、赤口主口舌、小吉主和合、空亡主落空或不确定——这是民间口诀的大意，不是对未来的断言。',
    },
    {
      heading: '三步怎么数',
      text: `从正月起大安，按月、日、时三步顺数六位，最后落到的宫就是结果；本盘落宫为 ${result.result.name}（${result.result.wuXing} · ${result.result.direction}）。面板里的推演轨迹列出了每一步的起止宫位，可以对着掌诀手算复核。`,
    },
    {
      heading: '断语怎么看',
      text: '结果里的断语是民间口诀原文，各抄本用字略有不同；它更像一句提示语，供回味与自省，不替代现实判断。',
    },
    {
      heading: '边界',
      text: '小六壬有流派差异（民间另有“寅位起正月”的掌诀起法）；本页只给读法框架，不判吉凶。',
    },
  ]
}

/** 十四主星的传统象意（只给关键词，不做好坏评定）。 */
const ZIWEI_MAIN_STAR_HINTS: Readonly<Record<string, string>> = {
  紫微: '尊贵、统筹',
  天机: '思虑、变动',
  太阳: '博爱、表现',
  武曲: '执行、财务',
  天同: '随和、福气',
  廉贞: '原则、情感张力',
  天府: '稳健、积累',
  太阴: '细腻、内敛',
  贪狼: '欲望、多才',
  巨门: '口才、辨析',
  天相: '协调、体面',
  天梁: '庇护、原则',
  七杀: '决断、突破',
  破军: '变革、开创',
}

/** 紫微斗数：十二宫、命身宫、四化、主星象意、三方四正。 */
export function ziweiGuide(chart: ZiweiChart): GuideSection[] {
  const huaLines: string[] = []
  for (const palace of chart.palaces) {
    for (const star of palace.stars) {
      if (star.hua !== undefined && star.hua !== '') {
        huaLines.push(`${star.name}化${star.hua}（${palace.name}·${palace.branch}）`)
      }
    }
  }
  const huaText = huaLines.length > 0
    ? `本盘四化为：${huaLines.join('；')}。`
    : '本盘未检出四化标记。'
  const starHints = Object.entries(ZIWEI_MAIN_STAR_HINTS).map(([name, hint]) => `${name}（${hint}）`).join('、')
  return [
    {
      heading: '十二宫看什么',
      text: '命宫主先天基调与性格倾向；兄弟主兄弟姐妹与同辈；夫妻主伴侣与亲密关系；子女主子女与晚辈；财帛主收入与理财方式；疾厄主身体与压力；迁移主外出与环境变动；交友（仆役）主朋友与协作；官禄（事业）主工作与成就方式；田宅主住所与家庭资产；福德主心态与精神享受；父母主长辈与文书。',
    },
    {
      heading: '命宫与身宫',
      text: `本盘命宫在 ${chart.mingGong}（${chart.mingGanZhi}），五行局为 ${chart.wuXingJu}；身宫在 ${chart.shenGong}。传统上命宫看先天底色，身宫看后天着力点（身宫落在哪一宫，就带那一宫的主题）。`,
    },
    {
      heading: '四化怎么找',
      text: `四化是禄、权、科、忌：化禄主机会与财缘，化权主掌控与主导，化科主名声、文书与贵人，化忌主执着与需要留意之处。看盘时先找四化落在哪颗星、哪一宫，再结合星性读；四化只是象意，不等于吉凶。${huaText}`,
    },
    {
      heading: '主星象意（简述）',
      text: `${starHints}。这些只是传统象意关键词，不是好坏评定；同一颗星落在不同宫位，读法也不同。`,
    },
    {
      heading: '三方四正',
      text: '传统看格局会把命宫、财帛宫、官禄宫、迁移宫合起来看（合称“三方四正”），单看一个宫容易偏颇。本工具只排命身宫、十二宫、主星（含庙旺利陷）、四化、四层十二神、大限、流年、小限与自化飞星，不含格局判断。',
    },
    {
      heading: '边界',
      text: '星曜会意与流派差异很大；本页只给读盘框架，不判吉凶，也不构成决策依据。',
    },
  ]
}
