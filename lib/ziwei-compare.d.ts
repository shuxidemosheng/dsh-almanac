import type { ZiweiChart } from './types.js';
import type { ZiweiLeapMonthRule } from './ziwei.js';
export interface ZiweiRuleColumn {
    rule: ZiweiLeapMonthRule;
    label: string;
    chart: ZiweiChart | null;
    error?: string;
}
export interface CompareRow {
    label: string;
    /** 与 columnLabels 对齐 */
    values: string[];
    changed: boolean;
}
export interface ZiweiLeapCompare {
    columnLabels: string[];
    columnRules: ZiweiLeapMonthRule[];
    currentIndex: number;
    /** 关键字段（仅含发生变化的行） */
    rows: CompareRow[];
    /** 十二宫星曜/四化差异（仅含发生变化的宫） */
    palaceRows: CompareRow[];
    identical: boolean;
    changedCount: number;
}
export interface ZiweiSolarCompare {
    columnLabels: [string, string];
    /** 关键字段（仅含发生变化的行） */
    rows: CompareRow[];
    identical: boolean;
    changedCount: number;
}
export declare const ZIWEI_RULE_COLUMNS: readonly {
    rule: ZiweiLeapMonthRule;
    label: string;
}[];
/** 闰月三口径对照：输入与紫微面板一致（公历日期 + 小时 + 可选经度 + 当前口径）。 */
export declare function compareZiweiRules(input: {
    date: string;
    hour: number;
    longitude?: number;
    currentRule: ZiweiLeapMonthRule;
}): ZiweiLeapCompare | null;
/** 真太阳时对照：同一口径下，钟表时间 vs 经度校正后；未填经度返回 null。 */
export declare function compareZiweiSolarTime(input: {
    date: string;
    hour: number;
    longitude?: number;
    currentRule: ZiweiLeapMonthRule;
}): ZiweiSolarCompare | null;
