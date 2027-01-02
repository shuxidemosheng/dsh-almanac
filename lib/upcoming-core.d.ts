/**
 * 「即将到来」聚合（0.46.0 P0-2）。
 *
 * 输入：日程事件 + 我的档案（本人/亲友生日）+ 未来信 + 节气表，输出未来 N 天内按日期升序的待办式清单。
 * 纯函数（不读文件、不碰 DOM、不联网），由客户端在日程页顶部渲染，也直接可单测。
 *
 * 与 timeline-core 的分工：timeline-core 回答「某一天发生了什么」（回看），
 * 本模块回答「接下来要发生什么」（前瞻）。两者共用 day-math 与 birthdaysOn，避免各算各的。
 */
import { type CalendarEvent } from './calendar-core.js';
import type { FutureLetter } from './journal-core.js';
import type { MyProfile } from './my-almanac-core.js';
export type UpcomingKind = 'jieqi' | 'birthday' | 'letter' | 'event';
export interface UpcomingItem {
    /** YYYY-MM-DD */
    date: string;
    /** 距 from 的天数（0 = 当天） */
    daysFrom: number;
    kind: UpcomingKind;
    label: string;
    /** 补充说明（日程的「09:00 / 全天」、生日关系、信的开启说明等） */
    detail?: string;
}
export interface UpcomingInput {
    /** 窗口起点 YYYY-MM-DD（含） */
    from: string;
    /** 窗口天数（含 from 当天），1..366 */
    days: number;
    events: readonly CalendarEvent[];
    profile: MyProfile;
    letters: readonly FutureLetter[];
    /** 由 lunar-core 的 jieQiBetween 预先算好的节气表（避免本模块再依赖 lunar-javascript） */
    jieQi: readonly {
        date: string;
        name: string;
    }[];
}
export declare const UPCOMING_MAX_DAYS = 366;
/** 单次返回的条目上限：超过就说明窗口太长，截断由调用方决定怎么提示。 */
export declare const UPCOMING_MAX_ITEMS = 60;
/**
 * 未来 N 天的待办式清单。
 * 非法 from 或 days < 1 返回空数组；结果按「日期 → 类型 → 标签」稳定排序，最多 UPCOMING_MAX_ITEMS 条。
 */
export declare function upcomingOf(input: UpcomingInput): UpcomingItem[];
/** 条目距今天数的中文说法（UI 与测试共用，避免各写一套）。 */
export declare function daysFromLabel(daysFrom: number): string;
/** 距离某日期还有几天（负数=已过）。非法输入返回 null。 */
export declare function daysUntil(from: string, target: string): number | null;
