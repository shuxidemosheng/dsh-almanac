/**
 * 打卡核心逻辑（0.4.0）：纯函数、不碰 DOM/localStorage——宿主与客户端都可复用，
 * 单测直接打这里。
 *
 * 状态语义：
 * - lastCheckIn：最后一次打卡的日期（YYYY-MM-DD）
 * - streak / bestStreak：最后一次打卡时的连续天数 / 历史最长连续
 * - zodiac：用户生肖（可选，用于运势冲煞联动；记在本机）
 *
 * 展示口径：effectiveStreak——最后打卡日是"今天或昨天"时 streak 算连续中，
 * 否则连续已断（显示 0，bestStreak 仍保留）。
 */
export interface CheckInState {
    /** 最后一次打卡日期（YYYY-MM-DD），null = 从未打卡 */
    lastCheckIn: string | null;
    /** 最后一次打卡时的连续天数 */
    streak: number;
    /** 历史最长连续 */
    bestStreak: number;
    /** 用户生肖（可选） */
    zodiac?: string;
    /**
     * 打卡日期历史（0.15.0）：升序 YYYY-MM-DD、去重，只保留最近 MAX_CHECKIN_HISTORY 条。
     * 旧版存档没有该字段，loadCheckIn 会用 lastCheckIn 回填一条。
     */
    history: string[];
}
/** 历史最多保留的天数（约一年，足够月历回看与月度小结）。 */
export declare const MAX_CHECKIN_HISTORY = 400;
/** 空状态。 */
export declare const CHECKIN_DEFAULT: CheckInState;
/**
 * 从 localStorage 原文安全恢复状态：null/损坏 JSON/字段类型不对都回退默认，
 * 绝不抛错（打卡是娱乐功能，坏数据不能拖垮卡片）。
 */
export declare function loadCheckIn(raw: string | null): CheckInState;
/** YYYY-MM-DD 的前一天。 */
export declare function yesterdayOf(today: string): string;
/**
 * 打卡一天：同日重复打卡幂等（返回同一引用）；昨天打过则 streak+1，
 * 否则从 1 重新开始；bestStreak 取历史最大。history 追加当天并保留最近 400 条。
 */
export declare function applyCheckIn(state: CheckInState, today: string): CheckInState;
/** 某年某月（month 1-12）的打卡天数。 */
export declare function checkInsInMonth(history: readonly string[], year: number, month: number): number;
/** 累计打卡天数（历史条数；兼容无 history 的旧状态）。 */
export declare function totalCheckIns(state: CheckInState): number;
/**
 * 展示口径的"当前连续"：最后打卡日是今天或昨天 → streak（昨天打过说明连续还在，
 * 今天打卡会 +1）；再往前 → 已断签，返回 0。bestStreak 由调用方单独展示。
 */
export declare function effectiveStreak(state: CheckInState, today: string): number;
export interface CheckInMilestone {
    /** 里程碑天数 */
    days: number;
    /** 彩蛋标题，如 "七日不辍" */
    label: string;
    /** 彩蛋引文（真实公版古语，不杜撰） */
    quote: string;
    /** 引文出处 */
    source: string;
}
/** 连续打卡到达里程碑时的彩蛋；非里程碑天数返回 undefined。 */
export declare function milestoneFor(streak: number): CheckInMilestone | undefined;
