export type CalendarRepeat = 'none' | 'yearly-solar' | 'yearly-lunar';
/** 农历周年遇到闰月时的规则：same = 按本月计（默认，闰月也提醒）；skip = 跳过闰月不提醒。 */
export type LunarLeapMode = 'same' | 'skip';
export declare const LUNAR_LEAP_MODES: readonly LunarLeapMode[];
export declare const CALENDAR_REPEATS: readonly CalendarRepeat[];
/** 提醒提前量（分钟）的常用档位；存储允许 0..MAX_REMIND_BEFORE 的任意整数。 */
export declare const REMIND_PRESETS: readonly [0, 10, 60, 1440];
export declare const MAX_REMIND_BEFORE = 10080;
export declare const MAX_EVENTS = 500;
export declare const MAX_TITLE_LENGTH = 80;
export declare const MAX_NOTE_LENGTH = 500;
/** 一条日历事件（服务端存储形状）。 */
export interface CalendarEvent {
    id: string;
    title: string;
    /** 公历基准日期 YYYY-MM-DD；yearly-lunar 时用它换算农历月日 */
    date: string;
    /** 可选时刻 HH:mm；缺省 = 全天（提醒按当天 09:00 计） */
    time?: string;
    repeat: CalendarRepeat;
    /** 农历周年遇闰月：缺省/'same' = 按本月计（闰月也提醒）；'skip' = 闰月跳过不提醒（仅 yearly-lunar 有意义） */
    lunarLeap?: LunarLeapMode;
    /** 提前提醒分钟数（0 = 准时） */
    remindBefore: number;
    note?: string;
    createdAt: string;
}
/** 新建事件时客户端/调用方传入的形状（无 id / createdAt）。 */
export interface CalendarEventInput {
    title: string;
    date: string;
    time?: string;
    repeat?: CalendarRepeat;
    lunarLeap?: LunarLeapMode;
    remindBefore?: number;
    note?: string;
}
export interface CalendarEventInputNormalized {
    title: string;
    date: string;
    time?: string;
    repeat: CalendarRepeat;
    lunarLeap?: LunarLeapMode;
    remindBefore: number;
    note?: string;
}
export type ValidationResult = {
    ok: true;
    value: CalendarEventInputNormalized;
} | {
    ok: false;
    message: string;
};
/** 修改已有事件时传入的补丁（0.19.0）：未出现的字段保持原值；time/note 传空串或 null 表示清除。 */
export interface CalendarEventPatch {
    title?: string;
    date?: string;
    time?: string | null;
    repeat?: CalendarRepeat;
    /** 传 'same' 或 null 表示改回按本月；传 'skip' 表示闰月跳过 */
    lunarLeap?: LunarLeapMode | null;
    remindBefore?: number;
    note?: string | null;
}
/** 农历月日（闰月折算为同月，month 1-12；isLeap 标记该日是否落在闰月）。 */
export interface LunarMonthDay {
    month: number;
    day: number;
    monthText: string;
    dayText: string;
    isLeap: boolean;
}
/** 严格校验 YYYY-MM-DD（Date.UTC 会把 2026-13-40 滚动成合法日期，必须回读比对）。 */
export declare function isValidYmd(text: string): boolean;
/** 严格校验 HH:mm（00-23:00-59）。 */
export declare function isValidHm(text: string): boolean;
/** 校验并规范化新建事件的输入；失败返回可读中文原因。 */
export declare function normalizeEventInput(raw: unknown): ValidationResult;
/** 把磁盘上的记录规范化成 CalendarEvent；损坏/缺字段的记录返回 null（跳过，不拖垮列表）。 */
export declare function normalizeStoredEvent(raw: unknown): CalendarEvent | null;
/**
 * 把补丁合并到已有事件上并校验（0.19.0）。
 * - 补丁里没有出现的字段保持原值
 * - time / note 传 null 或空串表示清除该字段（变成全天 / 无备注）
 * - 至少要出现一个可改字段，否则报错
 */
export declare function applyEventPatch(existing: CalendarEvent, patch: unknown): ValidationResult;
/** 重复方式的中文短标签。 */
export declare function repeatLabel(repeat: CalendarRepeat): string;
/** 闰月规则中文短标签。 */
export declare function lunarLeapLabel(mode: LunarLeapMode | undefined): string;
/** 一条事件的中文摘要（工具消息与 render 共用）。 */
export declare function describeCalendarEvent(event: CalendarEvent): string;
/** 公历日期 → 农历月日（闰月折算为同月；isLeap 标记闰月）。 */
export declare function lunarMonthDayOf(date: string): LunarMonthDay;
/** 把 Date 的本地日期转成 YYYY-MM-DD。 */
export declare function ymdOfLocalDate(date: Date): string;
/** 该事件在指定公历日期是否发生。 */
export declare function eventOccursOn(event: CalendarEvent, date: string): boolean;
/**
 * 日程列表筛选（0.31.0）：关键词匹配标题/备注（忽略大小写与首尾空白），
 * 日期筛选按「该日是否发生」（含公历/农历周年与闰月跳过规则）；空/非法日期不参与日期过滤。
 */
export declare function matchesCalendarFilter(event: CalendarEvent, filter: {
    keyword?: string;
    date?: string;
}): boolean;
/** 某天发生的事件（全天在前，其余按时间升序）。 */
export declare function eventsOnDate(events: readonly CalendarEvent[], date: string): CalendarEvent[];
/** 某天某事件的发生时刻（本地时间）；全天事件按当天 09:00 计。 */
export declare function occurrenceDateTime(event: CalendarEvent, date: string): Date;
/**
 * 事件在 now 之后（含 now）的下一次发生时刻；找不到返回 null。
 * - none：一次性事件，已过则 null
 * - yearly-solar：从今年起往后找 3 年（覆盖 2 月 29 日）
 * - yearly-lunar：从今天起逐日向后找最多 400 天，按农历月日匹配
 * 提醒判定时调用方传入 now - grace，可覆盖刚过去几分钟内的事件。
 */
export declare function nextOccurrence(event: CalendarEvent, now: Date): Date | null;
