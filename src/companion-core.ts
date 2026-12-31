/**
 * 情感陪伴核心纯函数（0.43.0 候选）：「一事不三占」温柔回看 + 三层陪伴结构 + 陪伴 prompt。
 *
 * 设计背景与边界：
 * 1. 求签/起卦对迷茫的人有两面性：它能提供一个外部符号帮用户把心事说出来（投射与外化），
 *    但反复问同一件事（reassurance seeking）会形成「焦虑 → 再求一次 → 短暂安心 → 更焦虑」的循环。
 *    《周易·蒙卦》卦辞「初筮告，再三渎，渎则不告」本身就是对反复追问的提醒。
 * 2. 因此本模块只做「介入觉察间隙」，**不强制拦截用户**：命中近 72 小时同问时，
 *    客户端展示上次问卜的时间/结果摘要与温柔提示，用户仍可自主选择「看看上次」或「再求一次」。
 * 3. 所有函数都是纯函数（输入进、输出出，不读写 localStorage / 文件 / 网络），
 *    存储由客户端与测试各自注入，便于逐条断言。
 */

/** 支持温柔回看与陪伴结构的四类问事入口（紫微为固定生辰排盘，不属于反复摇卦，不纳入）。 */
export const INQUIRY_KINDS = ['liuyao', 'meihua', 'xiaoliuren', 'lingqian'] as const
export type InquiryKind = typeof INQUIRY_KINDS[number]

export const INQUIRY_KIND_LABELS: Readonly<Record<InquiryKind, string>> = {
  liuyao: '六爻',
  meihua: '梅花易数',
  xiaoliuren: '小六壬',
  lingqian: '灵签',
}

/** 一条近期问卜摘要（只存本机，记录问题、结果名与一句传统原文摘要，不存完整盘面）。 */
export interface RecentInquiry {
  /** ISO 时间字符串 */
  at: string
  kind: InquiryKind
  question: string
  direction: string
  /** 结果名称，如「乾为天 → 天风姤」「第 37 签」 */
  label: string
  /** 一句传统原文摘要（卦辞 / 签诗首句 / 落宫主旨等） */
  summary: string
}

/** 最多保留的近期问卜条数（防 localStorage 无限膨胀）。 */
export const RECENT_INQUIRY_LIMIT = 80
/** 温柔回看的回看窗口（小时）：72 小时内问过同一件事才提示。 */
export const REPEAT_WINDOW_HOURS = 72
/** 触发回看的最少规范化字数：1 个字（如「好」「钱」）太容易误撞，至少 2 个字才算一个具体问题。 */
export const MIN_QUESTION_LEN_FOR_GUARD = 2
/** 同结果去重窗口（毫秒）：同一结果在一分钟内重复提交视为同一次展示，不重复堆历史。 */
export const INQUIRY_DEDUP_MS = 60_000

/**
 * 规范化问题文本用于比对：转小写，去掉全部空白、标点与符号，只留汉字/字母/数字。
 * 例：「这次面试能成吗？」和「这次面试 能成吗」规范化后相同。
 * 用 `\p{P}`（标点）与 `\p{S}`（符号）Unicode 属性转义，避免手写漏掉中文全角标点。
 */
export function normalizeInquiryQuestion(input: string): string {
  return input.trim().toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '')
}

/** 校验并清洗一条 RecentInquiry；核心字段不合法返回 null（坏条目丢弃，不让脏数据进列表）。 */
export function validateRecentInquiry(raw: unknown): RecentInquiry | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (typeof r.at !== 'string' || !Number.isFinite(Date.parse(r.at))) return null
  if (typeof r.kind !== 'string' || !(INQUIRY_KINDS as readonly string[]).includes(r.kind)) return null
  if (typeof r.question !== 'string') return null
  if (typeof r.label !== 'string' || r.label.trim() === '') return null
  return {
    at: new Date(Date.parse(r.at)).toISOString(),
    kind: r.kind as InquiryKind,
    question: r.question.trim().slice(0, 200),
    direction: typeof r.direction === 'string' ? r.direction.slice(0, 20) : '综合',
    label: r.label.trim().slice(0, 80),
    summary: typeof r.summary === 'string' ? r.summary.trim().slice(0, 160) : '',
  }
}

/** 按 at 降序排列并截断到上限。 */
function sortInquiries(list: readonly RecentInquiry[]): RecentInquiry[] {
  return [...list]
    .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
    .slice(0, RECENT_INQUIRY_LIMIT)
}

