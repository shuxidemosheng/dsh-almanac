/**
 * 日程提醒纯逻辑（0.30.0）：服务端后台调度与客户端兜底共用，不依赖 DOM / Node API。
 *
 * 口径：
 * - 提醒时刻 = 发生时刻 - remindBefore 分钟；全天事件按当天 09:00 计（见 calendar-core）；
 * - 宽限 10 分钟内算准点，超过宽限标「补提醒」；回看最多 24 小时（应用关过/挂起后补一次）；
 * - 去重键：`eventId|YYYY-MM-DD|time`（同一事件同一次发生只提醒一次）；
 * - 逐次推进游标（最多 10 次）覆盖长时间挂起后的最近一次发生（跨天/每日/每年）。
 */
import { type CalendarEvent } from './calendar-core.js';
export declare const REMINDER_GRACE_MS: number;
export declare const REMINDER_LOOKBACK_MS: number;
export declare const REMINDER_KEEP_KEYS = 200;
export interface ReminderFire {
    /** 去重键：eventId|ymd|time */
    key: string;
    eventId: string;
    title: string;
    /** 发生时刻（提醒时刻 = occurrence - remindBefore） */
    occurrence: Date;
    remindAt: number;
    /** 是否超过宽限窗才弹出（补提醒） */
    late: boolean;
    /** 展示文案，如「补提醒 · 2026-12-20 09:00 · 体检（提前 1 小时提醒）」 */
    text: string;
}
/** 提前提醒分钟数 → 文案（准时 / 提前 N 分钟 / N 小时 / N 天）。 */
export declare function formatRemindBefore(minutes: number): string;
/** 找 [since, now] 内最晚一次"提醒时刻已到"的发生（逐次推进游标，避免漏掉最近一次）。 */
export declare function latestDueOccurrence(event: CalendarEvent, since: Date, now: Date): Date | null;
/** 计算本轮检查的起点：最近 10 分钟宽限 ∪ 上次检查以来；最多回看 24 小时。 */
export declare function computeSinceMs(nowMs: number, lastCheckMs: number | null): number;
/** 本轮到点且尚未提醒过的发生列表，同时返回更新后的 notified 表。 */
export declare function collectDueReminders(events: readonly CalendarEvent[], options: {
    sinceMs: number;
    nowMs: number;
    notified: Readonly<Record<string, boolean>>;
}): {
    fires: ReminderFire[];
    notified: Record<string, boolean>;
};
/** 只保留最近 keep 条去重键（对象属性顺序即插入顺序；超过时丢弃最旧）。 */
export declare function trimNotified(notified: Readonly<Record<string, boolean>>, keep?: number): Record<string, boolean>;
