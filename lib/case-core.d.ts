/**
 * 卦例库核心（0.28.0）：纯函数，不碰 localStorage。
 *
 * 口径（借鉴 dsh-metaphysics 的卦例库）：
 * - 只存「输入参数 + 所问/方向 + 应验状态/备注」，**不存盘面**；重排时用同一组参数重算；
 * - 手动「存入卦例库」才记，不自动收；本机最多 480 条，超出淘汰最旧的一条；
 * - 存储层按「外部输入」对待：逐字段校验；核心字段（id/at/kind/label/question/status/params）
 *   或 `tags` 结构（非数组）非法时整条丢弃，不让畸形参数排出不存在的盘；
 *   附加字段宽容：`tags` 数组内的非字符串元素跳过、`boardId` 非字符串或纯空白忽略该字段，
 *   不因附加元数据的小瑕疵丢掉整条卦例；
 * - 应验状态四值：待验 / 应验 / 未应 / 作废；
 * - 标签（2026-12-31）：人工标注，去重、最多 8 个、每个 ≤ 20 字；搜索匹配 卦名/所问/备注/方向/标签，
 *   多选标签按「同时包含」筛（AND）；
 * - 导出 JSONL：每行一条 `{id, at, atISO?, kind, label, question, direction?, status, note?, tags?, boardId?, params}`。
 */
import type { DivinationCase, CaseKind, CaseStatus } from './case-types.js';
export declare const CASE_STATUSES: readonly ["pending", "hit", "miss", "void"];
export declare const CASE_STATUS_LABELS: Readonly<Record<CaseStatus, string>>;
export declare const CASE_KIND_LABELS: Readonly<Record<CaseKind, string>>;
export declare const CASES_LIMIT = 480;
/** 每条卦例最多标签数（2026-12-31）。 */
export declare const CASE_TAGS_LIMIT = 8;
/** 每个标签最大字数（2026-12-31）。 */
export declare const CASE_TAG_MAX_LEN = 20;
/**
 * 归一化标签（2026-12-31）：接受字符串（逗号 / 顿号 / 分号 / 空白分隔）或字符串数组，
 * 去空白、去重、每项截断到 CASE_TAG_MAX_LEN 字、最多保留 CASE_TAGS_LIMIT 个（保序）。
 */
export declare function normalizeTags(input: string | readonly string[]): string[];
/** 逐字段校验一条卦例；核心字段或 tags 结构非法时整条丢弃（返回 null），附加字段（tags 元素 / boardId）宽容处理。 */
export declare function validateCase(raw: unknown): DivinationCase | null;
/** 从 localStorage 原始字符串解析卦例列表；坏条目整条丢弃，非法 JSON 视为空。 */
export declare function parseCases(raw: string | null): DivinationCase[];
export declare function serializeCases(cases: readonly DivinationCase[]): string;
/** 导出 JSONL：每行一条完整卦例（末尾带换行）；空列表返回空串。 */
export declare function casesToJsonl(cases: readonly DivinationCase[]): string;
/**
 * 卦例筛选（2026-12-31 扩展）：按应验状态 + 关键词 + 标签。
 * - `query`：大小写不敏感，匹配 label / question / note / direction / tags；
 * - `tags`：多选时要求「同时包含」全部所选标签（AND）；
 * - 旧调用 `filterCases(cases, status)` 行为不变。
 */
export declare function filterCases(cases: readonly DivinationCase[], status: CaseStatus | 'all', options?: {
    query?: string;
    tags?: readonly string[];
}): DivinationCase[];
/** 改标签（2026-12-31）：先 normalizeTags；归一化后为空则删除 tags 字段。 */
export declare function setCaseTags(cases: readonly DivinationCase[], id: string, tags: string | readonly string[]): DivinationCase[];
/** 全部标签（2026-12-31）：去重，按出现次数降序、同次数按字典序。 */
export declare function allTags(cases: readonly DivinationCase[]): string[];
/** 进阶筛选条件（服务端模型工具 divination_cases 与统计共用；字段缺省表示不限）。 */
export interface CaseQueryFilter {
    status?: CaseStatus | 'all';
    kind?: CaseKind;
    /** 询问方向精确匹配（如 "事业"）；空串忽略 */
    direction?: string;
    query?: string;
    tags?: readonly string[];
    /** 起卦日期下界 YYYY-MM-DD（含当日），按 entry.at 的公历日期前缀比较 */
    since?: string;
    /** 起卦日期上界 YYYY-MM-DD（含当日） */
    until?: string;
}
/** 多维过滤：在 filterCases（status/query/tags）基础上叠加卦类、方向与日期区间。 */
export declare function filterCasesDetailed(cases: readonly DivinationCase[], filter?: CaseQueryFilter): DivinationCase[];
/**
 * 对「已过滤出的同一批卦例」做分布统计（口径固定：byStatus 与 byKind 都基于传入的这同一批条目，
 * 不再二次换过滤条件，避免模型把不同分母混在一起算「应验率」）。
 */
export declare function caseStatsOf(matched: readonly DivinationCase[]): {
    total: number;
    byStatus: Record<CaseStatus, number>;
    byKind: Record<CaseKind, number>;
    byDirection: {
        name: string;
        count: number;
    }[];
    topTags: {
        name: string;
        count: number;
    }[];
};
/** 新增（或按 id 覆盖）一条，放最前，超出上限淘汰最旧。 */
export declare function addCase(cases: readonly DivinationCase[], entry: DivinationCase, limit?: number): DivinationCase[];
export declare function setCaseStatus(cases: readonly DivinationCase[], id: string, status: CaseStatus): DivinationCase[];
/** 改备注：空白备注等价于清空（不写空 note 字段）。 */
export declare function setCaseNote(cases: readonly DivinationCase[], id: string, note: string): DivinationCase[];
export declare function removeCase(cases: readonly DivinationCase[], id: string): DivinationCase[];
/** 生成短 id：时间戳 base36 + 3 位随机 base36（不用于安全用途，只需本机唯一）。 */
export declare function makeCaseId(now?: number, rand?: number): string;
export type { DivinationCase, CaseKind, CaseStatus };