/** 从 localStorage 原文安全恢复近期问卜列表；坏 JSON / 非数组回退空数组。 */
export function parseRecentInquiries(raw: string | null): RecentInquiry[] {
  if (raw === null || raw === '') return []
  try {
    const parsed: unknown = JSON.parse(raw)
    const list: unknown[] = Array.isArray(parsed)
      ? parsed
      : (typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { inquiries?: unknown }).inquiries)
        ? (parsed as { inquiries: unknown[] }).inquiries
        : [])
    const valid: RecentInquiry[] = []
    for (const item of list) {
      const entry = validateRecentInquiry(item)
      if (entry !== null) valid.push(entry)
    }
    return sortInquiries(valid)
  } catch {
    return []
  }
}

/**
 * 加入一条新的近期问卜记录，返回新列表（不改原数组）：
 * - 若最新一条与本条「种类相同 + 规范化问题相同 + label 相同」且时间差 < 1 分钟，视为同一次结果重复上报，
 *   只把它的 `at` 刷新为最新时间（避免 React 重渲染把一次摇卦记成两次）。
 * - 否则插到最前，超过 80 条截掉最旧的。
 */
export function addRecentInquiry(list: readonly RecentInquiry[], raw: RecentInquiry): RecentInquiry[] {
  const entry = validateRecentInquiry(raw)
  if (entry === null) return sortInquiries(list)
  const entryMs = Date.parse(entry.at)
  const rest: RecentInquiry[] = []
  let mergedHead: RecentInquiry | null = null
  for (const item of list) {
    if (
      mergedHead === null
      && item.kind === entry.kind
      && item.label === entry.label
      && normalizeInquiryQuestion(item.question) === normalizeInquiryQuestion(entry.question)
      && Math.abs(entryMs - Date.parse(item.at)) < INQUIRY_DEDUP_MS
    ) {
      mergedHead = entry
      continue
    }
    rest.push(item)
  }
  return sortInquiries([mergedHead ?? entry, ...rest])
}

/**
 * 查找「同一件事最近是否刚问过」：只看 `question` 非空且规范化后 ≥ 2 个字的情况。
 * 跨面板（灵签问过、又跑来摇六爻）也算同一件事——焦虑常常让人换个工具继续问。
 * 时间窗口取 [nowMs - windowMs - 60s, nowMs + 60s]（容差 1 分钟抵消本机时钟轻微调整）。
 * 返回窗口内最近的一次（latest）与窗口内累计次数（countInWindow）；未命中返回 null。
 */
export function findRepeatInquiry(
  list: readonly RecentInquiry[],
  question: string,
  nowMs: number,
  windowHours: number = REPEAT_WINDOW_HOURS,
): { latest: RecentInquiry; countInWindow: number } | null {
  const target = normalizeInquiryQuestion(question)
  if (target.length < MIN_QUESTION_LEN_FOR_GUARD) return null
  const windowMs = windowHours * 3_600_000
  const matched = sortInquiries(list.filter(item => {
    const t = Date.parse(item.at)
    return Number.isFinite(t) && t <= nowMs + 60_000 && t >= nowMs - windowMs - 60_000
      && normalizeInquiryQuestion(item.question) === target
  }))
  if (matched.length === 0) return null
  return { latest: matched[0]!, countInWindow: matched.length }
}

// —— 三层陪伴结构：① 接住人 → ② 古人原文（不改写） → ③ 留给自己的问题与小行动 ——

export interface CompanionGuidanceInput {
  kind: InquiryKind
  direction?: string
  question?: string
  /** 传统原文片段（由调用方从真实盘面/签文取：卦名卦辞、签诗首句、落宫断语等，不改写） */
  traditionalLines: string[]
}

export interface CompanionGuidance {
  /** ① 先接住人：承认来问时的心情，不空喊「一切都会好」 */
  opening: string
  /** ② 古人原文片段（直接透传调用方给的原句） */
  traditionalLines: string[]
  /** ③ 留给自己的两个自我梳理提问 */
  questions: string[]
  /** ③ 今天/今晚能做的一件具体小事 */
  smallStep: string
  note: string
}

