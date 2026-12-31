/**
 * 仪式感内容核心（0.20.0）：节气/节日问候卡、月度小结、年度信、灵签分享文案。
 *
 * 纯函数、不碰 DOM / localStorage / 网络：客户端渲染与单测共用同一份。
 * 所有文案只基于本机打卡历史、黄历事实（节气/节日/民俗）与内置古语池生成，
 * 不做"伪个性化"预言、不杜撰古语出处、不带吉凶断言。
 */
import type { AlmanacDay, FortuneSign } from './types.js';
import { type YearRun } from './checkin-core.js';
import { type JournalEntry } from './journal-core.js';
export interface GreetingCard {
    /** 卡片类型：节气 / 主节日 / 民俗小记 */
    kind: 'jieqi' | 'festival' | 'folk';
    /** 眉题，如「节气问候 · 冬至」 */
    heading: string;
    /** 主标题（节气名 / 节日名） */
    title: string;
    /** 问候正文（一两句） */
    body: string;
    /** 可直接复制/分享的完整文本 */
    shareText: string;
}
/**
 * 生成当天的问候卡：优先级 节气 → 主节日 → 民俗节日。
 * 普通日子返回 null（不硬造问候，避免每天都是"仪式感"）。
 */
export declare function greetingCardOf(almanac: AlmanacDay): GreetingCard | null;
export interface MonthSummary {
    year: number;
    month: number;
    /** 本月打卡天数 */
    total: number;
    /** 本月总天数（28-31） */
    daysInMonth: number;
    /** 打卡率（0-100 整数） */
    rate: number;
    /** 本月内最长连续打卡区间 */
    longestRun: YearRun | null;
    first: string | null;
    last: string | null;
    /** 本月全部打卡日期（升序） */
    dates: string[];
    /** 打卡日恰逢节气 */
    jieQi: {
        date: string;
        name: string;
    }[];
    /** 打卡日恰逢节日 */
    festivals: {
        date: string;
        name: string;
    }[];
    /** 本月最后一天（或最近打卡日）的古语 */
    quote: {
        text: string;
        source: string;
    };
}
/**
 * 汇总某年某月（month 1-12）的打卡记录与节令相遇。
 * 只认合法 YYYY-MM-DD 且落在该月的日期；非法/重复项忽略。
 */
export declare function monthSummary(history: readonly string[], year: number, month: number): MonthSummary;
/** 把月度小结拼成可复制的分享文本。 */
export declare function monthSummaryText(summary: MonthSummary): string;
export interface YearLetter {
    year: number;
    salutation: string;
    paragraphs: string[];
    quote: {
        text: string;
        source: string;
    };
    /** 可复制的整封信 */
    text: string;
}
/**
 * 生成年度信：只基于本机打卡历史、节令相遇与当年最后一天的古语，确定性生成。
 * 没打卡也有一封短信，不责怪、不硬凑数据。
 */
export declare function yearLetter(history: readonly string[], year: number, journalEntries?: readonly JournalEntry[]): YearLetter;
/**
 * 观音灵签分享文案（0.20.0）：签号/等级/签题/签诗/象辞/浅释/所问 + 娱乐免责声明。
 * 不改写签文、不补断语；分项断语太长不放进分享文本。
 */
export declare function lingqianShareText(sign: FortuneSign, question?: string): string;
