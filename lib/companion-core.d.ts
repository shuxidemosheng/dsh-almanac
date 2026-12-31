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
export declare const INQUIRY_KINDS: readonly ["liuyao", "meihua", "xiaoliuren", "lingqian"];
export type InquiryKind = typeof INQUIRY_KINDS[number];
export declare const INQUIRY_KIND_LABELS: Readonly<Record<InquiryKind, string>>;
/** 一条近期问卜摘要（只存本机，记录问题、结果名与一句传统原文摘要，不存完整盘面）。 */
export interface RecentInquiry {
    /** ISO 时间字符串 */
    at: string;
    kind: InquiryKind;
    question: string;
    direction: string;
    /** 结果名称，如「乾为天 → 天风姤」「第 37 签」 */
    label: string;
    /** 一句传统原文摘要（卦辞 / 签诗首句 / 落宫主旨等） */
    summary: string;
}
/** 最多保留的近期问卜条数（防 localStorage 无限膨胀）。 */
export declare const RECENT_INQUIRY_LIMIT = 80;
/** 温柔回看的回看窗口（小时）：72 小时内问过同一件事才提示。 */
export declare const REPEAT_WINDOW_HOURS = 72;
/** 触发回看的最少规范化字数：1 个字（如「好」「钱」）太容易误撞，至少 2 个字才算一个具体问题。 */
export declare const MIN_QUESTION_LEN_FOR_GUARD = 2;
/** 同结果去重窗口（毫秒）：同一结果在一分钟内重复提交视为同一次展示，不重复堆历史。 */
export declare const INQUIRY_DEDUP_MS = 60000;
/**
 * 规范化问题文本用于比对：转小写，去掉全部空白、标点与符号，只留汉字/字母/数字。
 * 例：「这次面试能成吗？」和「这次面试 能成吗」规范化后相同。
 * 用 `\p{P}`（标点）与 `\p{S}`（符号）Unicode 属性转义，避免手写漏掉中文全角标点。
 */
export declare function normalizeInquiryQuestion(input: string): string;
/** 校验并清洗一条 RecentInquiry；核心字段不合法返回 null（坏条目丢弃，不让脏数据进列表）。 */
export declare function validateRecentInquiry(raw: unknown): RecentInquiry | null;
/** 从 localStorage 原文安全恢复近期问卜列表；坏 JSON / 非数组回退空数组。 */
export declare function parseRecentInquiries(raw: string | null): RecentInquiry[];
/**
 * 加入一条新的近期问卜记录，返回新列表（不改原数组）：
 * - 若最新一条与本条「种类相同 + 规范化问题相同 + label 相同」且时间差 < 1 分钟，视为同一次结果重复上报，
 *   只把它的 `at` 刷新为最新时间（避免 React 重渲染把一次摇卦记成两次）。
 * - 否则插到最前，超过 80 条截掉最旧的。
 */
export declare function addRecentInquiry(list: readonly RecentInquiry[], raw: RecentInquiry): RecentInquiry[];
/**
 * 查找「同一件事最近是否刚问过」：只看 `question` 非空且规范化后 ≥ 2 个字的情况。
 * 跨面板（灵签问过、又跑来摇六爻）也算同一件事——焦虑常常让人换个工具继续问。
 * 时间窗口取 [nowMs - windowMs - 60s, nowMs + 60s]（容差 1 分钟抵消本机时钟轻微调整）。
 * 返回窗口内最近的一次（latest）与窗口内累计次数（countInWindow）；未命中返回 null。
 */
export declare function findRepeatInquiry(list: readonly RecentInquiry[], question: string, nowMs: number, windowHours?: number): {
    latest: RecentInquiry;
    countInWindow: number;
} | null;
export interface CompanionGuidanceInput {
    kind: InquiryKind;
    direction?: string;
    question?: string;
    /** 传统原文片段（由调用方从真实盘面/签文取：卦名卦辞、签诗首句、落宫断语等，不改写） */
    traditionalLines: string[];
}
export interface CompanionGuidance {
    /** ① 先接住人：承认来问时的心情，不空喊「一切都会好」 */
    opening: string;
    /** ② 古人原文片段（直接透传调用方给的原句） */
    traditionalLines: string[];
    /** ③ 留给自己的两个自我梳理提问 */
    questions: string[];
    /** ③ 今天/今晚能做的一件具体小事 */
    smallStep: string;
    note: string;
}
export declare function companionGuidance(input: CompanionGuidanceInput): CompanionGuidance;
/** 陪伴模式附加规则（拼在原有盘面 prompt 之后，明确要求模型优先按此回应）。 */
export declare const COMPANION_PROMPT_RULES: string;
/** 把已有的盘面/签文提问文本包装成「陪伴模式」提问文本；feeling 为用户选填的此刻心情。 */
export declare function companionPromptOf(basePrompt: string, feeling?: string): string;
