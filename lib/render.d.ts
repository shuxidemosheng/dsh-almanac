/**
 * 工具输出的 markdown 渲染（output.render 用）。
 *
 * dsh 的 ContentBlock 没有 markdown 块类型，markdown 就是 { type: 'text' } 块。
 * render 必须是纯函数、不得抛错：宿主在回放旧调用参数时也会调用它，参数形状
 * 不匹配时宁可输出兜底文案也不能抛。
 */
import type { AlmanacDay, BaziChart, FortuneResult, GuaResult, MeihuaResult, LiuyaoResult, PickResult, RangeResult, XiaoLiuRenResult } from './types.js';
import { type CalendarEvent } from './calendar-core.js';
/**
 * 客户端"复制摘要"用的紧凑纯文本（0.5.0）。
 *
 * 与 renderAlmanac 的区别：这里给的是人粘到聊天/笔记里的 4 行摘要，不带完整
 * 免责声明和纳音/彭祖/星宿这类细项。纯函数、不抛错，字段缺失时按空串降级。
 */
export declare function digestOf(value: AlmanacDay): string;
/** almanac_today 的 markdown 渲染。 */
export declare function renderAlmanac(value: AlmanacDay): string;
/** bazi_chart 的 markdown 渲染。 */
export declare function renderBazi(value: BaziChart): string;
/** almanac_range 的 markdown 渲染（0.6.0）。 */
export declare function renderRange(value: RangeResult): string;
/** 小六壬的 markdown 渲染（0.6.0）。 */
export declare function renderXiaoLiuRen(value: XiaoLiuRenResult): string;
/** 梅花易数的 markdown 渲染（0.6.0；0.38.0 起兼容报数起卦）。 */
export declare function renderMeihua(value: MeihuaResult): string;
/** 六爻排盘的 markdown 渲染（0.7.0：含纳甲、六亲、六神、世应）。 */
export declare function renderLiuyao(value: LiuyaoResult): string;
/** gua_divine 的统一入口：按 method 分发。 */
export declare function renderGua(value: GuaResult): string;
/** almanac_pick_day 的 markdown 渲染。 */
export declare function renderPick(value: PickResult): string;
/** fortune_draw 的 markdown 渲染。 */
export declare function renderFortune(value: FortuneResult): string;
/** calendar_event 工具返回值的结构（render 用，纯函数不抛错）。 */
export interface CalendarToolOutputLike {
    action: string;
    ok: boolean;
    message: string;
    event?: CalendarEvent;
    events?: CalendarEvent[];
}
export declare function renderCalendarEvent(value: CalendarToolOutputLike): string;
interface InsightLike {
    date: string;
    dayGanZhi: string;
    dayWuXing?: {
        gan: string;
        zhi: string;
    };
    self?: {
        zodiac: string;
        dayMaster: string;
        tenGod: string;
        tenGodNote: string;
        yearRelation?: {
            text: string;
        };
        dayBranchRelation?: {
            text: string;
        };
        xiYongNote?: string;
        /** 犯太岁（0.38.0，可选：range 不带、旧回放数据没有） */
        taiSui?: {
            yearGanZhi: string;
            isFan: boolean;
            relations?: string[];
        };
    };
    relatives?: {
        label: string;
        zodiac: string;
        isChong: boolean;
        note?: string;
        relation?: string;
        taiSui?: {
            yearGanZhi: string;
            isFan: boolean;
            relations?: string[];
        };
    }[];
    summaryLines?: string[];
    notes?: string[];
}
export declare function renderMyAlmanac(value: {
    message: string;
    ok?: boolean;
    profile?: {
        self?: {
            birthDate: string;
            birthHour?: number;
            xiYongWuXing?: string;
        };
        relatives?: {
            id: string;
            label: string;
            birthDate?: string;
            zodiac: string;
        }[];
    };
    selfChart?: {
        zodiac: string;
        dayMaster: string;
        yearGanZhi: string;
        dayGanZhi: string;
    };
    day?: InsightLike;
    days?: InsightLike[];
    notes?: string[];
    disclaimer?: string;
}): string;
interface PlanCandidateLike {
    date: string;
    weekday: string;
    dayGanZhi?: string;
    lunarText?: string;
    zhiXing?: string;
    tianShen?: string;
    tianShenType?: string;
    score: number;
    factors?: {
        label: string;
        points: number;
    }[];
    luckyHours?: {
        label: string;
    }[];
    notes?: string[];
}
export declare function renderPickPlan(value: {
    ok?: boolean;
    message: string;
    matchedEvent?: boolean;
    event?: string;
    resolvedTerms?: string[];
    rangeStart?: string;
    rangeEnd?: string;
    totalDays?: number;
    participants?: {
        label: string;
        branch: string;
    }[];
    excluded?: {
        scanned?: number;
        byEventJi?: number;
        notYi?: number;
        byClash?: number;
        byWeekend?: number;
        manualExcluded?: number;
        kept?: number;
    };
    totalCandidates?: number;
    candidates?: PlanCandidateLike[];
    scoringNotes?: string[];
    notes?: string[];
    availableTerms?: string[];
    disclaimer?: string;
}): string;
/** 卦例库只读查询/统计工具的可读文本输出（0.42.0）。 */
export declare function renderDivinationCases(value: import('./types.js').DivinationCasesToolResult): string;
export {};
