/**
 * 卦例库核心（0.28.0）：纯函数，不碰 localStorage。
 *
 * 口径（借鉴 dsh-metaphysics 的卦例库）：
 * - 只存「输入参数 + 所问/方向 + 应验状态/备注」，**不存盘面**；重排时用同一组参数重算；
 * - 手动「存入卦例库」才记，不自动收；本机最多 480 条，超出淘汰最旧的一条；
 * - 存储层按「外部输入」对待：逐字段校验，坏条目整条丢弃，不让畸形参数排出不存在的盘；
 * - 应验状态四值：待验 / 应验 / 未应 / 作废；
 * - 导出 JSONL：每行一条 `{id, at, atISO?, kind, label, question, direction?, status, note?, params}`。
 */
import type { DivinationCase, CaseKind, CaseStatus } from './case-types.js';
export declare const CASE_STATUSES: readonly ["pending", "hit", "miss", "void"];
export declare const CASE_STATUS_LABELS: Readonly<Record<CaseStatus, string>>;
export declare const CASE_KIND_LABELS: Readonly<Record<CaseKind, string>>;
export declare const CASES_LIMIT = 480;
/** 逐字段校验一条卦例；任何字段不合法整条丢弃（返回 null）。 */
export declare function validateCase(raw: unknown): DivinationCase | null;
/** 从 localStorage 原始字符串解析卦例列表；坏条目整条丢弃，非法 JSON 视为空。 */
export declare function parseCases(raw: string | null): DivinationCase[];
export declare function serializeCases(cases: readonly DivinationCase[]): string;
/** 导出 JSONL：每行一条完整卦例（末尾带换行）；空列表返回空串。 */
export declare function casesToJsonl(cases: readonly DivinationCase[]): string;
export declare function filterCases(cases: readonly DivinationCase[], status: CaseStatus | 'all'): DivinationCase[];
/** 新增（或按 id 覆盖）一条，放最前，超出上限淘汰最旧。 */
export declare function addCase(cases: readonly DivinationCase[], entry: DivinationCase, limit?: number): DivinationCase[];
export declare function setCaseStatus(cases: readonly DivinationCase[], id: string, status: CaseStatus): DivinationCase[];
/** 改备注：空白备注等价于清空（不写空 note 字段）。 */
export declare function setCaseNote(cases: readonly DivinationCase[], id: string, note: string): DivinationCase[];
export declare function removeCase(cases: readonly DivinationCase[], id: string): DivinationCase[];
/** 生成短 id：时间戳 base36 + 3 位随机 base36（不用于安全用途，只需本机唯一）。 */
export declare function makeCaseId(now?: number, rand?: number): string;
export type { DivinationCase, CaseKind, CaseStatus };
