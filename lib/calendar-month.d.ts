import type { HolidayInfo } from './types.js';
/** 一格。 */
export interface MonthCell {
    /** YYYY-MM-DD */
    date: string;
    /** 公历日 1-31 */
    day: number;
    /** 格内小字：节气名 > 农历月（初一）> 农历日（如"廿一"） */
    lunarLabel: string;
    /** lunarLabel 是否是节气（UI 用不同颜色强调） */
    isJieQi: boolean;
    /** 是否属于当前月（false = 上下月补白，弱化显示） */
    inMonth: boolean;
    /** 是否今天 */
    isToday: boolean;
    /** 是否周六/周日（普通周末，不等于法定假日） */
    isWeekend: boolean;
    /** 法定节假日/调休（无则不挂） */
    holiday?: HolidayInfo;
}
/** 一个月的网格。 */
export interface MonthGrid {
    year: number;
    /** 1-12 */
    month: number;
    /** 42 格，周日开头 */
    cells: MonthCell[];
}
/**
 * 生成某月的 6×7 网格（周日开头）。
 *
 * @param year 公历年
 * @param month 公历月 1-12
 * @param today 今天 YYYY-MM-DD（用于高亮；由调用方按本机时区给）
 */
export declare function buildMonthGrid(year: number, month: number, today: string): MonthGrid;
/** 上一个月 / 下一个月（跨年归一）。 */
export declare function shiftMonth(year: number, month: number, delta: number): {
    year: number;
    month: number;
};
/**
 * 把 YYYY-MM-DD 解析成 { year, month }（日期选择器打开时定位到当前值所在月）。
 * 非法格式或不存在的日期（如 2026-02-30）返回 null，由调用方回退到「今天」。
 */
export declare function monthOfYmd(ymd: string): {
    year: number;
    month: number;
} | null;
