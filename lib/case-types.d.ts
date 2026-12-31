/** 卦例库数据类型（0.28.0）：纯类型，供 core / 客户端共用。 */
export type CaseKind = 'liuyao' | 'meihua' | 'xiaoliuren' | 'lingqian' | 'ziwei';
export type CaseStatus = 'pending' | 'hit' | 'miss' | 'void';
/** 一条卦例：只存输入参数与人工标注，不存盘面。 */
export interface DivinationCase {
    id: string;
    /** 创建时间（ISO 8601） */
    at: string;
    kind: CaseKind;
    /** 短标签，如「六爻 · 雷火丰 → 泽火革」 */
    label: string;
    question: string;
    direction?: string;
    status: CaseStatus;
    note?: string;
    /** 标签（2026-12-31）：人工标注，去重、最多 CASE_TAGS_LIMIT 个、每个不超过 CASE_TAG_MAX_LEN 字 */
    tags?: string[];
    /** 影子盘 ID（2026-12-31）：盘面确定性指纹（如 zw-0a1b2c3d），存入时随条目记录，可对回同一张盘 */
    boardId?: string;
    /** 重排参数（各面板自行约定字段） */
    params: Record<string, string>;
}
