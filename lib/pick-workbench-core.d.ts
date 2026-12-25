import { type MyProfile } from './my-almanac-core.js';
import type { AlmanacDay } from './types.js';
/** 择日参与者：label 用于展示，branch 为地支（子丑…亥，用于冲合判定）。 */
export interface PickParticipant {
    label: string;
    branch: string;
}
export type PlanTimeWindow = 'any' | 'morning' | 'afternoon';
/** 工作台扫描天数上限（与工具 schema 对齐）。 */
export declare const PLAN_MAX_DAYS = 180;
/** 默认向后扫描天数。 */
export declare const PLAN_DEFAULT_DAYS = 60;
/** 返回候选日上限。 */
export declare const PLAN_MAX_LIMIT = 12;
/** 默认候选日数量。 */
export declare const PLAN_DEFAULT_LIMIT = 6;
/** 评分因素（透明展示：分值与依据原文）。 */
export interface PlanFactor {
    label: string;
    points: number;
}
/** 吉时窗口。 */
export interface PlanLuckyHour {
    /** 起始 HH:mm（与 almanac.times[].start 一致） */
    start: string;
    /** 时辰地支，如 "巳" */
    name: string;
    /** 时辰干支，如 "丁巳" */
    ganZhi: string;
    /** 展示标签，如 "巳时（09:00–11:00）" */
    label: string;
}
export interface PlanCandidate {
    date: string;
    weekday: string;
    lunarText: string;
    dayGanZhi: string;
    zhiXing: string;
    tianShen: string;
    tianShenType: string;
    /** 当日冲生肖（黄历通用口径，来自 chongSha.zodiac） */
    chongZodiac: string;
    /** 黄历五档判定（宜/未明确；忌/不宜已在过滤阶段剔除） */
    verdict: '宜' | '未明确';
    /** 透明总分 = factors 的 points 之和 */
    score: number;
    factors: PlanFactor[];
    /** 所选时段内、且不冲参与者生肖的黄道吉时 */
    luckyHours: PlanLuckyHour[];
    /** 当日特别说明（如非硬模式保留的冲生肖提示） */
    notes: string[];
}
export interface PlanExcluded {
    /** 实际扫描天数 */
    scanned: number;
    /** 黄历明确忌或不宜（诸事不宜/馀事勿取）被剔除 */
    byEventJi: number;
    /** 未选「只要黄历宜该事项」时不会出现；选了则统计黄历未明确而被剔除 */
    notYi: number;
    /** 冲参与者生肖被剔除（avoidClash=true 时） */
    byClash: number;
    /** 非周末被剔除（weekendOnly=true 时） */
    byWeekend: number;
    /** 手动排除日期命中数 */
    manualExcluded: number;
    /** 通过全部硬条件进入打分的天数 */
    kept: number;
}
export interface PickPlanOptions {
    /** 事项（口语或标准词条） */
    event: string;
    /** 扫描起点（默认今天） */
    startDate?: string;
    /** 扫描终点（含）；与 startDate 配合；不给则按 days 向后扫 */
    endDate?: string;
    /** 未给 endDate 时的扫描天数（1–180，默认 60） */
    days?: number;
    /** 参与者（本人 + 亲友 + 临时添加） */
    participants?: readonly PickParticipant[];
    /** 默认 true：剔除与任何参与者生肖六冲的日子 */
    avoidClash?: boolean;
    /** 默认 true：只保留黄历「宜」该事项的日子（未明确剔除；忌/不宜始终剔除） */
    requireYi?: boolean;
    /** 默认 false：只保留周六/周日 */
    weekendOnly?: boolean;
    /** 默认 false：周末加分（软偏好） */
    preferWeekend?: boolean;
    /** 吉时时段偏好（默认不限） */
    timeWindow?: PlanTimeWindow;
    /** 手动排除的日期列表（YYYY-MM-DD） */
    excludeDates?: readonly string[];
    /** 返回候选上限（1–12，默认 6） */
    limit?: number;
}
export interface PickPlanResult {
    event: string;
    matchedEvent: boolean;
    resolvedTerms: string[];
    /** 事项未收录时给模型/用户的可选词条 */
    availableTerms?: string[];
    rangeStart: string;
    rangeEnd: string;
    totalDays: number;
    participants: PickParticipant[];
    options: {
        avoidClash: boolean;
        requireYi: boolean;
        weekendOnly: boolean;
        preferWeekend: boolean;
        timeWindow: PlanTimeWindow;
        limit: number;
    };
    excluded: PlanExcluded;
    /** 进入打分的候选总数（截取 limit 前） */
    totalCandidates: number;
    candidates: PlanCandidate[];
    scoringNotes: string[];
    notes: string[];
    disclaimer: string;
}
/** 打分规则说明（输出给 UI 与模型，保持完全透明）。 */
export declare const PLAN_SCORING_NOTES: readonly string[];
/** 参与者生肖/本人 + 亲友档案 → 地支列表（纯函数，供工作台与工具共用）。 */
export declare function participantsFromProfile(profile: MyProfile, options?: {
    includeSelf?: boolean;
    relativeIds?: readonly string[] | null;
}): PickParticipant[];
/** 时段偏好的中文说明。 */
export declare function timeWindowLabel(window: PlanTimeWindow): string;
/**
 * 取某日黄道吉时（按时段偏好过滤，并剔除与参与者生肖六冲的时辰）。
 * 只取 tianShenLuck === '吉' 的时辰格；最多返回 4 个。
 */
export declare function luckyHoursFor(day: AlmanacDay, options: {
    timeWindow?: PlanTimeWindow;
    participants?: readonly PickParticipant[];
    avoidClash?: boolean;
}): PlanLuckyHour[];
/**
 * 大事择日核心：扫描日期范围，按硬条件过滤 + 透明打分输出候选日与吉时。
 *
 * 规则：
 * - 黄历明确「忌」或「不宜」（诸事不宜/馀事勿取日）一律剔除；
 * - `requireYi`（默认 true）时黄历未明确该事项的日子也剔除，只留「宜」；
 * - `avoidClash`（默认 true）时剔除日支与任一参与者生肖六冲的日子；
 * - `weekendOnly` 只留周六/周日；
 * - 其余进入打分（见 PLAN_SCORING_NOTES），按分数降序、同分日期升序取前 `limit`。
 */
export declare function planPickDays(options: PickPlanOptions): PickPlanResult;