/** 各询问方向的陪伴提问与最小行动：全部指向现实处境与可执行步骤，不指向「再求一卦」。 */
const DIRECTION_COMPANION: Readonly<Record<string, { questions: [string, string]; smallStep: string }>> = {
  综合: {
    questions: ['这件事里，哪一部分其实是你能控制的，哪一部分只能等？', '如果抛开所有说法，单看你自己的直觉，你更倾向哪一个选择？'],
    smallStep: '拿一张纸，把「我能做的」和「只能等的」分成两列各写两条；今天只做第一列里最轻松的一条。',
  },
  事业: {
    questions: ['关于工作上的这件事，你担心的究竟是「结果不好」，还是「别人怎么看我」？', '如果最坏的情况真的发生，你手上还有哪些退路或可用的人？'],
    smallStep: '挑一件 15 分钟内能做完的最小推进（改一段简历、发一条消息、整理一页材料），现在就把它做掉。',
  },
  财运: {
    questions: ['这笔钱或这次机会，是你经过算账判断的，还是急着回本 / 翻身？', '如果这笔钱最终拿不回来，会不会影响到你下个月的基本开销？'],
    smallStep: '先把涉及金额、期限、最坏损失的三行数字写清楚；凡是要先掏钱的决定，今晚先不转账，放一晚再说。',
  },
  感情: {
    questions: ['在这段关系里，你更想要的是对方的回应，还是确认「我值得被在乎」？', '如果暂时收不到对方的消息，今晚有哪些事能让你自己好受一点？'],
    smallStep: '把最想对对方说的话先写在备忘录里，不发出去；半小时后重读一遍，删掉带着情绪刺的那几句。',
  },
  健康: {
    questions: ['你担心的身体信号持续多久了？它现在具体是什么感觉、有没有变化？', '你是在等一个检查报告，还是因为不确定而越想越怕？'],
    smallStep: '身体不舒服或持续焦虑时，今天先把「担心」换成一次确切的咨询或挂号（正规医疗机构），卦象不能代替检查。',
  },
  学业: {
    questions: ['你焦虑的是整体来不及，还是某一块特别薄弱、一直没敢碰？', '距离 deadline 剩下的时间里，哪 20% 的内容决定了大部分分数？'],
    smallStep: '只定一个 20 分钟的小目标（比如只做三道题、只背一页），定个计时器开始，不要求自己一口气学通宵。',
  },
  出行: {
    questions: ['这次出行你主要担心的是安全、时间安排，还是见到某人/办成某事？', '有哪些出发前半小时就能确认掉的具体事项（车票、天气、联系人）？'],
    smallStep: '把车票/证件/天气/到达后第一步四项核对一遍写成清单，确认完就把手机放下歇一会儿。',
  },
}

export function companionGuidance(input: CompanionGuidanceInput): CompanionGuidance {
  const dir = input.direction !== undefined && input.direction.trim() !== '' ? input.direction : '综合'
  const pack = DIRECTION_COMPANION[dir] ?? DIRECTION_COMPANION['综合']!
  const q = (input.question ?? '').trim()
  const qLabel = q === '' ? '' : `「${q.length > 36 ? `${q.slice(0, 36)}…` : q}」`
  const opening = q === ''
    ? '会在这时候想抽一支、摇一卦，多半是心里有些放不下的东西。不用急，先看看古书怎么写，也听听你自己怎么想。'
    : `为了${qLabel}来问，心里多半已经装了一阵子。先看古人留下的文字，也一起看看你此刻真正在意的是什么。`
  return {
    opening,
    traditionalLines: input.traditionalLines.length > 0 ? input.traditionalLines : ['传统原文见上方盘面与签文，不作改写。'],
    questions: [
      qLabel !== '' ? `关于${qLabel}，${pack.questions[0]}` : pack.questions[0],
      pack.questions[1],
    ],
    smallStep: pack.smallStep,
    note: '传统内容供民俗与娱乐参考；提问和小行动是用来帮你理清思路的，拿主意的始终是你自己。',
  }
}

/** 陪伴模式附加规则（拼在原有盘面 prompt 之后，明确要求模型优先按此回应）。 */
export const COMPANION_PROMPT_RULES = [
  '【陪伴模式：请优先按以下方式回应我，覆盖上面常规的解读要求】',
  '1. 先接住人：用 2–3 句自然的话复述并承认我此刻的处境或担心（不评判、不说教，不要用空洞的“一切都会好”敷衍，也不要一上来就甩术语）。',
  '2. 再讲传统：把上面的盘面/签文按传统说法讲清楚（说明哪些是传统象意、流派差异处如实提），同时点明这只是民俗参考，不是对我未来的确定判决。',
  '3. 最后给抓手：结合我的处境给 1–2 个今天或本周就能做的具体小动作，或问我 1 个帮我理清选择的问题，然后停下来听我说。',
  '硬性要求：不说“有大灾/血光/不化解会出事”这类恐吓话；不劝我“再摇一卦/再抽一签看看”，如果我提到已反复问过同一件事，温柔提醒我回到现实处境；不替我做重大决定；涉及身体疾病、法律、金钱投资等现实风险时，建议我核实专业意见。',
  '安全底线：如果我的文字里流露出极度绝望或伤害自己的念头，请认真把当下的安全放在第一位，温和但明确地建议我立刻联系身边可信任的人，或当地专业心理援助/紧急服务。',
].join('\n')

/** 把已有的盘面/签文提问文本包装成「陪伴模式」提问文本；feeling 为用户选填的此刻心情。 */
export function companionPromptOf(basePrompt: string, feeling?: string): string {
  const f = (feeling ?? '').trim()
  const head = f !== '' ? `（补充：我此刻的心情/最担心的是：${f.slice(0, 300)}。请先回应这部分。）` : ''
  return `${basePrompt}\n\n${head}\n${COMPANION_PROMPT_RULES}`
}
