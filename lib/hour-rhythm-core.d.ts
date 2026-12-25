import { type CalendarEvent } from './calendar-core.js';
import { type BranchRelation } from './ganzhi-utils.js';
import { type MyProfile } from './my-almanac-core.js';
import type { AlmanacDay } from './types.js';
/** 单个时辰格对应的黄历明细（子时两条：早子 00:00 与晚子 23:00）。 */
export interface HourSlotDetail {
    start: string;
    ganZhi: string;
    tianShen: string;
    tianShenType: string;
    /** 吉 | 凶（黄历值日天神口径） */
    tianShenLuck: string;
    yi: string[];
    ji: string[];
}
/** 落在某个时辰里的定时日程。 */
export interface HourEventItem {
    id: string;
    title: string;
    /** HH:mm */
    time: string;
}
export interface HourPersonal {
    /** 与本人年支（生肖）的关系（无冲合为 undefined） */
    selfRelation?: BranchRelation;
    /** 是否与本人年支六冲 */
    selfClash: boolean;
    /** 该时辰地支六冲到的亲友称呼列表 */
    clashedRelatives: string[];
    /** 展示用说明（如「与你的生肖（蛇）六合」「冲妈妈（兔）」） */
    notes: string[];
}
export interface HourCell {
    branch: string;
    label: string;
    range: string;
    shortRange: string;
    /** 主时段（早子 00:00–01:00 / 其他唯一时段）是否黄道吉时 */
    lucky: boolean;
    slots: HourSlotDetail[];
    /** 落在该时辰的定时日程（子时含 00:xx 与 23:xx） */
    events: HourEventItem[];
    personal?: HourPersonal;
    /** 仅当日期为今天且本机小时落在该时辰内时为 true */
    isCurrent: boolean;
}
/** 合并后的连续黄道吉时窗口（只做线性相邻合并，不跨首尾环绕）。 */
export interface HourWindow {
    startClock: number;
    endClock: number;
    branches: string[];
    label: string;
    range: string;
}
export interface HourRhythm {
    date: string;
    cells: HourCell[];
    /** 全天日程（没有具体时间的日程，不归属任何时辰） */
    allDayEvents: {
        id: string;
        title: string;
    }[];
    luckyWindows: HourWindow[];
    notes: string[];
}
export interface HourRhythmOptions {
    /** 当日日程（调用方用 eventsOnDate 过滤后的列表；这里仍会按 date 兜底过滤） */
    events?: readonly CalendarEvent[];
    /** 我的黄历档案（本人 + 亲友）：用于时辰冲合提示 */
    profile?: MyProfile;
    /** 注入当前时间（测试用；缺省本机时间） */
    now?: Date;
}
/**
 * 构建某日的 12 时辰节律。
 *
 * @param almanac 该日黄历（`buildAlmanac(date)` 的结果，只用其 date）
 * @param options 当日日程、我的档案、当前时间（测试注入）
 */
export declare function buildHourRhythm(almanac: AlmanacDay, options?: HourRhythmOptions): HourRhythm;
